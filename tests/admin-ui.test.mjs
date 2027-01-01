import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createElement, useId } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";

function loadUi(name, imports = {}) {
  const file = new URL(`../src/components/ui/${name}.tsx`, import.meta.url);
  const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
  });
  const dependencies = {
    react: { createElement, useId },
    "react/jsx-runtime": jsxRuntime,
    ...imports,
  };
  const exports = {};
  new Function("require", "exports", outputText)((id) => {
    assert.ok(id in dependencies, `Unexpected import: ${id}`);
    return dependencies[id];
  }, exports);
  return exports;
}

const { FormField } = loadUi("FormField");
const { Pagination } = loadUi("Pagination", { "./Button": loadUi("Button") });

test("폼 필드는 유효하지 않은 입력을 라벨, 도움말, 오류 메시지와 연결한다", () => {
  const markup = renderToStaticMarkup(
    createElement(
      FormField,
      {
        label: "검색어",
        description: "문서명을 입력하세요.",
        error: "검색어를 확인하세요.",
      },
      (field) => createElement("input", field),
    ),
  );

  const id = markup.match(/<input[^>]* id="([^"]+)"/)?.[1];
  assert.ok(id);
  assert.ok(markup.includes(`for="${id}">검색어`));
  assert.ok(
    markup.includes(`aria-describedby="${id}-description ${id}-error"`),
  );
  assert.ok(markup.includes('aria-invalid="true"'));
  assert.ok(markup.includes(`id="${id}-error"`));
});

test("페이지 이동은 첫 페이지와 마지막 페이지의 이동 버튼을 올바르게 제한한다", () => {
  const render = (page, pageCount) =>
    renderToStaticMarkup(
      createElement(Pagination, { page, pageCount, onPageChange: () => {} }),
    );

  assert.equal(render(1, 1), "");
  const first = render(1, 3);
  const last = render(3, 3);
  assert.match(
    first,
    /<button(?=[^>]*aria-label="이전 페이지")(?=[^>]*disabled="")[^>]*>/,
  );
  assert.doesNotMatch(
    first,
    /<button(?=[^>]*aria-label="다음 페이지")(?=[^>]*disabled="")[^>]*>/,
  );
  assert.match(
    last,
    /<button(?=[^>]*aria-label="다음 페이지")(?=[^>]*disabled="")[^>]*>/,
  );
  assert.match(
    last,
    /<button(?=[^>]*aria-label="3페이지")(?=[^>]*aria-current="page")[^>]*>3<\/button>/,
  );
  assert.match(render(7, 20), /aria-hidden="true">…/);
});
