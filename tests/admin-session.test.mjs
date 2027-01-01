import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import * as zustand from "zustand";

function load(path, imports = {}) {
  const source = readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const exports = {};
  new Function("require", "exports", outputText)((id) => {
    assert.ok(id in imports, `Unexpected import: ${id}`);
    return imports[id];
  }, exports);
  return exports;
}

const client = load("src/lib/api/client.ts");
const publicationRule = load("src/features/terms/publicationRule.ts");

test("비공개 이미지 업로드는 5개씩 나눠 원래 순서대로 삽입할 ID를 반환한다", async () => {
  const requests = [];
  const { uploadPrivateEditorImages, getPrivateEditorImageUrl } = load(
    "src/features/images/api/adminImagesApi.ts",
    {
      "@/lib/api/client": client,
      "@/features/auth/api/adminRequest": {
        adminRequest: async (path, options) => {
          requests.push({ path, options });
          if (options.method !== "POST") {
            return {
              url: "https://images.example.test/preview",
              expiresAt: "2027-01-01T00:10:00Z",
            };
          }
          return options.body.getAll("files").map((file) => ({
            id: Number(file.name.split(".")[0]),
            visibility: "PRIVATE",
          }));
        },
      },
    },
  );
  const files = Array.from(
    { length: 7 },
    (_, index) => new File(["test"], `${index + 1}.png`, { type: "image/png" }),
  );
  const inserted = [];
  for await (const batch of uploadPrivateEditorImages(files))
    inserted.push(...batch);
  assert.deepEqual(
    inserted.map(({ imageId }) => imageId),
    [1, 2, 3, 4, 5, 6, 7],
  );
  assert.deepEqual(
    inserted.map(({ alt }) => alt),
    files.map(({ name }) => name),
  );
  assert.deepEqual(
    requests.map(({ options }) => options.body.getAll("files").length),
    [5, 2],
  );
  assert.ok(
    requests.every(
      ({ path }) => path === "/api/support/v1/admin/images?visibility=PRIVATE",
    ),
  );
  const signal = new AbortController().signal;
  const preview = await getPrivateEditorImageUrl(1, signal);
  assert.equal(preview.expiresAt, "2027-01-01T00:10:00Z");
  assert.deepEqual(requests[2], {
    path: "/api/support/v1/admin/images/1/url",
    options: { signal },
  });
});

test("약관 상세 오류는 문서 없음과 권한 오류에서 재시도를 제공하지 않는다", () => {
  const { termDetailError } = load("src/features/terms/termDetailError.ts", {
    "@/lib/api/client": client,
    "@/lib/api/errors": load("src/lib/api/errors.ts", { "./client": client }),
  });
  const errors = [
    [404, "존재하지 않는 약관·정책입니다.", false],
    [403, "해당 문서에 접근할 권한이 없습니다.", false],
    [500, "서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.", true],
    [0, "네트워크 연결 상태를 확인해 주세요.", true],
  ];

  for (const [status, text, retryable] of errors) {
    const result = termDetailError(new client.ApiError(status));
    assert.equal(result.message ?? result.title, text);
    assert.equal(result.retryable, retryable);
  }
});

test("약관 버전은 문자열 순서가 아닌 숫자 순서로 비교한다", () => {
  assert.equal(publicationRule.isEarlierTermVersion("v1.0", "v1.1"), true);
  assert.equal(publicationRule.isEarlierTermVersion("v1.9", "v1.10"), true);
  assert.equal(publicationRule.isEarlierTermVersion("v1.10", "v1.9"), false);
});

function fixture(t, fetchMock, refresh) {
  t.mock.method(globalThis, "fetch", fetchMock);
  const storage = new Map();
  const previousStorage = Object.getOwnPropertyDescriptor(
    globalThis,
    "sessionStorage",
  );
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
  });
  t.after(() => {
    if (previousStorage)
      Object.defineProperty(globalThis, "sessionStorage", previousStorage);
    else delete globalThis.sessionStorage;
  });
  const session = (accessToken, accountId = 1) => ({
    accessToken,
    account: { accountId, email: "admin@example.test", role: "ADMIN" },
  });
  let restoreCount = 0;
  const storeModule = load("src/features/auth/store/useAdminSessionStore.ts", {
    zustand,
    "@/lib/api/client": client,
    "@/lib/api/errors": load("src/lib/api/errors.ts", { "./client": client }),
    "../api/sessionApi": {
      loginAdmin: async () => session("new-login"),
      restoreAdmin: async (checkSession) => {
        checkSession?.();
        restoreCount++;
        if (restoreCount === 1) return session("initial");
        return refresh ? refresh(session) : session("renewed");
      },
    },
  });
  const { adminRequest } = load("src/features/auth/api/adminRequest.ts", {
    "@/lib/api/client": client,
    "../store/useAdminSessionStore": storeModule,
  });
  return {
    adminRequest,
    store: storeModule.useAdminSessionStore,
    restores: () => restoreCount,
  };
}

