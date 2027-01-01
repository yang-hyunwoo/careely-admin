export type TermDocumentType =
  "TERMS" | "PRIVACY_POLICY" | "PRIVACY_COLLECTION_CONSENT";

export type TermStatus = "DRAFT" | "PUBLISHED" | "EXPIRED" | "DISCARDED";

export type AdminTermListItemDto = {
  id: number;
  documentType: TermDocumentType;
  version: string;
  effectiveDate: string;
  status: TermStatus;
  createdAt: string;
};

export type AdminTermListDto = {
  content: AdminTermListItemDto[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
};

export type RegisterAdminTermDto = {
  documentType: TermDocumentType;
  bodyHtml: string;
  effectiveDate: string;
  publish: boolean;
};

export type RegisteredAdminTermDto = Omit<AdminTermListItemDto, "createdAt">;

export type AdminTermDetailDto = AdminTermListItemDto & { bodyHtml: string };

export type UpdateAdminTermDraftDto = Pick<
  RegisterAdminTermDto,
  "bodyHtml" | "effectiveDate"
>;
