import { useEffect, useId, useRef, useState } from "react";
import { type Editor, useEditorState } from "@tiptap/react";
import { Button } from "./Button";
import { FormField } from "./FormField";
import { setEditorTextAlignment, textAlignments } from "./editorTextAlignment";
import { YoutubeVideo, youtubeVideoId } from "./youtubeVideo";

function isWebAddress(value: string) {
  if (!/^https?:\/\//i.test(value) || /\s/.test(value)) return false;
  try {
    return Boolean(new URL(value).hostname);
  } catch {
    return false;
  }
}

export function EditorToolbar({
  editor,
  disabled,
  onOpenSource,
  onChooseImages,
  allowVideoInsertion,
}: {
  editor: Editor;
  disabled: boolean;
  onOpenSource: () => void;
  onChooseImages?: () => void;
  allowVideoInsertion: boolean;
}) {
  const [link, setLink] = useState("");
  const [video, setVideo] = useState("");
  const [addressTool, setAddressTool] = useState<"link" | "video">();
  const [showFormatting, setShowFormatting] = useState(false);
  const formattingId = useId();
  const addressId = useId();
  const addressInput = useRef<HTMLInputElement>(null);
  const linkButton = useRef<HTMLButtonElement>(null);
  const videoButton = useRef<HTMLButtonElement>(null);
  const address = link.trim();
  const validLink = isWebAddress(address);
  const linkError =
    address && !validLink ? "올바른 URL을 입력해 주세요." : undefined;
  const videoId = youtubeVideoId(video);
  const videoError =
    video.trim() && !videoId ? "유튜브 영상 주소를 입력해 주세요." : undefined;

  useEffect(() => {
    if (addressTool) addressInput.current?.focus();
  }, [addressTool]);

  const selected = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      blockquote: e.isActive("blockquote"),
      h2: e.isActive("heading", { level: 2 }),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      table: e.isActive("table"),
      link: e.isActive("link"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
      textAlignment:
        e.getAttributes("heading").textAlignment ??
        e.getAttributes("paragraph").textAlignment ??
        "left",
    }),
  });
  const actions = [
    {
      label: "굵게",
      display: "B",
      active: selected.bold,
      run: () => editor.chain().focus().toggleBold().run(),
    },
    {
      label: "기울임",
      display: "I",
      active: selected.italic,
      run: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      label: "밑줄",
      display: "U",
      active: selected.underline,
      run: () => editor.chain().focus().toggleUnderline().run(),
    },
    {
      label: "제목",
      display: "H2",
      active: selected.h2,
      run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: "글머리 목록",
      display: "• 목록",
      active: selected.bullet,
      run: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      label: "번호 목록",
      display: "1. 목록",
      active: selected.ordered,
      run: () => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      label: "인용",
      display: "“ 인용",
      active: selected.blockquote,
      run: () => editor.chain().focus().toggleBlockquote().run(),
    },
  ];
  return (
    <>
      <div className="rich-editor__toolbar-toggle">
        <Button
          aria-expanded={showFormatting}
          aria-controls={formattingId}
          onClick={() => setShowFormatting((visible) => !visible)}
        >
          {showFormatting ? "서식 접기" : "서식 도구"}
        </Button>
      </div>
      <div
        id={formattingId}
        className="rich-editor__toolbar"
        data-expanded={showFormatting}
        role="group"
        aria-label="본문 서식"
      >
        <div
          className="rich-editor__group"
          role="group"
          aria-label="텍스트 서식"
        >
          {actions.map((action) => (
            <Button
              type="button"
              key={action.label}
              aria-pressed={action.active}
              aria-label={action.label}
              title={action.label}
              className="rich-editor__tool"
              disabled={disabled}
              onClick={action.run}
            >
              {action.display}
            </Button>
          ))}
        </div>
        <div className="rich-editor__group" role="group" aria-label="글자 정렬">
          {textAlignments.map(({ value, label }) => (
            <Button
              key={value}
              aria-label={label}
              aria-pressed={selected.textAlignment === value}
              title={label}
              disabled={disabled}
              onClick={() => setEditorTextAlignment(editor, value)}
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
        <div className="rich-editor__group" role="group" aria-label="색상">
          <label title="글자색">
            글자
            <input
              type="color"
              aria-label="글자색"
              disabled={disabled}
              onChange={(event) =>
                editor.chain().focus().setColor(event.target.value).run()
              }
            />
          </label>
          <label title="강조색">
            강조
            <input
              type="color"
              aria-label="강조색"
              defaultValue="#fff3bf"
              disabled={disabled}
              onChange={(event) =>
                editor
                  .chain()
                  .focus()
                  .toggleHighlight({ color: event.target.value })
                  .run()
              }
            />
          </label>
        </div>
        <div className="rich-editor__group" role="group" aria-label="삽입">
          {onChooseImages && (
            <Button disabled={disabled} onClick={onChooseImages}>
              이미지 추가
            </Button>
          )}
          <Button
            type="button"
            disabled={disabled}
            onClick={() =>
              editor
                .chain()
                .focus()
                .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                .run()
            }
          >
            표 삽입
          </Button>
          <Button
            ref={linkButton}
            title="링크 주소 입력"
            disabled={disabled}
            aria-expanded={addressTool === "link"}
            aria-controls={addressTool === "link" ? addressId : undefined}
            onClick={() =>
              setAddressTool(addressTool === "link" ? undefined : "link")
            }
          >
            링크
          </Button>
          {allowVideoInsertion && (
            <Button
              ref={videoButton}
              title="유튜브 동영상 URL 입력"
              disabled={disabled}
              aria-expanded={addressTool === "video"}
              aria-controls={addressTool === "video" ? addressId : undefined}
              onClick={() =>
                setAddressTool(addressTool === "video" ? undefined : "video")
              }
            >
              유튜브
            </Button>
          )}
        </div>
        <div className="rich-editor__group" role="group" aria-label="편집 도구">
          <Button
            type="button"
            title="실행 취소"
            aria-label="실행 취소"
            disabled={disabled || !selected.canUndo}
            onClick={() => editor.chain().focus().undo().run()}
          >
            ↶
          </Button>
          <Button
            type="button"
            title="다시 실행"
            aria-label="다시 실행"
            disabled={disabled || !selected.canRedo}
            onClick={() => editor.chain().focus().redo().run()}
          >
            ↷
          </Button>
          <Button disabled={disabled} onClick={onOpenSource}>
            HTML 편집
          </Button>
        </div>
        {addressTool && (
          <div className="rich-editor__address-panel" id={addressId}>
            <FormField
              label={addressTool === "link" ? "링크 주소" : "유튜브 영상 URL"}
              error={addressTool === "link" ? linkError : videoError}
              description={
                addressTool === "link" && linkError
                  ? "예: https://example.com"
                  : undefined
              }
            >
              {(field) => (
                <input
                  {...field}
                  ref={addressInput}
                  type="text"
                  inputMode="url"
                  placeholder={
                    addressTool === "link"
                      ? "https://example.com"
                      : "https://www.youtube.com/watch?v=…"
                  }
                  value={addressTool === "link" ? link : video}
                  onChange={(event) =>
                    addressTool === "link"
                      ? setLink(event.target.value)
                      : setVideo(event.target.value)
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter") event.preventDefault();
                    if (event.key === "Escape") {
                      event.preventDefault();
                      setAddressTool(undefined);
                      (addressTool === "link"
                        ? linkButton
                        : videoButton
                      ).current?.focus();
                    }
                  }}
                  disabled={disabled}
                />
              )}
            </FormField>
            <div className="rich-editor__address-actions">
              {addressTool === "link" ? (
                <>
                  <Button
                    disabled={disabled || !selected.link}
                    onClick={() => {
                      editor
                        .chain()
                        .focus()
                        .extendMarkRange("link")
                        .unsetLink()
                        .run();
                      setAddressTool(undefined);
                    }}
                  >
                    링크 해제
                  </Button>
                  <Button
                    variant="primary"
                    disabled={disabled || !validLink}
                    onClick={() => {
                      if (
                        editor
                          .chain()
                          .focus()
                          .extendMarkRange("link")
                          .setLink({ href: address })
                          .run()
                      ) {
                        setLink("");
                        setAddressTool(undefined);
                      }
                    }}
                  >
                    링크 적용
                  </Button>
                </>
              ) : (
                <Button
                  variant="primary"
                  disabled={disabled || !videoId}
                  onClick={() => {
                    if (
                      videoId &&
                      editor
                        .chain()
                        .focus()
                        .insertContent({
                          type: YoutubeVideo.name,
                          attrs: { videoId },
                        })
                        .run()
                    ) {
                      setVideo("");
                      setAddressTool(undefined);
                    }
                  }}
                >
                  영상 삽입
                </Button>
              )}
            </div>
          </div>
        )}
        {selected.table && (
          <div
            className="rich-editor__table-tools"
            role="group"
            aria-label="표 편집"
          >
            <span className="rich-editor__table-tools-label">표 편집</span>
            <Button
              type="button"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => editor.chain().focus().addRowAfter().run()}
            >
              행 추가
            </Button>
            <Button
              type="button"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => editor.chain().focus().deleteRow().run()}
            >
              행 삭제
            </Button>
            <span
              className="rich-editor__table-tools-divider"
              aria-hidden="true"
            />
            <Button
              type="button"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => editor.chain().focus().addColumnAfter().run()}
            >
              열 추가
            </Button>
            <Button
              type="button"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => editor.chain().focus().deleteColumn().run()}
            >
              열 삭제
            </Button>
            <span
              className="rich-editor__table-tools-divider"
              aria-hidden="true"
            />
            <Button
              type="button"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => editor.chain().focus().deleteTable().run()}
            >
              표 삭제
            </Button>
          </div>
        )}
      </div>
    </>
  );
}