const unauthorized = () => new Response(null, { status: 401 });
const ok = () => Response.json({ resultCode: "SUCCESS", data: "ok" });
const token = ({ headers }) => headers.get("Authorization");

test("관리자 약관 조회는 20건 단위 페이지와 지정한 검색 조건을 전달한다", async () => {
  const expected = {
    content: [],
    pageNumber: 1,
    pageSize: 20,
    totalElements: 21,
    totalPages: 2,
    hasNext: false,
  };
  const requests = [];
  const { listAdminTerms } = load("src/features/terms/api/adminTermsApi.ts", {
    "../publicationRule": publicationRule,
    "@/lib/api/client": client,
    "@/features/auth/api/adminRequest": {
      adminRequest: async (path) => {
        requests.push(new URL(path, "http://localhost"));
        return expected;
      },
    },
  });
  assert.equal(
    await listAdminTerms(1, 20, {
      keyword: "개인정보 v1.1",
      documentType: "PRIVACY_POLICY",
      status: "PUBLISHED",
    }),
    expected,
  );
  await listAdminTerms(0, 20, { keyword: "", documentType: "", status: "" });
  assert.equal(requests[0].pathname, "/api/support/v1/admin/terms");
  assert.deepEqual(Object.fromEntries(requests[0].searchParams), {
    page: "1",
    size: "20",
    keyword: "개인정보 v1.1",
    documentType: "PRIVACY_POLICY",
    status: "PUBLISHED",
  });
  assert.deepEqual(Object.fromEntries(requests[1].searchParams), {
    page: "0",
    size: "20",
  });
});

test("관리자 약관 등록은 초안과 즉시 게시를 서버 요청으로 구분한다", async () => {
  const requests = [];
  const response = { id: 42, version: "v1.1" };
  const { registerAdminTerm } = load(
    "src/features/terms/api/adminTermsApi.ts",
    {
      "../publicationRule": publicationRule,
      "@/lib/api/client": client,
      "@/features/auth/api/adminRequest": {
        adminRequest: async (path, options) => {
          requests.push({ path, ...options, body: JSON.parse(options.body) });
          return response;
        },
      },
    },
  );
  const draft = {
    documentType: "TERMS",
    bodyHtml: "<p>이용약관</p>",
    effectiveDate: "2027-01-01",
    publish: false,
  };
  const published = { ...draft, publish: true };

  assert.equal(await registerAdminTerm(draft), response);
  assert.equal(await registerAdminTerm(published), response);
  assert.deepEqual(
    requests,
    [draft, published].map((body) => ({
      path: "/api/support/v1/admin/terms",
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    })),
  );
});

test("약관 상세 조회와 초안 수정·게시·폐기는 같은 문서 ID로 요청한다", async () => {
  const requests = [];
  const detail = { id: 42, version: "v1.1", status: "DRAFT" };
  const {
    getAdminTerm,
    updateAdminTermDraft,
    publishAdminTermDraft,
    discardAdminTermDraft,
  } = load("src/features/terms/api/adminTermsApi.ts", {
    "../publicationRule": publicationRule,
    "@/lib/api/client": client,
    "@/features/auth/api/adminRequest": {
      adminRequest: async (path, options) => {
        requests.push({ path, options });
        return detail;
      },
    },
  });
  const payload = {
    bodyHtml: "<p>수정한 약관</p>",
    effectiveDate: "2027-01-02",
  };
  assert.equal(await getAdminTerm("42"), detail);
  assert.equal(await updateAdminTermDraft(42, payload), detail);
  assert.equal(await publishAdminTermDraft(42), detail);
  assert.equal(await discardAdminTermDraft(42), detail);
  assert.deepEqual(
    requests.map(({ path }) => path),
    [
      "/api/support/v1/admin/terms/42",
      "/api/support/v1/admin/terms/42",
      "/api/support/v1/admin/terms/42/publish",
      "/api/support/v1/admin/terms/42/discard",
    ],
  );
  assert.equal(requests[1].options.method, "PATCH");
  assert.deepEqual(JSON.parse(requests[1].options.body), payload);
  assert.deepEqual(requests[2].options, { method: "POST" });
  assert.deepEqual(requests[3].options, { method: "POST" });
});

test("로그아웃하면 현재 세션과 같은 탭의 자동 복원을 종료한다", async (t) => {
  const { store, restores } = fixture(t);
  await store.getState().initialize();
  const { loginId } = store.getState().state.session;
  store.getState().signOut();
  assert.equal(store.getState().state.kind, "login");
  assert.throws(() => store.getState().sessionFor(loginId), {
    code: "SESSION_CHANGED",
  });

  store.setState({ state: { kind: "idle" } });
  await store.getState().initialize();
  assert.equal(store.getState().state.kind, "login");
  assert.equal(restores(), 1);
});

