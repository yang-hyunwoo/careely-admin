import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import type { Node as EditorDocument } from "@tiptap/pm/model";
import { Extension } from "@tiptap/react";

function mediaCounts(document: EditorDocument) {
  const counts = new Map<string, number>();
  document.descendants((node) => {
    const id =
      node.type.name === "youtubeVideo"
        ? node.attrs.videoId
        : node.type.name === "privateEditorImage"
          ? node.attrs.imageId
          : null;
    if (id == null) return;
    const key = `${node.type.name}:${id}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });
  return counts;
}

const restriction = new PluginKey<Map<string, number>>("restrictEditorMedia");

export function addsEditorMedia(state: EditorState, next: EditorDocument) {
  const existing = restriction.getState(state) ?? mediaCounts(state.doc);
  return [...mediaCounts(next)].some(
    ([key, count]) => count > (existing.get(key) ?? 0),
  );
}

export const RestrictEditorMedia = Extension.create({
  name: "restrictEditorMedia",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: restriction,
        state: {
          init: (_, state) => mediaCounts(state.doc),
          apply: (_, initial) => initial,
        },
        filterTransaction(transaction, state) {
          return (
            !transaction.docChanged || !addsEditorMedia(state, transaction.doc)
          );
        },
      }),
    ];
  },
});
