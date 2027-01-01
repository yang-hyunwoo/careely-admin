"use client";

import { AdminShell } from "@/components/AdminShell";
import { AdminPageSkeleton } from "@/components/ui/AdminPageSkeleton";
import { AdminGate } from "@/features/auth/components/AdminGate";
import { AdminLoginForm } from "@/features/auth/components/AdminLoginForm";
import { useAdminSessionStore } from "@/features/auth/store/useAdminSessionStore";
import { TermsManagement } from "./TermsManagement";
import {
  TermsNavigationGuard,
  useTermsNavigationGuard,
} from "./TermsNavigationGuard";
import type { PreviewTermsDocument } from "../previewTerms";
import type { ReactNode } from "react";

const navigation = [{ href: "/", label: "약관·정책 관리" }];

type Props = {
  preview?: PreviewTermsDocument[];
  children?: ReactNode;
  loadingContent?: ReactNode;
};

function AdminWorkspace({ preview, children }: Props) {
  const email = useAdminSessionStore((store) =>
    store.state.kind === "ready" ? store.state.session.account.email : null,
  );
  const signOut = useAdminSessionStore((store) => store.signOut);
  const navigationGuard = useTermsNavigationGuard();

  if (!email) return null;

  return (
    <AdminShell
      email={email}
      navigation={navigation}
      activePath="/"
      onSignOut={() =>
        navigationGuard ? navigationGuard.confirmAction(signOut) : signOut()
      }
      onNavigate={navigationGuard?.confirmNavigation}
    >
      {children ?? (
        <TermsManagement key={email} preview={preview} email={email} />
      )}
    </AdminShell>
  );
}

export function AdminHome({ preview, children, loadingContent }: Props) {
  return (
    <AdminGate
      renderLogin={(props) => <AdminLoginForm {...props} />}
      loadingContent={
        <AdminShell navigation={navigation} activePath="/">
          <div role="status" aria-label="세션 확인 중">
            {loadingContent ?? <AdminPageSkeleton />}
          </div>
        </AdminShell>
      }
    >
      <TermsNavigationGuard>
        <AdminWorkspace preview={preview}>{children}</AdminWorkspace>
      </TermsNavigationGuard>
    </AdminGate>
  );
}
