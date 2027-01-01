import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = readFileSync(
  new URL("../src/features/terms/previewTerms.ts", import.meta.url),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
});
const exports = {};
new Function("exports", outputText)(exports);
const { nextPreviewVersion, previewTerms } = exports;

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
