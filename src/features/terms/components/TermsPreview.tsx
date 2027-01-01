"use client";

import "./TermsPreview.css";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/Feedback";
import { FormField } from "@/components/ui/FormField";
import { DataTable } from "@/components/ui/DataTable";
import { Pagination } from "@/components/ui/Pagination";
import { PageHeader } from "@/components/ui/PageHeader";
import { publishSavedPreviewDraft, readPreviewDrafts } from "../previewDrafts";
import {
  previewDocumentTypes,
  type PreviewTermsDocument,
} from "../previewTerms";

const statusLabel = { draft: "게시 전", published: "게시됨" };
const RichTextEditor = dynamic(() =>
  import("@/components/ui/RichTextEditor").then(
    (module) => module.RichTextEditor,
  ),
);
const pageSize = 10;
const emptyFilters = { keyword: "", status: "", type: "" };
const statusFilters = [
  { value: "", label: "전체" },
  { value: "draft", label: "게시 전" },
  { value: "published", label: "게시됨" },
] as const;

export function TermsPreview({
  initialDocuments,
  email,
}: {
  initialDocuments: PreviewTermsDocument[];
  email: string;
}) {
  const [documents, setDocuments] = useState(initialDocuments);
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [documentType, setDocumentType] = useState("");
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string>();
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const previousRow = useRef<string | undefined>(undefined);
  const listRef = useRef<HTMLTableElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const selected = documents.find(({ id }) => id === selectedId);
  const canPublish = selected?.status === "draft";
  const searchText = appliedFilters.keyword;
  const visibleDocuments = documents.filter(
    ({ title, version, status, type }) =>
      (!appliedFilters.status || status === appliedFilters.status) &&
      (!appliedFilters.type || type === appliedFilters.type) &&
      [title, version].some((value) =>
        value.toLowerCase().includes(searchText),
      ),
  );
  const pageCount = Math.ceil(visibleDocuments.length / pageSize);
  const currentPage = Math.min(page, Math.max(1, pageCount));
  const pageDocuments = visibleDocuments.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  useEffect(() => {
    try {
      setDocuments([...readPreviewDrafts(email), ...initialDocuments]);
    } catch {
      setDocuments(initialDocuments);
    }
  }, [email, initialDocuments]);

  useEffect(() => {
    function syncDocument() {
      const id = new URLSearchParams(window.location.hash.slice(1)).get(
        "document",
      );
      if (id) previousRow.current = id;
      setSelectedId(id ?? undefined);
      setConfirming(false);
      setNotice("");
    }

    syncDocument();
    window.addEventListener("popstate", syncDocument);
    window.addEventListener("hashchange", syncDocument);
    return () => {
      window.removeEventListener("popstate", syncDocument);
      window.removeEventListener("hashchange", syncDocument);
    };
  }, []);

  useEffect(() => {
    if (selectedId) {
      heading.current?.focus();
    } else if (previousRow.current) {
      const row = [...(listRef.current?.querySelectorAll("button") ?? [])].find(
        (button) => button.dataset.document === previousRow.current,
      );
      (row ?? searchInput.current)?.focus();
    }
  }, [selectedId]);

  function openDocument(id: string) {
    const url = new URL(window.location.href);
    url.hash = new URLSearchParams({ document: id }).toString();
    window.history.pushState(
      { ...window.history.state, careelyTermsFromList: true },
      "",
      url,
    );
    previousRow.current = id;
    setSelectedId(id);
    setConfirming(false);
    setNotice("");
  }

  function returnToList() {
    if (window.history.state?.careelyTermsFromList) {
      window.history.back();
      return;
    }

    const url = new URL(window.location.href);
    url.hash = "";
    window.history.replaceState(window.history.state, "", url);
    setSelectedId(undefined);
    setConfirming(false);
    setNotice("");
  }

  function publish() {
    if (!selected || !canPublish || !confirming) return;
    try {
      if (selected.content) publishSavedPreviewDraft(email, selected.id);
    } catch {
      setConfirming(false);
      setNotice("게시 상태를 저장하지 못했습니다. 다시 시도해 주세요.");
      return;
    }
    setDocuments((current) =>
      current.map((document) =>
        document.id === selected.id
          ? { ...document, status: "published" }
          : document,
      ),
    );
    setConfirming(false);
    setNotice(
      `${selected.title} ${selected.version}의 게시 상태가 미리보기에 반영됐습니다.`,
    );
    requestAnimationFrame(() => heading.current?.focus());
  }

  return (
    <>
      {selected && (
        <Button className="terms-management__back" onClick={returnToList}>
          <span aria-hidden="true">← </span>목록으로
        </Button>
      )}
      <PageHeader
        id="terms-title"
        title="약관·정책 관리"
        actions={
          !selected && (
            <Link
              className="ui-button ui-button--primary terms-management__register"
              href="/terms/new"
            >
              새 버전 등록
            </Link>
          )
        }
      />
      {!selected ? (
        <section
          className="terms-management__list--interactive"
          aria-label="문서 목록"
        >
          <form
            role="search"
            aria-label="약관·정책 검색"
            className="terms-management__search"
            onSubmit={(event) => {
              event.preventDefault();
              setAppliedFilters({
                keyword: keyword.trim().toLowerCase(),
                status: statusFilter,
                type: documentType,
              });
              setPage(1);
            }}
          >
            <FormField label="문서명·버전">
              {(field) => (
                <input
                  {...field}
                  ref={searchInput}
                  type="search"
                  name="keyword"
                  placeholder="문서명 또는 버전 입력"
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                />
              )}
            </FormField>
            <FormField label="문서 종류">
              {(field) => (
                <select
                  {...field}
                  name="documentType"
                  value={documentType}
                  onChange={(event) => setDocumentType(event.target.value)}
                >
                  <option value="">전체</option>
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
            <FormField label="게시 상태">
              {(field) => (
                <select
                  {...field}
                  name="status"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  {statusFilters.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
            <div className="terms-management__search-actions">
              <Button
                onClick={() => {
                  setKeyword("");
                  setStatusFilter("");
                  setDocumentType("");
                  setAppliedFilters(emptyFilters);
                  setPage(1);
                  searchInput.current?.focus();
                }}
              >
                초기화
              </Button>
              <Button type="submit" variant="primary">
                검색
              </Button>
            </div>
          </form>
          <p className="terms-management__result-count" role="status">
            총 {visibleDocuments.length}건
          </p>
          <DataTable
            className="terms-management__documents"
            aria-label="문서 목록"
            ref={listRef}
          >
            <thead>
              <tr>
                <th scope="col">문서명</th>
                <th scope="col">버전</th>
                <th scope="col">상태</th>
                <th scope="col" className="terms-management__effective">
                  시행일
                </th>
                <th scope="col" className="terms-management__updated">
                  수정일
                </th>
                <th scope="col">관리</th>
              </tr>
            </thead>
            <tbody>
              {!pageDocuments.length && (
                <tr className="terms-management__empty-row">
                  <td colSpan={6}>
                    <EmptyState>
                      {documents.length
                        ? "검색 조건에 맞는 문서가 없습니다."
                        : "등록된 문서가 없습니다."}
                    </EmptyState>
                  </td>
                </tr>
              )}
              {pageDocuments.map((document) => (
                <tr
                  key={document.id}
                  className="terms-management__document-row"
                >
                  <th scope="row">{document.title}</th>
                  <td className="terms-management__version">
                    {document.version}
                  </td>
                  <td>
                    <span
                      className="terms-management__status"
                      data-status={document.status}
                    >
                      {statusLabel[document.status]}
                    </span>
                  </td>
                  <td className="terms-management__effective">
                    <time dateTime={document.effectiveOn}>
                      {document.effectiveOn.replaceAll("-", ".")}
                    </time>
                  </td>
                  <td className="terms-management__updated">
                    <time dateTime={document.updatedOn}>
                      {document.updatedOn.replaceAll("-", ".")}
                    </time>
                  </td>
                  <td>
                    <Button
                      className="terms-management__document-action"
                      data-document={document.id}
                      aria-label={`${document.title} ${document.version} 상세 보기`}
                      onClick={() => openDocument(document.id)}
                    >
                      상세
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
          <Pagination
            page={currentPage}
            pageCount={pageCount}
            onPageChange={setPage}
          />
        </section>
      ) : (
        <section
          className="terms-management__detail"
          aria-labelledby="terms-detail-title"
        >
          <header className="terms-management__detail-header">
            <div className="terms-management__detail-heading">
              <div>
                <h2 id="terms-detail-title" ref={heading} tabIndex={-1}>
                  {selected.title}
                </h2>
                <div className="terms-management__meta">
                  <span>버전 {selected.version}</span>
                  <time dateTime={selected.effectiveOn}>
                    시행 {selected.effectiveOn.replaceAll("-", ".")}
                  </time>
                  <time dateTime={selected.updatedOn}>
                    수정 {selected.updatedOn.replaceAll("-", ".")}
                  </time>
                  <span
                    className="terms-management__status"
                    data-status={selected.status}
                  >
                    {statusLabel[selected.status]}
                  </span>
                </div>
              </div>
              {canPublish && (
                <Button variant="primary" onClick={() => setConfirming(true)}>
                  게시 미리보기
                </Button>
              )}
            </div>
          </header>
          <div className="terms-management__detail-body">
            {selected.content && (
              <RichTextEditor
                key={selected.id}
                label="약관·정책 본문"
                initialContent={selected.content}
                readOnly
              />
            )}
            {selected.summary && <p>{selected.summary}</p>}
            {selected.sections.map((section) => (
              <section key={section.title}>
                <h3>{section.title}</h3>
                <p>{section.text}</p>
              </section>
            ))}
            {confirming && (
              <ConfirmDialog
                title={`${selected.version} 게시를 미리 볼까요?`}
                description="개발 미리보기의 상태만 변경됩니다."
                confirmLabel="게시 확인"
                onCancel={() => setConfirming(false)}
                onConfirm={publish}
              />
            )}
            <p role="status">{notice}</p>
          </div>
        </section>
      )}
      <p className="terms-management__preview-note">
        개발 미리보기 · 예시 문서의 게시 상태는 새로고침하면 초기화됩니다.
      </p>
    </>
  );
}
