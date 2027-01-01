import { AdminHome } from "@/features/terms/components/AdminHome";
import { previewTerms } from "@/features/terms/previewTerms";

export default function HomePage() {
  return (
    <AdminHome
      preview={
        process.env.NODE_ENV === "development" ? previewTerms : undefined
      }
    />
  );
}
