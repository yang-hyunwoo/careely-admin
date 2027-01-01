import { notFound } from "next/navigation";
import { AdminHome } from "@/features/terms/components/AdminHome";
import { TermsRegistration } from "@/features/terms/components/TermsRegistration";

export default function NewTermsPage() {
  if (process.env.NODE_ENV !== "development") notFound();

  return (
    <AdminHome>
      <TermsRegistration />
    </AdminHome>
  );
}
