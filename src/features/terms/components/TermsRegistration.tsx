"use client";

import "./TermsRegistration.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Alert } from "@/components/ui/Feedback";
import { FormField } from "@/components/ui/FormField";
import { PageHeader } from "@/components/ui/PageHeader";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { useAdminSessionStore } from "@/features/auth/store/useAdminSessionStore";
import {
  getPrivateEditorImageUrl,
  uploadPrivateEditorImages,
} from "@/features/images/api/adminImagesApi";
import { ApiError } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api/errors";
import {
  discardAdminTermDraft,
  findNewerPublishedTerm,
  publishAdminTermDraft,
  registerAdminTerm,
  updateAdminTermDraft,
} from "../api/adminTermsApi";
import type {
  AdminTermDetailDto,
  TermDocumentType,
} from "../dto/adminTermsDto";
import { getNextPreviewDraftVersion, savePreviewDraft } from "../previewDrafts";
import {
  previewDocumentTitles,
  previewDocumentTypes,
  type PreviewTermsDocument,
} from "../previewTerms";
import { useTermsNavigationGuard } from "./TermsNavigationGuard";
import { TermStatusBadge } from "./TermStatusBadge";

function localToday() {
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
}

const serverDocumentTypes: Record<
  PreviewTermsDocument["type"],
  TermDocumentType
> = {
  terms: "TERMS",
  privacy: "PRIVACY_POLICY",
  consent: "PRIVACY_COLLECTION_CONSENT",
};

const termImageUpload = {
  upload: uploadPrivateEditorImages,
  resolveUrl: getPrivateEditorImageUrl,
};

