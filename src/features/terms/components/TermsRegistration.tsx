"use client";

import "./TermsRegistration.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Feedback";
import { FormField } from "@/components/ui/FormField";
import { PageHeader } from "@/components/ui/PageHeader";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { useAdminSessionStore } from "@/features/auth/store/useAdminSessionStore";
import { getNextPreviewDraftVersion, savePreviewDraft } from "../previewDrafts";
import {
  previewDocumentTitles,
  previewDocumentTypes,
  type PreviewTermsDocument,
} from "../previewTerms";

function localToday() {
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
}

export function TermsRegistration() {
  const router = useRouter();
  const body = useRef({ html: "", empty: true });
  const submitting = useRef(false);
  const [preview, setPreview] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState<PreviewTermsDocument["status"]>();
  const [plannedVersion, setPlannedVersion] = useState("");
  const [type, setType] = useState<PreviewTermsDocument["type"] | "">("");
  const [defaultEffectiveOn] = useState(localToday);

  function selectDocumentType(type: PreviewTermsDocument["type"]) {
    setType(type);
    const { state } = useAdminSessionStore.getState();
    if (state.kind !== "ready") return;

    try {
      const version = getNextPreviewDraftVersion(
        state.session.account.email,
        type,
      );
      setPlannedVersion(`${version} 예정`);
    } catch {
      setPlannedVersion("저장 시 자동 부여");
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || sourceOpen) return;

    const data = new FormData(event.currentTarget);
    const effectiveOn = String(data.get("effectiveOn"));
    const status =
      (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ===
      "published"
        ? "published"
        : "draft";
    if (!type || body.current.empty) {
      setError("문서 종류를 선택하고 본문을 입력해 주세요.");
      return;
    }

    const { state } = useAdminSessionStore.getState();
    if (state.kind !== "ready") return;
    submitting.current = true;
    setSaving(status);
    setError("");

    try {
      const id = crypto.randomUUID();
      savePreviewDraft(state.session.account.email, {
        id,
        type,
        effectiveOn,
        updatedOn: localToday(),
        status,
        content: body.current.html,
        summary: "",
        sections: [],
      });
      router.replace(`/#document=${id}`);
    } catch {
      setError("브라우저에 초안을 저장하지 못했습니다. 다시 시도해 주세요.");
      submitting.current = false;
      setSaving(undefined);
    }
  }

  return (
    <section
      className="terms-registration"
      aria-labelledby="registration-title"
    >
      <Link href="/" className="terms-registration__back">
        ← 목록으로
      </Link>
      <PageHeader id="registration-title" title="새 버전 등록" />
      <form onSubmit={save}>
        <div className="terms-registration__workspace">
          <div className="terms-registration__document">
            <dl className="terms-registration__document-name">
              <dt>문서명</dt>
              <dd aria-live="polite">
                {type
                  ? previewDocumentTitles[type]
                  : "문서 종류를 선택해 주세요"}
              </dd>
            </dl>
            <div className="terms-registration__body">
              <div className="terms-registration__body-header">
                <h2>{preview ? "본문 미리보기" : "약관·정책 본문"}</h2>
                <Button
                  onClick={() => setPreview(!preview)}
                  disabled={!!saving || sourceOpen}
                >
                  {preview ? "편집하기" : "미리보기"}
                </Button>
              </div>
              <RichTextEditor
                label="약관·정책 본문"
                readOnly={preview}
                onSourceModeChange={setSourceOpen}
                onChange={(content) => {
                  body.current = content;
                }}
              />
            </div>
          </div>
          <aside
            className="terms-registration__settings"
            aria-labelledby="registration-settings"
          >
            <h2 id="registration-settings">문서 설정</h2>
            <FormField label="문서 종류">
              {(field) => (
                <select
                  {...field}
                  name="type"
                  required
                  value={type}
                  onChange={(event) =>
                    selectDocumentType(
                      event.target.value as PreviewTermsDocument["type"],
                    )
                  }
                >
                  <option value="" disabled>
                    선택해 주세요
                  </option>
                  {Object.entries(previewDocumentTypes).map(
                    ([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ),
                  )}
                </select>
              )}
            </FormField>
            <div className="terms-registration__version">
              <span id="registration-version-label">버전</span>
              <output aria-labelledby="registration-version-label">
                {plannedVersion || "문서 종류를 선택해 주세요"}
              </output>
            </div>
            <FormField label="시행일">
              {(field) => (
                <input
                  {...field}
                  name="effectiveOn"
                  type="date"
                  defaultValue={defaultEffectiveOn}
                  required
                />
              )}
            </FormField>
          </aside>
        </div>
        {error && <Alert>{error}</Alert>}
        <div className="terms-registration__footer">
          <p className="terms-registration__note">
            개발 미리보기 · 초안은 현재 브라우저 탭에만 저장됩니다.
          </p>
          <div className="terms-registration__actions">
            <Button
              type="submit"
              value="draft"
              disabled={!!saving || sourceOpen}
            >
              {saving === "draft" ? "저장 중…" : "초안 저장"}
            </Button>
            <Button
              type="submit"
              value="published"
              variant="primary"
              disabled={!!saving || sourceOpen}
            >
              {saving === "published" ? "게시 중…" : "저장 후 게시"}
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}
