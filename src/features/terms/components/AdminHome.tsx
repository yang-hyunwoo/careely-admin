"use client";

import { AdminShell } from "@/components/AdminShell";
import { AdminGate } from "@/features/auth/components/AdminGate";
import { AdminLoginForm } from "@/features/auth/components/AdminLoginForm";
import { useAdminSessionStore } from "@/features/auth/store/useAdminSessionStore";
import { TermsManagement } from "./TermsManagement";
import type { PreviewTermsDocument } from "../previewTerms";
import type { ReactNode } from "react";

const navigation = [{ href: "/", label: "약관·정책 관리" }];

type Props = { preview?: PreviewTermsDocument[]; children?: ReactNode };

function AdminWorkspace({ preview, children }: Props) {
  const email = useAdminSessionStore((store) =>
    store.state.kind === "ready" ? store.state.session.account.email : null,
  );
  const signOut = useAdminSessionStore((store) => store.signOut);

  if (!email) return null;

  return (
    <AdminShell
      email={email}
      navigation={navigation}
      activePath="/"
      onSignOut={signOut}
    >
      {children ?? (
        <TermsManagement key={email} preview={preview} email={email} />
      )}
    </AdminShell>
  );
}

export function AdminHome({ preview, children }: Props) {
  return (
    <AdminGate renderLogin={(props) => <AdminLoginForm {...props} />}>
      <AdminWorkspace preview={preview}>{children}</AdminWorkspace>
    </AdminGate>
  );
}