export function TermsRegistration({
  demo,
  detail,
  listHref,
  saved,
  onUpdated,
  publishRestriction,
  onRetryPublication,
}: {
  demo: boolean;
  detail?: AdminTermDetailDto;
  listHref?: string;
  saved?: boolean;
  onUpdated?: (detail: AdminTermDetailDto) => void;
  publishRestriction?: string | null;
  onRetryPublication?: () => void;
}) {
  const router = useRouter();
  const body = useRef({
    html: detail?.bodyHtml ?? "",
    empty: !detail?.bodyHtml,
  });
  const readOnly = !!detail && detail.status !== "DRAFT";
  const submitting = useRef(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [preview, setPreview] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [hasPreviewImages, setHasPreviewImages] = useState(false);
  const [sourceDirty, setSourceDirty] = useState(false);
  const [bodyDirty, setBodyDirty] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    type?: string;
    effectiveOn?: string;
    body?: string;
  }>({});
  const [saving, setSaving] = useState<PreviewTermsDocument["status"]>();
  const [pendingPublish, setPendingPublish] = useState<{
    type: PreviewTermsDocument["type"];
    effectiveOn: string;
    html: string;
  }>();
  const [plannedVersion, setPlannedVersion] = useState("");
  const [type, setType] = useState<PreviewTermsDocument["type"] | "">(
    () =>
      (Object.keys(serverDocumentTypes) as PreviewTermsDocument["type"][]).find(
        (type) => serverDocumentTypes[type] === detail?.documentType,
      ) ?? "",
  );
  const [defaultEffectiveOn] = useState(
    () => detail?.effectiveDate ?? localToday(),
  );
  const [effectiveDate, setEffectiveDate] = useState(defaultEffectiveOn);
  const initialType = detail
    ? (Object.keys(serverDocumentTypes) as PreviewTermsDocument["type"][]).find(
        (type) => serverDocumentTypes[type] === detail.documentType,
      )
    : "";
  const navigationGuard = useTermsNavigationGuard();
  const setDirty = navigationGuard?.setDirty;
  const backHref = listHref ?? (demo ? "/?preview=1" : "/");
  const [latestPublishRestriction, setLatestPublishRestriction] = useState("");
  const publishBlock = latestPublishRestriction || publishRestriction;
  const dirty =
    !readOnly &&
    (type !== initialType ||
      effectiveDate !== defaultEffectiveOn ||
      bodyDirty ||
      sourceDirty);

  useEffect(() => {
    setDirty?.(dirty);
    return () => setDirty?.(false);
  }, [dirty, setDirty]);

  async function discardDraft() {
    if (detail?.status !== "DRAFT" || submitting.current) return;
    submitting.current = true;
    setDiscarding(true);
    setError("");

    try {
      await discardAdminTermDraft(detail.id);
      setDirty?.(false);
      router.replace(backHref);
    } catch (error) {
      setError(
        error instanceof ApiError &&
          error.code === "TERM_DRAFT_DISCARD_CONFLICT"
          ? "초안 상태가 변경되어 폐기할 수 없습니다. 문서를 다시 열어 상태를 확인해 주세요."
          : apiErrorMessage(error),
      );
      submitting.current = false;
      setDiscarding(false);
    }
  }

  function selectDocumentType(type: PreviewTermsDocument["type"]) {
    setType(type);
    setFieldErrors((current) => ({ ...current, type: undefined }));
    if (!demo) return;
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

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      submitting.current ||
      sourceOpen ||
      readOnly ||
      uploadingImages ||
      hasPreviewImages
    )
      return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const effectiveOn = String(data.get("effectiveOn") ?? "");
    const status =
      (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ===
      "published"
        ? "published"
        : "draft";
    if (status === "published" && publishBlock) return;
    const errors = {
      type: type ? undefined : "문서 종류를 선택해 주세요.",
      effectiveOn: effectiveOn ? undefined : "시행일을 입력해 주세요.",
      body:
        status === "published" && body.current.empty
          ? "게시할 본문을 입력해 주세요."
          : undefined,
    };
    setFieldErrors(errors);
    setError("");
    if (!type || errors.effectiveOn || errors.body) {
      const invalidField = errors.type
        ? "select[name='type']"
        : errors.effectiveOn
          ? "input[name='effectiveOn']"
          : ".terms-registration__body [contenteditable='true']";
      requestAnimationFrame(() => {
        const field =
          form.querySelector<HTMLElement>(invalidField) ??
          form.querySelector<HTMLElement>(".terms-registration__body-error");
        field?.focus();
      });
      return;
    }

    const html = body.current.empty ? "" : body.current.html;
    if (status === "published") {
      setError("");
      setPendingPublish({ type, effectiveOn, html });
      return;
    }
    void save(type, effectiveOn, html, status);
  }

  async function save(
    type: PreviewTermsDocument["type"],
    effectiveOn: string,
    html: string,
    status: PreviewTermsDocument["status"],
  ) {
    if (submitting.current) return;
    const { state } = useAdminSessionStore.getState();
    if (state.kind !== "ready") return;
    submitting.current = true;
    setSaving(status);
    setError("");

    let draftSaved = false;
    try {
      if (detail && onUpdated) {
        if (status === "published") {
          const published = await findNewerPublishedTerm(detail);
          if (published) {
            setLatestPublishRestriction(
              `${published.version} 버전이 게시 중이어서 이 초안은 게시할 수 없습니다.`,
            );
            submitting.current = false;
            setSaving(undefined);
            return;
          }
        }
        const draft = await updateAdminTermDraft(detail.id, {
          bodyHtml: html,
          effectiveDate: effectiveOn,
        });
        draftSaved = true;
        if (status === "published") {
          const published = await publishAdminTermDraft(draft.id);
          setDirty?.(false);
          onUpdated({ ...draft, ...published });
        } else {
          setDirty?.(false);
          onUpdated(draft);
        }
        return;
      }
      if (detail) return;
      if (!demo) {
        await registerAdminTerm({
          documentType: serverDocumentTypes[type],
          bodyHtml: html,
          effectiveDate: effectiveOn,
          publish: status === "published",
        });
        setDirty?.(false);
        router.replace("/");
        return;
      }
      const id = crypto.randomUUID();
      savePreviewDraft(state.session.account.email, {
        id,
        type,
        effectiveOn,
        updatedOn: localToday(),
        status,
        content: html,
        summary: "",
        sections: [],
      });
      setDirty?.(false);
      router.replace(`/?preview=1#document=${id}`);
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.code === "TERM_VERSION_BEHIND_CURRENT"
      ) {
        setLatestPublishRestriction(apiErrorMessage(error));
      }
      setError(
        demo
          ? "브라우저에 초안을 저장하지 못했습니다. 다시 시도해 주세요."
          : draftSaved
            ? `초안은 저장됐지만 게시를 완료하지 못했습니다. ${apiErrorMessage(error)}`
            : apiErrorMessage(error),
      );
      submitting.current = false;
      setSaving(undefined);
    }
  }

  return (
    <section
      className={
        detail
          ? "terms-registration terms-registration--detail"
          : "terms-registration"
      }
      aria-labelledby="registration-title"
    >
      <Link
        href={backHref}
        onNavigate={(event) =>
          navigationGuard?.confirmNavigation(event, backHref)
        }
        className="terms-registration__back"
      >
        ← 목록으로
      </Link>
      <PageHeader
        id="registration-title"
        title={detail ? "약관·정책 상세" : "새 버전 등록"}
        actions={detail && <TermStatusBadge status={detail.status} />}
      />
      <form noValidate onSubmit={submit}>
        <div className="terms-registration__workspace">
          <aside
            className="terms-registration__settings"
            aria-labelledby="registration-settings"
          >
            <h2 id="registration-settings">문서 설정</h2>
            {readOnly && (
              <p className="terms-registration__locked-note">
                <span className="terms-registration__lock" aria-hidden="true" />
                {detail.status === "PUBLISHED"
                  ? "게시된 문서는 수정할 수 없습니다."
                  : detail.status === "DISCARDED"
                    ? "폐기된 초안은 수정할 수 없습니다."
                    : "만료된 문서는 수정할 수 없습니다."}
              </p>
            )}
            {readOnly ? (
              <dl className="terms-registration__metadata">
                <div>
                  <dt>문서 종류</dt>
                  <dd>{type && previewDocumentTypes[type]}</dd>
                </div>
                <div>
                  <dt>시행일</dt>
                  <dd>
                    <time dateTime={detail.effectiveDate}>
                      {detail.effectiveDate.replaceAll("-", ".")}
                    </time>
                  </dd>
                </div>
                <div>
                  <dt>버전</dt>
                  <dd>{detail.version}</dd>
                </div>
              </dl>
            ) : (
              <>
                <FormField label="문서 종류" error={fieldErrors.type}>
                  {(field) => (
                    <select
                      {...field}
                      name="type"
                      required
                      disabled={!!saving || !!detail}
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
                <FormField label="시행일" error={fieldErrors.effectiveOn}>
                  {(field) => (
                    <input
                      {...field}
                      name="effectiveOn"
                      type="date"
                      value={effectiveDate}
                      disabled={!!saving}
                      required
                      onChange={(event) => {
                        setEffectiveDate(event.target.value);
                        setFieldErrors((current) => ({
                          ...current,
                          effectiveOn: undefined,
                        }));
                      }}
                    />
                  )}
                </FormField>
                <div className="terms-registration__version">
                  <span id="registration-version-label">버전</span>
                  <output aria-labelledby="registration-version-label">
                    {detail?.version ??
                      (type
                        ? plannedVersion || "저장 시 자동 부여"
                        : "문서 종류를 선택해 주세요")}
                  </output>
                </div>
              </>
            )}
          </aside>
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
                {!readOnly && (
                  <Button
                    onClick={() => setPreview(!preview)}
                    disabled={!!saving || sourceOpen || uploadingImages}
                  >
                    {preview ? "편집하기" : "미리보기"}
                  </Button>
                )}
              </div>
              <RichTextEditor
                label="약관·정책 본문"
                initialContent={detail?.bodyHtml}
                readOnly={readOnly || preview || !!saving}
                imageUpload={demo ? undefined : termImageUpload}
                allowMediaInsertion={false}
                onImageUploadBusyChange={setUploadingImages}
                onSourceModeChange={setSourceOpen}
                onSourceDirtyChange={setSourceDirty}
                onChange={(content) => {
                  body.current = content;
                  setHasPreviewImages(content.hasImages);
                  setBodyDirty(
                    (content.empty ? "" : content.html) !==
                      (detail?.bodyHtml ?? ""),
                  );
                  if (!content.empty && fieldErrors.body) {
                    setFieldErrors((current) => ({
                      ...current,
                      body: undefined,
                    }));
                  }
                }}
              />
              {fieldErrors.body && (
                <p
                  className="terms-registration__body-error"
                  role="alert"
                  tabIndex={-1}
                >
                  {fieldErrors.body}
                </p>
              )}
            </div>
          </div>
        </div>
        {readOnly && detail.status === "PUBLISHED" && saved && (
          <p className="terms-registration__note" role="status">
            {detail.version} 버전을 게시했습니다.
          </p>
        )}
        {!readOnly && (
          <div className="terms-registration__footer">
            {hasPreviewImages && (
              <p
                className="terms-registration__note"
                id="terms-image-preview-note"
                role="status"
              >
                이미지는 미리보기에서 확인할 수 있습니다. 약관을 저장하려면
                본문에서 이미지를 빼 주세요.
              </p>
            )}
            {publishBlock && (
              <p
                className="terms-registration__note"
                id="terms-publish-restriction"
                role="status"
              >
                {publishBlock}
                {onRetryPublication && !latestPublishRestriction && (
                  <>
                    {" "}
                    <Button onClick={onRetryPublication}>다시 확인</Button>
                  </>
                )}
              </p>
            )}
            {saved && (
              <p className="terms-registration__note" role="status">
                초안 변경 사항을 저장했습니다.
              </p>
            )}
            {demo && (
              <p className="terms-registration__note">
                개발 미리보기 · 초안은 현재 브라우저 탭에만 저장됩니다.
              </p>
            )}
            {error && (
              <div className="terms-registration__action-error">
                <Alert>{error}</Alert>
              </div>
            )}
            <div className="terms-registration__actions">
              {detail?.status === "DRAFT" && (
                <Button
                  className="terms-registration__discard"
                  disabled={!!saving || discarding}
                  onClick={() => setConfirmDiscard(true)}
                >
                  {discarding ? "폐기 중…" : "초안 폐기"}
                </Button>
              )}
              <Button
                type="submit"
                value="draft"
                disabled={
                  !!saving ||
                  discarding ||
                  sourceOpen ||
                  uploadingImages ||
                  hasPreviewImages
                }
                aria-describedby={
                  hasPreviewImages ? "terms-image-preview-note" : undefined
                }
              >
                {saving === "draft" ? "저장 중…" : "초안 저장"}
              </Button>
              <Button
                type="submit"
                value="published"
                variant="primary"
                disabled={
                  !!saving ||
                  discarding ||
                  sourceOpen ||
                  !!publishBlock ||
                  uploadingImages ||
                  hasPreviewImages
                }
                aria-describedby={
                  hasPreviewImages
                    ? "terms-image-preview-note"
                    : publishBlock
                      ? "terms-publish-restriction"
                      : undefined
                }
              >
                {saving === "published" ? "게시 중…" : "저장 후 게시"}
              </Button>
            </div>
          </div>
        )}
      </form>
      {confirmDiscard && detail?.status === "DRAFT" && (
        <ConfirmDialog
          title="초안을 폐기할까요?"
          description={`${detail.version} 초안이 폐기됩니다. 폐기한 초안은 다시 수정하거나 게시할 수 없습니다.`}
          confirmLabel="초안 폐기"
          confirmTone="danger"
          primaryAction="cancel"
          onCancel={() => setConfirmDiscard(false)}
          onConfirm={() => {
            setConfirmDiscard(false);
            void discardDraft();
          }}
        />
      )}
      {pendingPublish && (
        <ConfirmDialog
          title="이 약관을 게시할까요?"
          description={`${previewDocumentTitles[pendingPublish.type]}${detail ? ` · ${detail.version}` : ""} · 시행일 ${pendingPublish.effectiveOn}${demo ? " · 개발 미리보기" : ""}`}
          confirmLabel="게시"
          onCancel={() => setPendingPublish(undefined)}
          onConfirm={() => {
            const { type, effectiveOn, html } = pendingPublish;
            setPendingPublish(undefined);
            void save(type, effectiveOn, html, "published");
          }}
        />
      )}
    </section>
  );
}
