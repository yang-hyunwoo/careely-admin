export type AdminImageUploadDto = {
  id: number;
  groupId: number;
  visibility: "PRIVATE" | "PUBLIC";
  contentType: string;
  byteSize: number;
  url: string;
};

export type PrivateImageUrlDto = { url: string; expiresAt: string };
