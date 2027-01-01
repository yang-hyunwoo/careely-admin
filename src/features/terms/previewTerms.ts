export const previewDocumentTypes = {
  terms: "이용약관",
  privacy: "개인정보 처리방침",
  consent: "개인정보 수집·이용 동의",
} as const;

export const previewDocumentTitles = {
  ...previewDocumentTypes,
  terms: "서비스 이용약관",
} as const;

export type PreviewTermsDocument = {
  id: string;
  title: string;
  type: keyof typeof previewDocumentTypes;
  version: string;
  updatedOn: string;
  effectiveOn: string;
  content?: string;
  status: "draft" | "published";
  summary: string;
  sections: ReadonlyArray<{ title: string; text: string }>;
};

const baseDocuments: PreviewTermsDocument[] = [
  {
    id: "terms-example",
    title: previewDocumentTitles.terms,
    type: "terms",
    version: "v1.1",
    updatedOn: "2026-12-23",
    effectiveOn: "2027-01-01",
    status: "draft",
    summary: "서비스 이용 조건과 계정 운영 기준을 확인하는 예시입니다.",
    sections: [
      {
        title: "서비스 이용",
        text: "이력서를 바탕으로 면접 질문을 생성하고 답변을 연습하는 흐름을 설명하는 예시 항목입니다.",
      },
      {
        title: "계정 관리",
        text: "서비스 계정의 관리 방법을 표시하는 예시 항목입니다.",
      },
    ],
  },
  {
    id: "privacy-example",
    title: previewDocumentTitles.privacy,
    type: "privacy",
    version: "v1.0",
    updatedOn: "2026-12-18",
    effectiveOn: "2026-12-22",
    status: "published",
    summary: "개인정보 처리방침의 표시 형식을 확인하는 예시입니다.",
    sections: [
      {
        title: "처리하는 정보",
        text: "개인정보 처리 항목을 표시하는 예시입니다. 실제 수집 항목이나 처리 기준을 나타내지 않습니다.",
      },
    ],
  },
  {
    id: "consent-example",
    title: previewDocumentTitles.consent,
    type: "consent",
    version: "v1.0",
    updatedOn: "2026-12-20",
    effectiveOn: "2027-01-05",
    status: "draft",
    summary: "동의 문서의 목록과 상세를 확인하는 미리보기입니다.",
    sections: [
      {
        title: "수집·이용 안내",
        text: "동의 항목의 표시 형식을 확인하는 예시입니다. 실제 수집·이용 조건을 나타내지 않습니다.",
      },
    ],
  },
];

export const previewTerms: PreviewTermsDocument[] = [
  ...baseDocuments,
  ...Array.from({ length: 17 }, (_, index): PreviewTermsDocument => {
    const base = baseDocuments[index % baseDocuments.length];
    return {
      ...base,
      id: `preview-document-${index + 1}`,
      version: `v0.${17 - index}`,
      updatedOn: `2026-11-${String(25 - index).padStart(2, "0")}`,
      effectiveOn: `2026-12-${String(25 - index).padStart(2, "0")}`,
      status: index % 4 === 0 ? "draft" : "published",
    };
  }),
];

export function nextPreviewVersion(
  type: PreviewTermsDocument["type"],
  documents: readonly PreviewTermsDocument[],
) {
  let major = 1;
  let minor = -1;

  for (const document of documents) {
    if (document.type !== type) continue;
    const match = /^v(\d+)\.(\d+)$/.exec(document.version);
    if (!match) continue;

    const candidateMajor = Number(match[1]);
    const candidateMinor = Number(match[2]);
    if (
      candidateMajor > major ||
      (candidateMajor === major && candidateMinor > minor)
    ) {
      major = candidateMajor;
      minor = candidateMinor;
    }
  }

  return `v${major}.${minor + 1}`;
}
