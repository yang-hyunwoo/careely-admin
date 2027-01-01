import "./TermStatusBadge.css";
import type { TermStatus } from "../dto/adminTermsDto";

export const termStatusLabels: Record<TermStatus, string> = {
  DRAFT: "게시 전",
  PUBLISHED: "게시됨",
  EXPIRED: "만료",
  DISCARDED: "폐기됨",
};

export function TermStatusBadge({ status }: { status: TermStatus }) {
  return (
    <span className="term-status-badge" data-status={status}>
      {termStatusLabels[status]}
    </span>
  );
}
