import { AdminHome } from "@/features/terms/components/AdminHome";
import { previewTerms } from "@/features/terms/previewTerms";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string | string[] }>;
}) {
  const query = await searchParams;
  const showPreview =
    process.env.NODE_ENV === "development" &&
    (process.env.ADMIN_TERMS_PREVIEW === "true" || query.preview === "1");

  return <AdminHome preview={showPreview ? previewTerms : undefined} />;
}
