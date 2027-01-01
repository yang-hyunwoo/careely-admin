import { Extension, type Editor } from "@tiptap/react";

const textBlocks = ["paragraph", "heading"];

export const textAlignments = [
  { value: "left", label: "글자 왼쪽 정렬" },
  { value: "center", label: "글자 가운데 정렬" },
  { value: "right", label: "글자 오른쪽 정렬" },
  { value: "justify", label: "글자 양쪽 정렬" },
] as const;

type TextAlignment = (typeof textAlignments)[number]["value"];

function isTextAlignment(value: unknown): value is TextAlignment {
  return textAlignments.some((option) => option.value === value);
}

export const EditorTextAlignment = Extension.create({
  name: "editorTextAlignment",
  addGlobalAttributes() {
    return [
      {
        types: textBlocks,
        attributes: {
          textAlignment: {
            default: "left",
            parseHTML(element) {
              const value =
                element.getAttribute("data-align") ?? element.style.textAlign;
              return isTextAlignment(value) ? value : "left";
            },
            renderHTML({ textAlignment }) {
              return isTextAlignment(textAlignment) && textAlignment !== "left"
                ? { "data-align": textAlignment }
                : {};
            },
          },
        },
      },
    ];
  },
});

export function setEditorTextAlignment(
  editor: Editor,
  textAlignment: TextAlignment,
) {
  return editor
    .chain()
    .focus()
    .command(({ tr, dispatch }) => {
      const { from, to } = tr.selection;
      let changed = false;
      tr.doc.nodesBetween(from, to, (node, position) => {
        if (
          !textBlocks.includes(node.type.name) ||
          node.attrs.textAlignment === textAlignment
        )
          return;
        if (dispatch)
          tr.setNodeMarkup(position, undefined, {
            ...node.attrs,
            textAlignment,
          });
        changed = true;
      });
      return changed;
    })
    .run();
}
