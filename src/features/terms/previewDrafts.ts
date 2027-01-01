import {
  nextPreviewVersion,
  previewDocumentTitles,
  previewTerms,
  type PreviewTermsDocument,
} from "./previewTerms";

function draftKey(email: string) {
  return `careely:preview-terms:${email}`;
}

function readPreviewDrafts(email: string): PreviewTermsDocument[] {
  const stored = sessionStorage.getItem(draftKey(email));
  return stored ? JSON.parse(stored) : [];
}

function publishedKey(email: string) {
  return `${draftKey(email)}:published-ids`;
}

function readPublishedIds(email: string): string[] {
  const stored = sessionStorage.getItem(publishedKey(email));
  return stored ? JSON.parse(stored) : [];
}

export function readPreviewDocuments(
  email: string,
  initialDocuments: readonly PreviewTermsDocument[],
): PreviewTermsDocument[] {
  const publishedIds = new Set(readPublishedIds(email));
  return [...readPreviewDrafts(email), ...initialDocuments].map((document) =>
    publishedIds.has(document.id)
      ? { ...document, status: "published" }
      : document,
  );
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

export function publishPreviewDocument(email: string, id: string) {
  const publishedIds = new Set(readPublishedIds(email));
  publishedIds.add(id);
  sessionStorage.setItem(
    publishedKey(email),
    JSON.stringify([...publishedIds]),
  );
}
