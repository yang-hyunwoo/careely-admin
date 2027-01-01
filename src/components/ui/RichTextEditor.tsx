"use client";

import "./RichTextEditor.css";
import { Color } from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import { DOMParser as ProseMirrorDOMParser } from "@tiptap/pm/model";
import { TableKit } from "@tiptap/extension-table";
import { TextStyle } from "@tiptap/extension-text-style";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef, useState } from "react";
import { Button } from "./Button";
import { LoadingStatus } from "./Feedback";
import { FormField } from "./FormField";
import { EditorToolbar } from "./RichTextEditorToolbar";

const extensions = [
  StarterKit.configure({
    link: { openOnClick: false, defaultProtocol: "https" },
  }),
  TextStyle,
  Color,
  Highlight.configure({ multicolor: true }),
  TableKit.configure({ table: { resizable: true } }),
];

export function RichTextEditor({
  label,
  initialContent = "",
  readOnly = false,
  onChange,
  onSourceModeChange,
}: {
  label: string;
  initialContent?: string;
  readOnly?: boolean;
  onChange?: (content: { html: string; empty: boolean }) => void;
  onSourceModeChange?: (open: boolean) => void;
}) {
  const [source, setSource] = useState<string | null>(null);
  const sourceField = useRef<HTMLTextAreaElement>(null);
  const sourceOpen = !readOnly && source !== null;
  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content: initialContent,
    editable: !readOnly,
    onUpdate: ({ editor }) =>
      onChange?.({ html: editor.getHTML(), empty: !editor.getText().trim() }),
  });

  useEffect(() => {
    if (!editor) return;
    editor.setOptions({
      editorProps: {
        attributes: readOnly
          ? {}
          : { role: "textbox", "aria-label": label, "aria-multiline": "true" },
      },
    });
    editor.setEditable(!readOnly, false);
  }, [editor, label, readOnly]);

  useEffect(() => {
    if (sourceOpen) sourceField.current?.focus();
  }, [sourceOpen]);

  if (!editor) return <LoadingStatus label="본문을 불러오는 중입니다." />;

  function closeSource() {
    setSource(null);
    onSourceModeChange?.(false);
    requestAnimationFrame(() => editor?.commands.focus());
  }

  function applySource(html: string) {
    if (!editor) return;
    const template = document.createElement("template");
    template.innerHTML = html;
    const content = ProseMirrorDOMParser.fromSchema(editor.schema).parse(
      template.content,
    );
    editor.commands.setContent(content.toJSON(), { emitUpdate: true });
    closeSource();
  }

  return (
    <section className="rich-editor" aria-label={label}>
      {!readOnly && !sourceOpen && (
        <EditorToolbar
          editor={editor}
          disabled={false}
          onOpenSource={() => {
            setSource(editor.getHTML());
            onSourceModeChange?.(true);
          }}
        />
      )}
      {sourceOpen && (
        <div className="rich-editor__source">
          <FormField
            label="HTML 소스"
            description="붙여넣은 HTML은 에디터가 지원하는 서식으로 변환됩니다."
          >
            {(field) => (
              <textarea
                {...field}
                ref={sourceField}
                value={source}
                spellCheck={false}
                onChange={(event) => setSource(event.target.value)}
              />
            )}
          </FormField>
          <div className="rich-editor__source-actions">
            <Button onClick={closeSource}>취소</Button>
            <Button variant="primary" onClick={() => applySource(source)}>
              소스 적용
            </Button>
          </div>
        </div>
      )}
      <EditorContent
        editor={editor}
        className="rich-editor__content"
        hidden={sourceOpen}
      />
    </section>
  );
}
