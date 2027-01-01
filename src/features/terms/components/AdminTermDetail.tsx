"use client";

import "./TermsRegistration.css";
import Link from "next/link";
import { useEffect, useState } from "react";
import { RequestError } from "@/components/ui/Feedback";
import { PageHeader } from "@/components/ui/PageHeader";
import { findNewerPublishedTerm, getAdminTerm } from "../api/adminTermsApi";
import type { AdminTermDetailDto } from "../dto/adminTermsDto";
import { termDetailError } from "../termDetailError";
import { TermsRegistration } from "./TermsRegistration";

export function AdminTermDetail({
  id,
  listHref,
}: {
  id: string;
  listHref: string;
}) {
  const [term, setTerm] = useState<AdminTermDetailDto>();
  const [error, setError] = useState<ReturnType<typeof termDetailError>>();
  const [attempt, setAttempt] = useState(0);
  const [saved, setSaved] = useState(0);
  const [publishRestriction, setPublishRestriction] = useState<string | null>(
    "현재 게시 버전을 확인하고 있습니다.",
  );
  const [publicationAttempt, setPublicationAttempt] = useState(0);
  const [publicationError, setPublicationError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void getAdminTerm(id, controller.signal).then(
      (result) => {
        if (!controller.signal.aborted) setTerm(result);
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setError(termDetailError(error));
      },
    );
    return () => controller.abort();
  }, [id, attempt]);

  useEffect(() => {
    if (term?.status !== "DRAFT") return;
    const controller = new AbortController();
    void findNewerPublishedTerm(term, controller.signal).then(
      (published) => {
        if (!controller.signal.aborted) {
          setPublishRestriction(
            published
              ? `${published.version} 버전이 게시 중이어서 이 초안은 게시할 수 없습니다.`
              : null,
          );
        }
      },
      () => {
        if (!controller.signal.aborted) {
          setPublicationError(true);
          setPublishRestriction("현재 게시 버전을 확인하지 못했습니다.");
        }
      },
    );
    return () => controller.abort();
  }, [term, publicationAttempt]);

  return term ? (
    <TermsRegistration
      key={saved}
      demo={false}
      detail={term}
      listHref={listHref}
      saved={saved > 0}
      publishRestriction={publishRestriction}
      onRetryPublication={
        publicationError
          ? () => {
              setPublicationError(false);
              setPublishRestriction("현재 게시 버전을 확인하고 있습니다.");
              setPublicationAttempt((count) => count + 1);
            }
          : undefined
      }
      onUpdated={(result) => {
        setPublicationError(false);
        setPublishRestriction("현재 게시 버전을 확인하고 있습니다.");
        setTerm(result);
        setSaved((count) => count + 1);
      }}
    />
  ) : (
    <section className="terms-registration terms-registration--detail">
      <Link href={listHref} className="terms-registration__back">
        ← 목록으로
      </Link>
      <PageHeader title="약관·정책 상세" />
      {error ? (
        <RequestError
          variant="panel"
          title={error.title}
          message={error.message}
          onRetry={
            error.retryable
              ? () => {
                  setError(undefined);
                  setAttempt((count) => count + 1);
                }
              : undefined
          }
        />
      ) : (
        <div
          className="terms-registration__workspace"
          aria-busy="true"
          aria-label="약관 상세를 불러오는 중입니다."
        >
          <div className="terms-registration__document">
            <div className="terms-registration__detail-placeholder" />
          </div>
          <div className="terms-registration__settings">
            <div className="terms-registration__detail-placeholder" />
          </div>
        </div>
      )}
    </section>
  );
}
