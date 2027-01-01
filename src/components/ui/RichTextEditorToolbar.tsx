import { useState } from "react";
import { type Editor, useEditorState } from "@tiptap/react";
import { Button } from "./Button";

export function EditorToolbar({
  editor,
  disabled,
  onOpenSource,
}: {
  editor: Editor;
  disabled: boolean;
  onOpenSource: () => void;
}) {
  const [link, setLink] = useState("");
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
    <div className="rich-editor__toolbar" role="group" aria-label="본문 서식">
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
      <label>
        글자색{" "}
        <input
          type="color"
          aria-label="글자색"
          disabled={disabled}
          onChange={(e) =>
            editor.chain().focus().setColor(e.target.value).run()
          }
        />
      </label>
      <label>
        강조색{" "}
        <input
          type="color"
          aria-label="강조색"
          defaultValue="#fff3bf"
          disabled={disabled}
          onChange={(e) =>
            editor
              .chain()
              .focus()
              .toggleHighlight({ color: e.target.value })
              .run()
          }
        />
      </label>
      <input
        type="text"
        inputMode="url"
        aria-label="링크 주소"
        placeholder="https://링크 주소"
        value={link}
        onChange={(e) => setLink(e.target.value)}
        disabled={disabled}
      />
      <Button
        type="button"
        disabled={disabled || !/^https?:\/\//i.test(link)}
        onClick={() => {
          editor
            .chain()
            .focus()
            .extendMarkRange("link")
            .setLink({ href: link })
            .run();
          setLink("");
        }}
      >
        링크 적용
      </Button>
      <Button
        type="button"
        disabled={disabled}
        onClick={() => editor.chain().focus().unsetLink().run()}
      >
        링크 해제
      </Button>
      <Button
        type="button"
        disabled={disabled}
        onClick={() => editor.chain().focus().undo().run()}
      >
        실행 취소
      </Button>
      <Button
        type="button"
        disabled={disabled}
        onClick={() => editor.chain().focus().redo().run()}
      >
        다시 실행
      </Button>
      <Button disabled={disabled} onClick={onOpenSource}>
        HTML 편집
      </Button>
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
  );
}
