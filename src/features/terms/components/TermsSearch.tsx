import "./TermsSearch.css";
import { useRef, type RefObject } from "react";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";

export type TermsSearchFilters = {
  keyword: string;
  documentType: string;
  status: string;
};

export const emptyTermsSearch: TermsSearchFilters = {
  keyword: "",
  documentType: "",
  status: "",
};

type Option = readonly [value: string, label: string];

export function TermsSearch({
  filters,
  documentTypes,
  statuses,
  searchInput,
  onChange,
  onSearch,
}: {
  filters: TermsSearchFilters;
  documentTypes: readonly Option[];
  statuses: readonly Option[];
  searchInput?: RefObject<HTMLInputElement | null>;
  onChange: (filters: TermsSearchFilters) => void;
  onSearch: (filters: TermsSearchFilters) => void;
}) {
  const localInput = useRef<HTMLInputElement>(null);
  const input = searchInput ?? localInput;

  return (
    <form
      role="search"
      aria-label="약관·정책 검색"
      className="terms-management__search"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch({ ...filters, keyword: filters.keyword.trim() });
      }}
    >
      <FormField label="문서명·버전">
        {(field) => (
          <input
            {...field}
            ref={input}
            type="search"
            name="keyword"
            placeholder="문서명 또는 버전 입력"
            value={filters.keyword}
            onChange={(event) =>
              onChange({ ...filters, keyword: event.target.value })
            }
          />
        )}
      </FormField>
      <FormField label="문서 종류">
        {(field) => (
          <select
            {...field}
            name="documentType"
            value={filters.documentType}
            onChange={(event) =>
              onChange({ ...filters, documentType: event.target.value })
            }
          >
            <option value="">전체</option>
            {documentTypes.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        )}
      </FormField>
      <FormField label="게시 상태">
        {(field) => (
          <select
            {...field}
            name="status"
            value={filters.status}
            onChange={(event) =>
              onChange({ ...filters, status: event.target.value })
            }
          >
            <option value="">전체</option>
            {statuses.map(([value, label]) => (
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
            onChange(emptyTermsSearch);
            onSearch(emptyTermsSearch);
            input.current?.focus();
          }}
        >
          초기화
        </Button>
        <Button type="submit" variant="primary">
          검색
        </Button>
      </div>
    </form>
  );
}
