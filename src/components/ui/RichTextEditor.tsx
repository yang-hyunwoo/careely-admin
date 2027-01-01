"use client";

import "./RichTextEditor.css";
import { Color } from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import { DOMParser as ProseMirrorDOMParser } from "@tiptap/pm/model";
import { TableKit } from "@tiptap/extension-table";
import { TextStyle } from "@tiptap/extension-text-style";
import { EditorContent, ReactNodeViewRenderer, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "./Button";
import { LoadingStatus } from "./Feedback";
import { FormField } from "./FormField";
import { EditorToolbar } from "./RichTextEditorToolbar";
import { EditorTextAlignment } from "./editorTextAlignment";
import { addsEditorMedia, RestrictEditorMedia } from "./RestrictEditorMedia";
import {
  PrivateEditorImage,
  type EditorImageUpload,
} from "./PrivateEditorImage";
import { YoutubeVideo } from "./youtubeVideo";
import { YoutubeVideoView } from "./YoutubeVideoView";

const extensions = [
  StarterKit.configure({
    link: { openOnClick: false, defaultProtocol: "https" },
  }),
  TextStyle,
  Color,
  Highlight.configure({ multicolor: true }),
  EditorTextAlignment,
  TableKit.configure({ table: { resizable: true } }),
  YoutubeVideo.extend({
    addNodeView() {
      return ReactNodeViewRenderer(YoutubeVideoView);
    },
  }),
];

export function RichTextEditor({
  label,
  initialContent = "",
  readOnly = false,
  onChange,
  onSourceModeChange,
  onSourceDirtyChange,
  imageUpload,
  allowMediaInsertion = true,
  onImageUploadBusyChange,
}: {
  label: string;
  initialContent?: string;
  readOnly?: boolean;
  onChange?: (content: {
    html: string;
    empty: boolean;
    hasImages: boolean;
  }) => void;
  onSourceModeChange?: (open: boolean) => void;
  onSourceDirtyChange?: (dirty: boolean) => void;
  imageUpload?: EditorImageUpload;
  allowMediaInsertion?: boolean;
  onImageUploadBusyChange?: (busy: boolean) => void;
}) {
  const [source, setSource] = useState<string | null>(null);
  const [sourceError, setSourceError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const imageInput = useRef<HTMLInputElement>(null);
  const uploadLock = useRef(false);
  const sourceField = useRef<HTMLTextAreaElement>(null);
  const sourceOpen = !readOnly && source !== null;
  const editorExtensions = useMemo(
    () => [
      ...extensions,
      ...(imageUpload
        ? [PrivateEditorImage.configure({ resolveUrl: imageUpload.resolveUrl })]
        : []),
      ...(allowMediaInsertion ? [] : [RestrictEditorMedia]),
    ],
    [imageUpload, allowMediaInsertion],
  );
  const editor = useEditor({
    immediatelyRender: false,
    extensions: editorExtensions,
    content: initialContent,
    editable: !readOnly,
    onUpdate: ({ editor }) => {
      if (!onChange) return;
      let hasVideo = false;
      let hasImages = false;
      editor.state.doc.descendants((node) => {
        if (node.type.name === YoutubeVideo.name) hasVideo = true;
        if (node.type.name === PrivateEditorImage.name) hasImages = true;
      });
      onChange({
        html: editor.getHTML(),
        empty: !hasVideo && !hasImages && !editor.getText().trim(),
        hasImages,
      });
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.setOptions({
      editorProps: {
        attributes: readOnly
          ? { role: "document", "aria-label": label }
          : { role: "textbox", "aria-label": label, "aria-multiline": "true" },
      },
    });
    editor.setEditable(!readOnly && !uploading, false);
  }, [editor, label, readOnly, uploading]);

  useEffect(() => {
    if (sourceOpen) sourceField.current?.focus();
  }, [sourceOpen]);

  if (!editor) return <LoadingStatus label="본문을 불러오는 중입니다." />;

  async function insertImages(files: readonly File[], position: number) {
    if (
      !editor ||
      !imageUpload ||
      !allowMediaInsertion ||
      !files.length ||
      readOnly ||
      sourceOpen ||
      uploadLock.current
    )
      return;
    if (
      files.some(
        (file) =>
          !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
          file.size < 1 ||
          file.size > 5 * 1024 * 1024,
      )
    ) {
      setUploadError("JPG·PNG·WEBP 이미지를 파일당 5MB 이하로 선택해 주세요.");
      return;
    }

    uploadLock.current = true;
    setUploading(true);
    setUploadError("");
    onImageUploadBusyChange?.(true);
    const images: { imageId: number; alt: string }[] = [];
    try {
      for await (const batch of imageUpload.upload(files)) {
        if (editor.isDestroyed) return;
        images.push(...batch);
      }
    } catch {
      if (!editor.isDestroyed)
        setUploadError(
          images.length
            ? "일부 이미지를 업로드하지 못했습니다. 완료된 이미지만 삽입했습니다."
            : "이미지를 업로드하지 못했습니다. 다시 시도해 주세요.",
        );
    } finally {
      uploadLock.current = false;
      if (!editor.isDestroyed) {
        if (images.length)
          editor.commands.insertContentAt(
            position,
            images.map((attrs) => ({
              type: PrivateEditorImage.name,
              attrs,
            })),
          );
        setUploading(false);
        onImageUploadBusyChange?.(false);
      }
    }
  }

  function closeSource() {
    setSource(null);
    setSourceError("");
    onSourceModeChange?.(false);
    onSourceDirtyChange?.(false);
    requestAnimationFrame(() => editor?.commands.focus());
  }

  function applySource(html: string) {
    if (!editor) return;
    const template = document.createElement("template");
    template.innerHTML = html;
    const content = ProseMirrorDOMParser.fromSchema(editor.schema).parse(
      template.content,
    );
    if (
      !allowMediaInsertion &&
      (addsEditorMedia(editor.state, content) ||
        template.content.querySelector("img"))
    ) {
      setSourceError(
        "이 화면에서는 이미지나 유튜브 영상을 추가할 수 없습니다.",
      );
      return;
    }
    editor.commands.setContent(content.toJSON(), { emitUpdate: true });
    closeSource();
  }

  return (
    <section
      className="rich-editor"
      aria-label={label}
      data-dragging={dragging || undefined}
      onDragOver={(event) => {
        if (
          (allowMediaInsertion && !imageUpload) ||
          !event.dataTransfer.types.includes("Files")
        )
          return;
        event.preventDefault();
        const accepting =
          allowMediaInsertion &&
          !readOnly &&
          !sourceOpen &&
          !uploadLock.current;
        event.dataTransfer.dropEffect = accepting ? "copy" : "none";
        setDragging(accepting);
      }}
      onDragLeave={(event) => {
        if (
          !(event.relatedTarget instanceof window.Node) ||
          !event.currentTarget.contains(event.relatedTarget)
        )
          setDragging(false);
      }}
      onDropCapture={(event) => {
        if (
          (allowMediaInsertion && !imageUpload) ||
          !event.dataTransfer.files.length
        )
          return;
        event.preventDefault();
        setDragging(false);
        if (
          !allowMediaInsertion ||
          readOnly ||
          sourceOpen ||
          uploadLock.current
        )
          return;
        const position =
          editor.view.posAtCoords({ left: event.clientX, top: event.clientY })
            ?.pos ?? editor.state.selection.from;
        void insertImages(Array.from(event.dataTransfer.files), position);
      }}
    >
      {!readOnly && !sourceOpen && (
        <EditorToolbar
          editor={editor}
          disabled={uploading}
          allowVideoInsertion={allowMediaInsertion}
          onChooseImages={
            allowMediaInsertion && imageUpload
              ? () => imageInput.current?.click()
              : undefined
          }
          onOpenSource={() => {
            setSource(editor.getHTML());
            onSourceModeChange?.(true);
          }}
        />
      )}
      {allowMediaInsertion && imageUpload && !readOnly && (
        <input
          ref={imageInput}
          type="file"
          aria-label="본문 이미지 파일"
          accept="image/jpeg,image/png,image/webp"
          multiple
          hidden
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? []);
            event.currentTarget.value = "";
            void insertImages(files, editor.state.selection.from);
          }}
        />
      )}
      {sourceOpen && (
        <div className="rich-editor__source">
          <FormField
            label="HTML 소스"
            error={sourceError || undefined}
            description="붙여넣은 HTML은 에디터가 지원하는 서식으로 변환됩니다."
          >
            {(field) => (
              <textarea
                {...field}
                ref={sourceField}
                value={source}
                spellCheck={false}
                onChange={(event) => {
                  const html = event.target.value;
                  setSource(html);
                  setSourceError("");
                  onSourceDirtyChange?.(html !== editor.getHTML());
                }}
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
      {uploading && (
        <p className="rich-editor__upload-status" role="status">
          이미지를 업로드 중입니다.
        </p>
      )}
      {uploadError && (
        <p className="rich-editor__upload-status" role="alert">
          {uploadError}
        </p>
      )}
    </section>
  );
}
