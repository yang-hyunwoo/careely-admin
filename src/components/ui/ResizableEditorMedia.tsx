import {
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Button } from "./Button";
import type { EditorMediaAlignment } from "./editorMediaAlignment";

const alignments = [
  { value: "left", label: "왼쪽 정렬" },
  { value: "center", label: "가운데 정렬" },
  { value: "right", label: "오른쪽 정렬" },
] as const;

export function ResizableEditorMedia({
  width,
  minWidth,
  maxWidth,
  label,
  alignment,
  onAlign,
  onResize,
  onRemove,
  children,
}: {
  width?: number;
  minWidth: number;
  maxWidth: number;
  label: string;
  alignment: EditorMediaAlignment;
  onAlign: (alignment: EditorMediaAlignment) => void;
  onResize: (width: number) => void;
  onRemove?: () => void;
  children: ReactNode;
}) {
  const container = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    width: number;
    horizontal: 1 | -1;
    vertical: 1 | -1;
    ratio: number;
  }>(null);
  const [dragWidth, setDragWidth] = useState<number>();
  const currentWidth = dragWidth ?? width;

  function maximumWidth() {
    return Math.max(
      minWidth,
      Math.min(maxWidth, container.current?.clientWidth ?? maxWidth),
    );
  }

  function clampWidth(value: number) {
    return Math.max(minWidth, Math.min(maximumWidth(), Math.round(value)));
  }

  function startResize(
    event: PointerEvent<HTMLButtonElement>,
    side: "left" | "right",
    edge: "top" | "bottom",
  ) {
    if (event.button !== 0 || !frame.current || drag.current) return;
    event.preventDefault();
    event.currentTarget.focus();
    event.currentTarget.setPointerCapture(event.pointerId);
    const width = frame.current.clientWidth;
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      width,
      horizontal: side === "left" ? -1 : 1,
      vertical: edge === "top" ? -1 : 1,
      ratio: width / (surface.current?.clientHeight || width || 1),
    };
  }

  function draggedWidth(
    start: NonNullable<typeof drag.current>,
    event: PointerEvent<HTMLButtonElement>,
  ) {
    const horizontal = (event.clientX - start.x) * start.horizontal;
    const vertical = (event.clientY - start.y) * start.vertical * start.ratio;
    return clampWidth(
      start.width +
        (Math.abs(horizontal) >= Math.abs(vertical) ? horizontal : vertical),
    );
  }

  function moveResize(event: PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (start?.id !== event.pointerId) return;
    setDragWidth(draggedWidth(start, event));
  }

  function finishResize(event: PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (start?.id !== event.pointerId) return;
    const next = draggedWidth(start, event);
    drag.current = null;
    setDragWidth(undefined);
    if (
      (event.clientX !== start.x || event.clientY !== start.y) &&
      next !== start.width
    ) {
      onResize(next);
    }
  }

  function cancelResize() {
    drag.current = null;
    setDragWidth(undefined);
  }

  function resizeWithKeyboard(event: KeyboardEvent<HTMLButtonElement>) {
    const base = frame.current?.clientWidth ?? maximumWidth();
    const widths: Record<string, number> = {
      ArrowLeft: base - 16,
      ArrowDown: base - 16,
      ArrowRight: base + 16,
      ArrowUp: base + 16,
      Home: minWidth,
      End: maximumWidth(),
    };
    const next = widths[event.key];
    if (typeof next !== "number") return;
    event.preventDefault();
    onResize(clampWidth(next));
  }

  function resizeHandle(side: "left" | "right", edge: "top" | "bottom") {
    const corner = `${side === "left" ? "왼쪽" : "오른쪽"} ${edge === "top" ? "위" : "아래"}`;
    return (
      <button
        type="button"
        role="slider"
        className="rich-editor__media-resize"
        data-side={side}
        data-edge={edge}
        title={`${corner}를 끌어서 크기 조절`}
        aria-label={`${label} (${corner})`}
        aria-valuemin={minWidth}
        aria-valuemax={maxWidth}
        aria-valuenow={currentWidth ?? maxWidth}
        aria-valuetext={currentWidth ? `${currentWidth}픽셀` : "전체 폭"}
        onPointerDown={(event) => startResize(event, side, edge)}
        onPointerMove={moveResize}
        onPointerUp={finishResize}
        onPointerCancel={cancelResize}
        onLostPointerCapture={cancelResize}
        onKeyDown={resizeWithKeyboard}
      />
    );
  }

  return (
    <div
      ref={container}
      className="rich-editor__media"
      data-alignment={alignment}
    >
      <div className="rich-editor__media-controls">
        <div
          className="rich-editor__media-alignments"
          role="group"
          aria-label="미디어 정렬"
        >
          {alignments.map(({ value, label }) => (
            <Button
              key={value}
              aria-pressed={alignment === value}
              aria-label={label}
              title={label}
              onClick={() => onAlign(value)}
            >
              <span
                className="rich-editor__media-align-icon"
                data-align={value}
                aria-hidden="true"
              >
                <span />
                <span />
                <span />
              </span>
            </Button>
          ))}
        </div>
        {onRemove && <Button onClick={onRemove}>이미지 빼기</Button>}
      </div>
      <div
        ref={frame}
        className="rich-editor__media-frame"
        data-alignment={alignment}
        style={{ width: currentWidth ?? "100%" }}
      >
        <div ref={surface} className="rich-editor__media-surface">
          {resizeHandle("left", "top")}
          {resizeHandle("right", "top")}
          {children}
          {resizeHandle("left", "bottom")}
          {resizeHandle("right", "bottom")}
        </div>
      </div>
    </div>
  );
}
