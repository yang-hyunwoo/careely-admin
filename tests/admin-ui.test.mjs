import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createElement, useId } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";

function loadUi(name, imports = {}, extension = "tsx") {
  const file = new URL(
    `../src/components/ui/${name}.${extension}`,
    import.meta.url,
  );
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

test("약관 이미지의 본문 표현은 이미지 ID와 서식만 담고 서명 URL은 포함하지 않는다", () => {
  const { PrivateEditorImage } = loadUi("PrivateEditorImage", {
    "@tiptap/react": { Node: { create: (extension) => extension } },
    "./Button": loadUi("Button"),
    "./editorMediaAlignment": loadUi("editorMediaAlignment", {}, "ts"),
    "./ResizableEditorMedia": {},
  });
  assert.deepEqual(
    PrivateEditorImage.renderHTML({
      node: {
        attrs: {
          imageId: 42,
          alt: "문서 안내 이미지",
          width: 450,
          alignment: "center",
          src: "https://images.example.test/signed",
        },
      },
    }),
    [
      "figure",
      {
        "data-editor-image-id": 42,
        "data-editor-image-alt": "문서 안내 이미지",
        "data-editor-image-width": 450,
        "data-editor-image-align": "center",
      },
    ],
  );
});

test("유튜브 동영상은 허용한 주소에서 영상 ID를 읽고 고정된 임베드 주소만 사용한다", () => {
  const { YoutubeVideo, youtubeVideoId } = loadUi(
    "youtubeVideo",
    {
      "@tiptap/react": { Node: { create: (extension) => extension } },
      "./editorMediaAlignment": loadUi("editorMediaAlignment", {}, "ts"),
    },
    "ts",
  );
  const id = "zY7_tK2-Bq8";
  const src = `https://www.youtube-nocookie.com/embed/${id}`;
  assert.equal(youtubeVideoId(`https://youtu.be/${id}?si=share`), id);
  assert.equal(youtubeVideoId(`https://www.youtube.com/watch?v=${id}`), id);
  assert.equal(youtubeVideoId(`https://www.youtube.com/shorts/${id}`), id);
  assert.equal(
    youtubeVideoId(`https://youtube.com.example.test/watch?v=${id}`),
    null,
  );
  assert.equal(youtubeVideoId(`https://www.youtube.com/watch?v=short`), null);
  const [parseRule] = YoutubeVideo.parseHTML();
  assert.deepEqual(
    parseRule.getAttrs({
      getAttribute: (name) => (name === "src" ? src : "437"),
    }),
    {
      videoId: id,
      width: "437",
    },
  );
  assert.deepEqual(
    parseRule.getAttrs({
      getAttribute: (name) => (name === "src" ? src : "9999"),
    }),
    {
      videoId: id,
      width: null,
    },
  );
  assert.equal(
    parseRule.getAttrs({ getAttribute: () => `${src}?autoplay=1` }),
    false,
  );
  assert.equal(
    YoutubeVideo.renderHTML({ node: { attrs: { videoId: id } } })[1].src,
    src,
  );
  assert.equal(
    YoutubeVideo.renderHTML({
      node: { attrs: { videoId: id, width: "560" } },
    })[1].width,
    "560",
  );
  for (const width of ["239", "1201", "50%", "360px", "0360", "360.5"]) {
    assert.equal(
      YoutubeVideo.renderHTML({
        node: { attrs: { videoId: id, width } },
      })[1].width,
      undefined,
    );
  }
  assert.equal(
    YoutubeVideo.renderHTML({
      node: { attrs: { videoId: id, alignment: "right" } },
    })[1]["data-align"],
    "right",
  );
  assert.equal(
    YoutubeVideo.renderHTML({
      node: { attrs: { videoId: id, alignment: "justify" } },
    })[1]["data-align"],
    undefined,
  );
});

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
