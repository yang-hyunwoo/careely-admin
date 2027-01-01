import {
  Node,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";
import { useEffect, useState } from "react";
import { Button } from "./Button";
import { editorMediaAlignment } from "./editorMediaAlignment";
import { ResizableEditorMedia } from "./ResizableEditorMedia";

export type EditorImageUpload = {
  upload: (
    files: readonly File[],
  ) => AsyncIterable<{ imageId: number; alt: string }[]>;
  resolveUrl: (
    imageId: number,
    signal: AbortSignal,
  ) => Promise<{ url: string; expiresAt: string }>;
};

const minWidth = 96;
const maxWidth = 1200;
const renewBeforeExpiry = 30_000;

function imageId(value: unknown) {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function imageWidth(value: unknown) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= minWidth && parsed <= maxWidth
    ? parsed
    : null;
}

function PrivateImageView({
  extension,
  node,
  updateAttributes,
  deleteNode,
}: NodeViewProps) {
  const id = imageId(node.attrs.imageId);
  const resolve = (
    extension.options as { resolveUrl?: EditorImageUpload["resolveUrl"] }
  ).resolveUrl;
  const [url, setUrl] = useState("");
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!id || !resolve) return;
    const controller = new AbortController();
    let timeout: ReturnType<typeof setTimeout> | undefined;

    const load = async () => {
      try {
        const preview = await resolve(id, controller.signal);
        if (controller.signal.aborted) return;
        const remaining = Date.parse(preview.expiresAt) - Date.now();
        if (!(remaining > 0)) {
          throw new Error("Invalid image preview");
        }
        setUrl(preview.url);
        setError(false);
        timeout = setTimeout(
          () => void load(),
          Math.max(1000, remaining - renewBeforeExpiry),
        );
      } catch {
        if (!controller.signal.aborted) {
          setError(true);
          setUrl("");
        }
      }
    };

    void load();
    return () => {
      controller.abort();
      clearTimeout(timeout);
    };
  }, [attempt, id, resolve]);

  return (
    <NodeViewWrapper className="rich-editor__image" contentEditable={false}>
      {url && !error ? (
        <ResizableEditorMedia
          label="이미지 크기 조절"
          width={imageWidth(node.attrs.width) ?? undefined}
          minWidth={minWidth}
          maxWidth={maxWidth}
          alignment={editorMediaAlignment(node.attrs.alignment)}
          onAlign={(alignment) => updateAttributes({ alignment })}
          onResize={(width) => updateAttributes({ width })}
          onRemove={deleteNode}
        >
          {/* Signed private URLs are fetched directly by the browser. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt={String(node.attrs.alt ?? "")}
            referrerPolicy="no-referrer"
            onError={() => setError(true)}
          />
        </ResizableEditorMedia>
      ) : error || !id || !resolve ? (
        <div className="rich-editor__image-notice" role="status">
          이미지를 불러오지 못했습니다.
          {id && resolve && (
            <Button
              onClick={() => {
                setError(false);
                setUrl("");
                setAttempt((count) => count + 1);
              }}
            >
              다시 시도
            </Button>
          )}
          <Button className="rich-editor__image-remove" onClick={deleteNode}>
            이미지 빼기
          </Button>
        </div>
      ) : (
        <div className="rich-editor__image-notice" role="status">
          이미지를 불러오는 중입니다.
        </div>
      )}
    </NodeViewWrapper>
  );
}

export const PrivateEditorImage = Node.create<{
  resolveUrl?: EditorImageUpload["resolveUrl"];
}>({
  name: "privateEditorImage",
  group: "block",
  atom: true,

  addAttributes() {
    return {
      imageId: {
        default: null,
        rendered: false,
        parseHTML: (element) =>
          imageId(element.getAttribute("data-editor-image-id")),
      },
      alt: {
        default: "",
        rendered: false,
        parseHTML: (element) =>
          element.getAttribute("data-editor-image-alt") ?? "",
      },
      width: {
        default: null,
        rendered: false,
        parseHTML: (element) =>
          imageWidth(element.getAttribute("data-editor-image-width")),
      },
      alignment: {
        default: "left",
        rendered: false,
        parseHTML: (element) =>
          editorMediaAlignment(element.getAttribute("data-editor-image-align")),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: "figure[data-editor-image-id]",
        getAttrs: (element) =>
          imageId(element.getAttribute("data-editor-image-id")) ? {} : false,
      },
    ];
  },

  renderHTML({ node }) {
    const width = imageWidth(node.attrs.width);
    return [
      "figure",
      {
        "data-editor-image-id": imageId(node.attrs.imageId),
        "data-editor-image-alt": String(node.attrs.alt ?? ""),
        ...(width && { "data-editor-image-width": width }),
        "data-editor-image-align": editorMediaAlignment(node.attrs.alignment),
      },
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(PrivateImageView);
  },
});
