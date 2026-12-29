"use client";

import { create } from "zustand";
import { ApiError } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api/errors";
import { loginAdmin, restoreAdmin } from "../api/sessionApi";
import type { LoginDto } from "../dto/sessionDto";

type Session = Awaited<ReturnType<typeof loginAdmin>>;
type SessionState =
  | { kind: "idle" | "loading" | "signingIn" }
  | { kind: "login"; message?: string }
  | { kind: "error"; message: string }
  | { kind: "ready"; session: Session };

type AdminSessionStore = {
  state: SessionState;
  initialize: () => Promise<void>;
  signIn: (login: LoginDto) => Promise<void>;
  renew: (session: Session) => Promise<Session>;
  expire: (session: Session) => void;
};

function requiresLogin(error: unknown) {
  return (
    error instanceof ApiError &&
    (error.status === 401 || error.code === "ADMIN_REQUIRED")
  );
}

export const useAdminSessionStore = create<AdminSessionStore>((set, get) => ({
  state: { kind: "idle" },
  async initialize() {
    const { kind } = get().state;
    if (kind !== "idle" && kind !== "error") return;
    set({ state: { kind: "loading" } });
    try {
      set({ state: { kind: "ready", session: await restoreAdmin() } });
    } catch (error) {
      set({
        state: requiresLogin(error)
          ? { kind: "login" }
          : { kind: "error", message: apiErrorMessage(error) },
      });
    }
  },
  async renew(session) {
    const current = get().state;
    if (current.kind !== "ready") throw new ApiError(401);
    if (current.session !== session) return current.session;

    try {
      const renewed = await restoreAdmin();
      const latest = get().state;
      if (latest.kind !== "ready") throw new ApiError(401);
      if (latest.session !== session) return latest.session;
      set({ state: { kind: "ready", session: renewed } });
      return renewed;
    } catch (error) {
      if (requiresLogin(error)) get().expire(session);
      throw error;
    }
  },
  expire(session) {
    const current = get().state;
    if (current.kind === "ready" && current.session === session) {
      set({ state: { kind: "login" } });
    }
  },
  async signIn(login) {
    if (get().state.kind !== "login") return;
    set({ state: { kind: "signingIn" } });
    try {
      set({ state: { kind: "ready", session: await loginAdmin(login) } });
    } catch (error) {
      const message =
        error instanceof ApiError && error.code === "ADMIN_REQUIRED"
          ? "관리자 계정으로 로그인해 주세요."
          : apiErrorMessage(error);
      set({ state: { kind: "login", message } });
    }
  },
}));
