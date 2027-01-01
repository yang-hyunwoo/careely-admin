export type EditorMediaAlignment = "left" | "center" | "right";

export function editorMediaAlignment(value: unknown): EditorMediaAlignment {
  return value === "center" || value === "right" ? value : "left";
}
