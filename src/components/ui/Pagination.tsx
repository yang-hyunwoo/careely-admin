import { Button } from "./Button";

export function Pagination({
  page,
  pageCount,
  onPageChange,
}: {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
}) {
  if (pageCount <= 1) return null;
  const visiblePages = [...new Set([1, page - 1, page, page + 1, pageCount])]
    .filter((number) => number >= 1 && number <= pageCount)
    .sort((a, b) => a - b);

  return (
    <nav className="ui-pagination" aria-label="페이지 이동">
      <Button
        aria-label="이전 페이지"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <span aria-hidden="true">‹</span>
      </Button>
      {visiblePages.map((number, index) => (
        <span key={number} className="ui-pagination__item">
          {index > 0 && number - visiblePages[index - 1] > 1 && (
            <span className="ui-pagination__gap" aria-hidden="true">
              …
            </span>
          )}
          <Button
            aria-label={`${number}페이지`}
            aria-current={number === page ? "page" : undefined}
            onClick={() => {
              if (number !== page) onPageChange(number);
            }}
          >
            {number}
          </Button>
        </span>
      ))}
      <Button
        aria-label="다음 페이지"
        disabled={page >= pageCount}
        onClick={() => onPageChange(page + 1)}
      >
        <span aria-hidden="true">›</span>
      </Button>
      <span className="ui-pagination__status" role="status">
        {pageCount}페이지 중 {page}페이지
      </span>
    </nav>
  );
}