test("동일 로그인에서 동시 401은 한 번 갱신하고 새 토큰으로 조회한다", async (t) => {
  const { adminRequest, store, restores } = fixture(t, async (_, options) =>
    token(options) === "Bearer renewed" ? ok() : unauthorized(),
  );
  await store.getState().initialize();
  const loginId = store.getState().state.session.loginId;
  assert.deepEqual(
    await Promise.all([adminRequest("/api/items"), adminRequest("/api/items")]),
    ["ok", "ok"],
  );
  assert.equal(restores(), 2);
  assert.equal(store.getState().state.session.loginId, loginId);
});

test("재로그인한 뒤 이전 조회의 지연 401이 와도 새 계정으로 재시도하지 않는다", async (t) => {
  const delayed = Promise.withResolvers();
  const calls = [];
  const { adminRequest, store, restores } = fixture(t, (_, options) => {
    calls.push(token(options));
    return delayed.promise;
  });
  await store.getState().initialize();
  const oldSession = store.getState().state.session;
  const request = adminRequest("/api/items");
  store.getState().expire(oldSession);
  await store
    .getState()
    .signIn({ email: "new@example.test", password: "mock" });
  delayed.resolve(unauthorized());
  await assert.rejects(request, { code: "SESSION_CHANGED" });
  assert.deepEqual(calls, ["Bearer initial"]);
  assert.equal(restores(), 1);
});

test("갱신 대기 중 재로그인하면 이전 갱신 결과를 적용하지 않는다", async (t) => {
  const started = Promise.withResolvers();
  const delayed = Promise.withResolvers();
  const { adminRequest, store } = fixture(
    t,
    async () => unauthorized(),
    async (session) => {
      started.resolve();
      await delayed.promise;
      return session("stale-renewal");
    },
  );
  await store.getState().initialize();
  const request = adminRequest("/api/items");
  await started.promise;
  store.getState().expire(store.getState().state.session);
  await store
    .getState()
    .signIn({ email: "new@example.test", password: "mock" });
  delayed.resolve();
  await assert.rejects(request, { code: "SESSION_CHANGED" });
  assert.equal(store.getState().state.session.accessToken, "new-login");
});

test("다른 탭의 계정으로 갱신되면 요청을 재시도하지 않고 로그인을 요구한다", async (t) => {
  const calls = [];
  const { adminRequest, store, restores } = fixture(
    t,
    async (_, options) => {
      calls.push(token(options));
      return unauthorized();
    },
    (session) => session("other-admin", 2),
  );
  await store.getState().initialize();
  await assert.rejects(adminRequest("/api/items"), { code: "SESSION_CHANGED" });
  assert.deepEqual(calls, ["Bearer initial"]);
  assert.equal(restores(), 2);
  assert.equal(store.getState().state.kind, "login");
});

test("쓰기 요청은 세션을 갱신해도 다시 전송하지 않는다", async (t) => {
  const calls = [];
  const { adminRequest, store, restores } = fixture(t, async (_, options) => {
    calls.push(options.method);
    return unauthorized();
  });
  await store.getState().initialize();
  await assert.rejects(adminRequest("/api/items", { method: "POST" }), {
    code: "SESSION_RENEWED",
  });
  assert.deepEqual(calls, ["POST"]);
  assert.equal(restores(), 2);
});

test("웹 로그인과 갱신은 v1 인증 경로 및 숫자 계정 ID를 사용한다", async (t) => {
  const { loginAdmin, restoreAdmin } = load(
    "src/features/auth/api/sessionApi.ts",
    {
      "@/lib/api/client": client,
    },
  );
  const locks = Object.getOwnPropertyDescriptor(navigator, "locks");
  Object.defineProperty(navigator, "locks", {
    configurable: true,
    value: { request: async (_name, action) => action() },
  });
  t.after(() => {
    if (locks) Object.defineProperty(navigator, "locks", locks);
    else delete navigator.locks;
  });
  const account = { accountId: 42, email: "admin@example.test", role: "ADMIN" };
  const expected = [
    ["/api/auth/v1/csrf", "GET", { headerName: "X-XSRF-TOKEN", token: "csrf" }],
    ["/api/auth/v1/web/login", "POST", { accessToken: "login-token" }],
    ["/api/auth/v1/me", "GET", account],
    ["/api/auth/v1/csrf", "GET", { headerName: "X-XSRF-TOKEN", token: "csrf" }],
    ["/api/auth/v1/web/refresh", "POST", { accessToken: "refresh-token" }],
    ["/api/auth/v1/me", "GET", account],
  ];
  t.mock.method(globalThis, "fetch", async (path, options) => {
    const [expectedPath, method, data] = expected.shift();
    assert.equal(path, expectedPath);
    assert.equal(options.method ?? "GET", method);
    return Response.json({ resultCode: "SUCCESS", data });
  });

  assert.deepEqual(
    await loginAdmin({ email: account.email, password: "mock" }),
    {
      accessToken: "login-token",
      account,
    },
  );
  assert.deepEqual(await restoreAdmin(), {
    accessToken: "refresh-token",
    account,
  });
  assert.equal(expected.length, 0);
});
