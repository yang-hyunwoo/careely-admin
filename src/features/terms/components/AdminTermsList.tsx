"use client";

import "./AdminTermsList.css";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState, RequestError } from "@/components/ui/Feedback";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { apiErrorMessage } from "@/lib/api/errors";
import { listAdminTerms } from "../api/adminTermsApi";
import type { AdminTermListDto, TermDocumentType } from "../dto/adminTermsDto";
import { readTermsListQuery, termsListQuerySuffix } from "../termsListQuery";
import { TermsSearch } from "./TermsSearch";
import { TermStatusBadge, termStatusLabels } from "./TermStatusBadge";

const pageSize = 20;
const titles: Record<TermDocumentType, string> = {
  TERMS: "서비스 이용약관",
  PRIVACY_POLICY: "개인정보 처리방침",
  PRIVACY_COLLECTION_CONSENT: "개인정보 수집·이용 동의",
};
const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const documentOptions = Object.entries(titles);
const statusOptions = Object.entries(termStatusLabels).filter(
  ([status]) => status !== "DISCARDED",
);

function formatCreatedDate(value: string) {
  return dateFormat
    .format(new Date(value))
    .replace(/\s/g, "")
    .replace(/\.$/, "");
}

export function AdminTermsList() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = useMemo(() => readTermsListQuery(searchParams), [searchParams]);
  const suffix = termsListQuerySuffix(query);
  const [filters, setFilters] = useState(query.filters);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<AdminTermListDto>();
  const [resultSuffix, setResultSuffix] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const offset = result ? result.pageNumber * result.pageSize : 0;
  const firstRow = offset + 1;
  const scrollableTable = (result?.content.length ?? 0) >= pageSize;
  const emptyMessage =
    result?.content.length === 0 && !loading && !error
      ? Object.values(query.filters).some(Boolean)
        ? "검색 조건에 맞는 약관·정책이 없습니다."
        : "등록된 약관·정책이 없습니다."
      : "";

  useEffect(() => {
    setFilters(query.filters);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    async function load() {
      try {
        const data = await listAdminTerms(
          query.page - 1,
          pageSize,
          query.filters,
          controller.signal,
        );
        if (!controller.signal.aborted) {
          setResult(data);
          setResultSuffix(suffix);
        }
      } catch (error) {
        if (!controller.signal.aborted) setError(apiErrorMessage(error));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [query, revision, suffix]);

  function requestPage(page: number, filters = query.filters) {
    const next = termsListQuerySuffix({ page, filters });
    if (next === suffix) {
      setRevision((count) => count + 1);
    } else {
      router.push(`/${next}`, { scroll: false });
    }
  }

  return (
    <>
      <PageHeader
        id="terms-title"
        title="약관·정책 관리"
        actions={
          <Link
            className="ui-button ui-button--primary terms-management__register"
            href="/terms/new"
          >
            새 버전 등록
          </Link>
        }
      />
      <section className="admin-terms-list" aria-label="문서 목록">
        <TermsSearch
          filters={filters}
          documentTypes={documentOptions}
          statuses={statusOptions}
          onChange={setFilters}
          onSearch={(filters) => requestPage(1, filters)}
        />
        {error && (
          <RequestError
            variant={result ? "inline" : "panel"}
            title="약관 목록을 불러오지 못했습니다."
            message={
              error === "요청을 처리하지 못했습니다. 다시 시도해 주세요."
                ? undefined
                : error
            }
            onRetry={() => requestPage(query.page)}
          />
        )}
        {result && (
          <p className="admin-terms-list__count" role="status">
            {result.content.length > 0 &&
              `${firstRow.toLocaleString("ko-KR")}~${(offset + result.content.length).toLocaleString("ko-KR")} / `}
            총 {result.totalElements.toLocaleString("ko-KR")}건
          </p>
        )}
        {loading && (
          <p className="admin-terms-list__loading" role="status">
            문서 목록을 불러오는 중입니다.
          </p>
        )}
        <div
          className="admin-terms-list__table"
          data-sticky-header={scrollableTable || undefined}
          aria-busy={loading}
          hidden={!!error && !result}
        >
          <DataTable aria-label="약관·정책 목록">
            <colgroup>
              <col className="admin-terms-list__title-column" />
              <col className="admin-terms-list__short-column" />
              <col className="admin-terms-list__short-column" />
              <col className="admin-terms-list__date-column" />
              <col className="admin-terms-list__date-column" />
              <col className="admin-terms-list__short-column" />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">문서명</th>
                <th scope="col">버전</th>
                <th scope="col">상태</th>
                <th scope="col">시행일</th>
                <th scope="col">등록일</th>
                <th scope="col">관리</th>
              </tr>
            </thead>
            <tbody>
              {!result &&
                loading &&
                Array.from({ length: 5 }, (_, index) => (
                  <tr aria-hidden="true" key={index}>
                    {Array.from({ length: 6 }, (_, column) => (
                      <td key={column}>
                        <span className="admin-terms-list__placeholder" />
                      </td>
                    ))}
                  </tr>
                ))}
              {emptyMessage && (
                <tr>
                  <td colSpan={6}>
                    <EmptyState>{emptyMessage}</EmptyState>
                  </td>
                </tr>
              )}
              {result?.content.map((term) => (
                <tr key={term.id}>
                  <th scope="row">
                    <Link
                      className="admin-terms-list__title"
                      href={`/terms/${term.id}${resultSuffix}`}
                    >
                      {titles[term.documentType]}
                    </Link>
                  </th>
                  <td>{term.version}</td>
                  <td>
                    <TermStatusBadge status={term.status} />
                  </td>
                  <td>
                    <time dateTime={term.effectiveDate}>
                      {term.effectiveDate.replaceAll("-", ".")}
                    </time>
                  </td>
                  <td>
                    <time dateTime={term.createdAt}>
                      {formatCreatedDate(term.createdAt)}
                    </time>
                  </td>
                  <td>
                    <Link
                      className="ui-button admin-terms-list__detail"
                      href={`/terms/${term.id}${resultSuffix}`}
                      aria-label={`${titles[term.documentType]} ${term.version} 상세 보기`}
                    >
                      상세
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </div>
        <div
          className="admin-terms-list__mobile"
          aria-busy={loading}
          hidden={!!error && !result}
        >
          {emptyMessage && <EmptyState>{emptyMessage}</EmptyState>}
          {!emptyMessage && (
            <ul
              className="admin-terms-list__cards"
              aria-label="약관·정책 목록"
              role="list"
            >
              {!result &&
                loading &&
                Array.from({ length: 3 }, (_, index) => (
                  <li
                    className="admin-terms-list__card"
                    key={index}
                    aria-hidden="true"
                  >
                    <span className="admin-terms-list__placeholder" />
                    <span className="admin-terms-list__placeholder" />
                  </li>
                ))}
              {result?.content.map((term) => {
                const href = `/terms/${term.id}${resultSuffix}`;
                const title = titles[term.documentType];
                return (
                  <li className="admin-terms-list__card" key={term.id}>
                    <div className="admin-terms-list__card-heading">
                      <Link className="admin-terms-list__title" href={href}>
                        {title}
                      </Link>
                      <TermStatusBadge status={term.status} />
                    </div>
                    <div className="admin-terms-list__card-footer">
                      <dl className="admin-terms-list__card-fields">
                        <div>
                          <dt>버전</dt>
                          <dd>{term.version}</dd>
                        </div>
                        <div>
                          <dt>시행일</dt>
                          <dd>
                            <time dateTime={term.effectiveDate}>
                              {term.effectiveDate.replaceAll("-", ".")}
                            </time>
                          </dd>
                        </div>
                        <div>
                          <dt>등록일</dt>
                          <dd>
                            <time dateTime={term.createdAt}>
                              {formatCreatedDate(term.createdAt)}
                            </time>
                          </dd>
                        </div>
                      </dl>
                      <Link
                        className="ui-button admin-terms-list__detail"
                        href={href}
                        aria-label={`${title} ${term.version} 상세 보기`}
                      >
                        상세
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        {result && !loading && !error && (
          <Pagination
            page={result.pageNumber + 1}
            pageCount={result.totalPages}
            onPageChange={requestPage}
          />
        )}
      </section>
    </>
  );
}
