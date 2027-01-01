import { notFound } from "next/navigation";
import { AdminPageSkeleton } from "@/components/ui/AdminPageSkeleton";
import { AdminHome } from "@/features/terms/components/AdminHome";
import { AdminTermDetail } from "@/features/terms/components/AdminTermDetail";
import {
  readTermsListQuery,
  termsListQuerySuffix,
} from "@/features/terms/termsListQuery";

export default async function TermDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) notFound();
  const query = await searchParams;
  const listQuery = readTermsListQuery({
    get(key) {
      const value = query[key];
      return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
    },
  });

  return (
    <AdminHome loadingContent={<AdminPageSkeleton variant="editor" />}>
      <AdminTermDetail
        key={id}
        id={id}
        listHref={`/${termsListQuerySuffix(listQuery)}`}
      />
    </AdminHome>
  );
}
