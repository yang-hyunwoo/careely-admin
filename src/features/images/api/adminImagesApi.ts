import { adminRequest } from "@/features/auth/api/adminRequest";
import { ApiError } from "@/lib/api/client";
import type {
  AdminImageUploadDto,
  PrivateImageUrlDto,
} from "../dto/adminImagesDto";

const imagePath = "/api/support/v1/admin/images";
const batchSize = 5;

export async function* uploadPrivateEditorImages(files: readonly File[]) {
  for (let offset = 0; offset < files.length; offset += batchSize) {
    const batch = files.slice(offset, offset + batchSize);
    const body = new FormData();
    for (const file of batch) body.append("files", file);

    const uploaded = await adminRequest<AdminImageUploadDto[]>(
      `${imagePath}?visibility=PRIVATE`,
      { method: "POST", body },
    );
    if (
      !Array.isArray(uploaded) ||
      uploaded.length !== batch.length ||
      uploaded.some(
        ({ id, visibility }) =>
          !Number.isSafeInteger(id) || id <= 0 || visibility !== "PRIVATE",
      )
    ) {
      throw new ApiError(502);
    }
    yield uploaded.map(({ id }, index) => ({
      imageId: id,
      alt: batch[index].name,
    }));
  }
}

export async function getPrivateEditorImageUrl(
  imageId: number,
  signal: AbortSignal,
) {
  const result = await adminRequest<PrivateImageUrlDto>(
    `${imagePath}/${imageId}/url`,
    {
      signal,
    },
  );
  if (!URL.canParse(result?.url) || new URL(result.url).protocol !== "https:") {
    throw new ApiError(502);
  }
  return result;
}
