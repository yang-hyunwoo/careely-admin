import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

function load(name, imports = {}, storage) {
  const source = readFileSync(
    new URL(`../src/features/terms/${name}.ts`, import.meta.url),
    "utf8",
  );
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const exports = {};
  new Function("require", "exports", "sessionStorage", outputText)(
    (id) => imports[id],
    exports,
    storage,
  );
  return exports;
}

const termsModule = load("previewTerms");
const { nextPreviewVersion, previewTerms } = termsModule;

test("약관 목록 주소의 검색 조건과 페이지가 왕복 후에도 유지된다", () => {
  const { readTermsListQuery, termsListQuerySuffix } = load("termsListQuery");
  const query = {
    filters: {
      keyword: "v1.2 & 약관",
      documentType: "TERMS",
      status: "PUBLISHED",
    },
    page: 2,
  };

  assert.deepEqual(
    readTermsListQuery(new URLSearchParams(termsListQuerySuffix(query))),
    query,
  );
  assert.equal(
    termsListQuerySuffix(readTermsListQuery(new URLSearchParams("page=-1"))),
    "",
  );
});

test("새 버전은 문서 종류별로 마지막 버전의 뒤 숫자를 올린다", () => {
  assert.equal(nextPreviewVersion("terms", []), "v1.0");
  assert.equal(nextPreviewVersion("terms", previewTerms), "v1.2");
  assert.equal(nextPreviewVersion("privacy", previewTerms), "v1.1");
  assert.equal(
    nextPreviewVersion("privacy", [
      ...previewTerms,
      { type: "privacy", version: "v1.10", status: "draft" },
    ]),
    "v1.11",
  );
});

test("기본 초안과 작성한 초안의 게시 상태는 화면을 다시 열어도 유지된다", () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  const open = () =>
    load("previewDrafts", { "./previewTerms": termsModule }, storage);
  const email = "admin@example.test";
  const original = open();
  const sample = previewTerms.find(({ status }) => status === "draft");
  original.savePreviewDraft(email, {
    ...sample,
    id: "new-draft",
    content: "<p>새 문서</p>",
  });

  original.publishPreviewDocument(email, sample.id);
  original.publishPreviewDocument(email, "new-draft");

  const reopened = open();
  const documents = reopened.readPreviewDocuments(email, previewTerms);
  assert.equal(documents.length, previewTerms.length + 1);
  assert.equal(
    documents.find(({ id }) => id === sample.id).status,
    "published",
  );
  assert.equal(
    documents.find(({ id }) => id === "new-draft").status,
    "published",
  );
  assert.equal(
    reopened
      .readPreviewDocuments("other@example.test", previewTerms)
      .find(({ id }) => id === sample.id).status,
    "draft",
  );
});
