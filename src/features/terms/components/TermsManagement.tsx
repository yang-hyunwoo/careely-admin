import "./TermsManagement.css";
import { AdminTermsList } from "./AdminTermsList";
import type { PreviewTermsDocument } from "../previewTerms";
import { TermsPreview } from "./TermsPreview";

export function TermsManagement({
  preview,
  email,
}: {
  preview?: PreviewTermsDocument[];
  email: string;
}) {
  return (
    <section className="terms-management" aria-labelledby="terms-title">
      {preview ? (
        <TermsPreview initialDocuments={preview} email={email} />
      ) : (
        <AdminTermsList />
      )}
    </section>
  );
}
