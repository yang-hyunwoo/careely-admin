import { adminRequest } from "@/features/auth/api/adminRequest";
import { ApiError } from "@/lib/api/client";
import { isEarlierTermVersion } from "../publicationRule";
import type {
  AdminTermDetailDto,
  AdminTermListDto,
  RegisterAdminTermDto,
  RegisteredAdminTermDto,
  UpdateAdminTermDraftDto,
} from "../dto/adminTermsDto";

const adminTermsPath = "/api/support/v1/admin/terms";

export async function listAdminTerms(
  page: number,
  size: number,
  filters: { keyword: string; documentType: string; status: string },
  signal?: AbortSignal,
) {
  const query = new URLSearchParams({ page: String(page), size: String(size) });
  for (const [key, value] of Object.entries(filters)) {
    if (value) query.set(key, value);
  }
  const result = await adminRequest<AdminTermListDto>(
    `${adminTermsPath}?${query}`,
    {
      signal,
    },
  );
  if (!Array.isArray(result?.content)) throw new ApiError(502);
  return result;
}

export function registerAdminTerm(payload: RegisterAdminTermDto) {
  return adminRequest<RegisteredAdminTermDto>(adminTermsPath, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function getAdminTerm(id: string, signal?: AbortSignal) {
  return adminRequest<AdminTermDetailDto>(`${adminTermsPath}/${id}`, {
    signal,
  });
}

export function updateAdminTermDraft(
  id: number,
  payload: UpdateAdminTermDraftDto,
) {
  return adminRequest<AdminTermDetailDto>(`${adminTermsPath}/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function discardAdminTermDraft(id: number) {
  return adminRequest<RegisteredAdminTermDto>(
    `${adminTermsPath}/${id}/discard`,
    {
      method: "POST",
    },
  );
}

export function publishAdminTermDraft(id: number) {
  return adminRequest<RegisteredAdminTermDto>(
    `${adminTermsPath}/${id}/publish`,
    {
      method: "POST",
    },
  );
}

export async function findNewerPublishedTerm(
  draft: AdminTermDetailDto,
  signal?: AbortSignal,
) {
  const { content } = await listAdminTerms(
    0,
    20,
    { keyword: "", documentType: draft.documentType, status: "PUBLISHED" },
    signal,
  );
  return content.find(
    (term) =>
      term.documentType === draft.documentType &&
      term.status === "PUBLISHED" &&
      isEarlierTermVersion(draft.version, term.version),
  );
}
