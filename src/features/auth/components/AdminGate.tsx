"use client";

import { useEffect, type ReactNode } from "react";
import type { LoginDto } from "../dto/sessionDto";
import { useAdminSessionStore } from "../store/useAdminSessionStore";
export function AdminGate({
  children,
  renderLogin,
}: {
  children: ReactNode;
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
      <main className="login">
        <section className="panel">
          <h1>세션 확인 실패</h1>
          <p role="alert">{state.message}</p>
          <button onClick={() => void initialize()}>다시 시도</button>
        </section>
      </main>
    );
  if (state.kind === "loading" || state.kind === "idle")
    return (
      <main className="login" aria-busy="true" aria-label="세션 확인 중">
        <section className="panel skeleton" aria-hidden="true">
          <div />
          <div />
          <div />
          <div />
        </section>
      </main>
    );
  return renderLogin({
    onLogin: signIn,
    message: state.kind === "login" ? state.message : undefined,
    pending: state.kind === "signingIn",
  });
}
