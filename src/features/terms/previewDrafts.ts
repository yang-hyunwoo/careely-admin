import {
  nextPreviewVersion,
  previewDocumentTitles,
  previewTerms,
  type PreviewTermsDocument,
} from "./previewTerms";

function draftKey(email: string) {
  return `careely:preview-terms:${email}`;
}

export function readPreviewDrafts(email: string): PreviewTermsDocument[] {
  const stored = sessionStorage.getItem(draftKey(email));
  return stored ? JSON.parse(stored) : [];
}

export function getNextPreviewDraftVersion(
  email: string,
  type: PreviewTermsDocument["type"],
) {
  return nextPreviewVersion(type, [
    ...previewTerms,
    ...readPreviewDrafts(email),
  ]);
}

export function savePreviewDraft(
  email: string,
  draft: Omit<PreviewTermsDocument, "title" | "version">,
) {
  const drafts = readPreviewDrafts(email);
  const version = nextPreviewVersion(draft.type, [...previewTerms, ...drafts]);
  const title = previewDocumentTitles[draft.type];
  sessionStorage.setItem(
    draftKey(email),
    JSON.stringify([{ ...draft, title, version }, ...drafts]),
  );
}

export function publishSavedPreviewDraft(email: string, id: string) {
  const drafts = readPreviewDrafts(email);
  sessionStorage.setItem(
    draftKey(email),
    JSON.stringify(
      drafts.map((draft) =>
        draft.id === id ? { ...draft, status: "published" } : draft,
      ),
    ),
  );
}
