import { AdminHome } from "@/features/terms/components/AdminHome";
import { AdminPageSkeleton } from "@/components/ui/AdminPageSkeleton";
import { TermsRegistration } from "@/features/terms/components/TermsRegistration";

export default async function NewTermsPage({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string | string[] }>;
}) {
  const demo =
    process.env.NODE_ENV === "development" &&
    (await searchParams).preview === "1";

  return (
    <AdminHome loadingContent={<AdminPageSkeleton variant="editor" />}>
      <TermsRegistration demo={demo} />
    </AdminHome>
  );
}
