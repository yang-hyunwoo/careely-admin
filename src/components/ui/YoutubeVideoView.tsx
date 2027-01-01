import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { ResizableEditorMedia } from "./ResizableEditorMedia";
import { editorMediaAlignment } from "./editorMediaAlignment";
import {
  youtubeEmbedSrc,
  youtubeVideoMaxWidth,
  youtubeVideoMinWidth,
  youtubeVideoWidth,
} from "./youtubeVideo";

export function YoutubeVideoView({ node, updateAttributes }: NodeViewProps) {
  const src = youtubeEmbedSrc(node.attrs.videoId);
  if (!src) return <NodeViewWrapper />;
  const width = youtubeVideoWidth(node.attrs.width);

  return (
    <NodeViewWrapper className="rich-editor__video" contentEditable={false}>
      <ResizableEditorMedia
        label="영상 크기 조절"
        alignment={editorMediaAlignment(node.attrs.alignment)}
        onAlign={(alignment) => updateAttributes({ alignment })}
        width={width ? Number(width) : undefined}
        minWidth={youtubeVideoMinWidth}
        maxWidth={youtubeVideoMaxWidth}
        onResize={(width) => updateAttributes({ width: String(width) })}
      >
        <iframe
          src={src}
          width={width ?? undefined}
          title="YouTube 동영상"
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </ResizableEditorMedia>
    </NodeViewWrapper>
  );
}
