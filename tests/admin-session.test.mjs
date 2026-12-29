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

function fixture(t, fetchMock, refresh) {
  t.mock.method(globalThis, "fetch", fetchMock);
  const session = (
    accessToken,
    accountId = "00000000-0000-4000-8000-000000000001",
  ) => ({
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
    (session) => session("other-admin", "00000000-0000-4000-8000-000000000002"),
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
