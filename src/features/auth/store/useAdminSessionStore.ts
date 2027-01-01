"use client";

import { create } from "zustand";
import { ApiError } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api/errors";
import { loginAdmin, restoreAdmin } from "../api/sessionApi";
import type { LoginDto } from "../dto/sessionDto";

type Session = Awaited<ReturnType<typeof loginAdmin>> & { loginId: symbol };
type SessionState =
  | { kind: "idle" | "loading" | "signingIn" }
  | { kind: "login"; message?: string }
  | { kind: "error"; message: string }
  | { kind: "ready"; session: Session };

type AdminSessionStore = {
  state: SessionState;
  initialize: () => Promise<void>;
  signIn: (login: LoginDto) => Promise<void>;
  signOut: () => void;
  renew: (session: Session) => Promise<Session>;
  expire: (session: Session) => void;
  sessionFor: (loginId: symbol) => Session;
};

const pendingRenewals = new WeakMap<Session, Promise<Session>>();
const signedOutKey = "careely.admin.signed-out";

function wasSignedOut() {
  try {
    return sessionStorage.getItem(signedOutKey) !== null;
  } catch {
    return false;
  }
}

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
    if (wasSignedOut()) {
      set({ state: { kind: "login" } });
      return;
    }
    set({ state: { kind: "loading" } });
    try {
      const session = await restoreAdmin();
      set({
        state: { kind: "ready", session: { ...session, loginId: Symbol() } },
      });
    } catch (error) {
      set({
        state: requiresLogin(error)
          ? { kind: "login" }
          : { kind: "error", message: apiErrorMessage(error) },
      });
    }
  },
  async renew(session) {
    const current = get().sessionFor(session.loginId);
    if (current !== session) return current;

    const pending = pendingRenewals.get(session);
    if (pending) return pending;

    const renewal = restoreAdmin(() => {
      get().sessionFor(session.loginId);
    })
      .then((tokens) => {
        get().sessionFor(session.loginId);
        if (tokens.account.accountId !== session.account.accountId) {
          throw new ApiError(401, "SESSION_CHANGED");
        }
        const renewed = { ...tokens, loginId: session.loginId };
        set({ state: { kind: "ready", session: renewed } });
        return renewed;
      })
      .catch((error: unknown) => {
        if (requiresLogin(error)) get().expire(session);
        throw error;
      })
      .finally(() => pendingRenewals.delete(session));
    pendingRenewals.set(session, renewal);
    return renewal;
  },
  sessionFor(loginId) {
    const current = get().state;
    if (current.kind !== "ready" || current.session.loginId !== loginId) {
      throw new ApiError(401, "SESSION_CHANGED");
    }
    return current.session;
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
      const session = await loginAdmin(login);
      if (wasSignedOut()) sessionStorage.removeItem(signedOutKey);
      set({
        state: { kind: "ready", session: { ...session, loginId: Symbol() } },
      });
    } catch (error) {
      const message =
        error instanceof ApiError && error.code === "ADMIN_REQUIRED"
          ? "관리자 계정으로 로그인해 주세요."
          : apiErrorMessage(error);
      set({ state: { kind: "login", message } });
    }
  },
  signOut() {
    if (get().state.kind !== "ready") return;
    try {
      sessionStorage.setItem(signedOutKey, "1");
      set({ state: { kind: "login" } });
    } catch {
      set({
        state: {
          kind: "login",
          message:
            "브라우저 저장소를 쓸 수 없어 새로고침하면 세션이 복원될 수 있습니다.",
        },
      });
    }
  },
}));
