import "./TermsManagement.css";
import { PageHeader } from "@/components/ui/PageHeader";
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
        <>
          <PageHeader id="terms-title" title="약관·정책 관리" />
          <section className="terms-management__list" aria-label="문서 목록">
            <div className="terms-management__notice">
              <p>
                <strong>약관·정책 관리 연동 준비 중</strong>
              </p>
              <p>
                서버 기능이 연결되면 이곳에서 약관 목록과 상세를 확인하고 새
                버전을 게시할 수 있습니다.
              </p>
            </div>
          </section>
        </>
      )}
    </section>
  );
}
