import { ApiError, request } from "@/lib/api/client";
import type {
  AccountDto,
  CsrfDto,
  LoginDto,
  WebTokenDto,
} from "../dto/sessionDto";

async function openSession(
  path: "/api/auth/v1/web/login" | "/api/auth/v1/web/refresh",
  login?: LoginDto,
) {
  const csrf = await request<CsrfDto>("/api/auth/v1/csrf");
  if (csrf?.headerName !== "X-XSRF-TOKEN" || !csrf.token) {
    throw new ApiError(502);
  }
  const headers = new Headers({ [csrf.headerName]: csrf.token });
  if (login) headers.set("Content-Type", "application/json");
  const { accessToken } = await request<WebTokenDto>(path, {
    method: "POST",
    headers,
    body: login ? JSON.stringify(login) : undefined,
  });
  const account = await request<AccountDto>("/api/auth/v1/me", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!Number.isSafeInteger(account?.accountId) || account.accountId <= 0) {
    throw new ApiError(502);
  }
  if (account.role !== "ADMIN") throw new ApiError(403, "ADMIN_REQUIRED");
  return { account, accessToken };
}

export const loginAdmin = (login: LoginDto) =>
  withSessionLock(() => openSession("/api/auth/v1/web/login", login));

async function withSessionLock<T>(action: () => Promise<T>) {
  if (!navigator.locks?.request) {
    throw new ApiError(0, "REFRESH_LOCK_UNAVAILABLE");
  }
  return await navigator.locks.request("careely.web.refresh", action);
}

export function restoreAdmin(checkSession?: () => void) {
  return withSessionLock(() => {
    checkSession?.();
    return openSession("/api/auth/v1/web/refresh");
  });
}
