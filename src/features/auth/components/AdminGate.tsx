"use client";

import "./AdminGate.css";
import { useEffect, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Alert, LoadingStatus } from "@/components/ui/Feedback";
import type { LoginDto } from "../dto/sessionDto";
import { useAdminSessionStore } from "../store/useAdminSessionStore";
import { AdminLoginLayout } from "./AdminLoginLayout";

export function AdminGate({
  children,
  renderLogin,
  loadingContent,
}: {
  children: ReactNode;
  loadingContent?: ReactNode;
  renderLogin: (props: {
    onLogin: (login: LoginDto) => Promise<void>;
    message?: string;
    pending: boolean;
  }) => ReactNode;
}) {
  const state = useAdminSessionStore((store) => store.state);
  const initialize = useAdminSessionStore((store) => store.initialize);
  const signIn = useAdminSessionStore((store) => store.signIn);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  if (state.kind === "ready") return children;
  if (state.kind === "error")
    return (
      <AdminLoginLayout>
        <section>
          <h1>세션 확인 실패</h1>
          <Alert>{state.message}</Alert>
          <Button variant="primary" onClick={() => void initialize()}>
            다시 시도
          </Button>
        </section>
      </AdminLoginLayout>
    );
  if (state.kind === "loading" || state.kind === "idle")
    return (
      loadingContent ?? (
        <main className="admin-session-loading">
          <LoadingStatus label="세션 확인 중…" />
        </main>
      )
    );
  return renderLogin({
    onLogin: signIn,
    message: state.kind === "login" ? state.message : undefined,
    pending: state.kind === "signingIn",
  });
}
