import type { TermsSearchFilters } from "./components/TermsSearch";

type TermsListQuery = { filters: TermsSearchFilters; page: number };

export function readTermsListQuery(
  params: Pick<URLSearchParams, "get">,
): TermsListQuery {
  const page = Number(params.get("page"));

  return {
    filters: {
      keyword: params.get("keyword")?.trim() ?? "",
      documentType: params.get("type") ?? "",
      status: params.get("status") ?? "",
    },
    page:
      Number.isSafeInteger(page) && page >= 1 && page <= 2_147_483_647
        ? page
        : 1,
  };
}

export function termsListQuerySuffix({ filters, page }: TermsListQuery) {
  const params = new URLSearchParams();
  if (filters.keyword) params.set("keyword", filters.keyword);
  if (filters.documentType) params.set("type", filters.documentType);
  if (filters.status) params.set("status", filters.status);
  if (page > 1) params.set("page", String(page));
  return params.size ? `?${params}` : "";
}
