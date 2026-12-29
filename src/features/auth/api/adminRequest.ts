"use client";

import { ApiError, request } from "@/lib/api/client";
import { useAdminSessionStore } from "../store/useAdminSessionStore";

export async function adminRequest<T>(
  path: `/api/${string}`,
  options: RequestInit = {},
): Promise<T> {
  const { state, renew, expire, sessionFor } = useAdminSessionStore.getState();
  if (state.kind !== "ready") throw new ApiError(401);

  const initialSession = state.session;
  const { loginId } = initialSession;

  async function send(session: typeof initialSession) {
    const headers = new Headers(options.headers);
    headers.set("Authorization", `Bearer ${session.accessToken}`);
    const result = await request<T>(path, { ...options, headers });
    sessionFor(loginId);
    return result;
  }

  try {
    return await send(initialSession);
  } catch (error) {
    sessionFor(loginId);
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    await renew(initialSession);
    const renewed = sessionFor(loginId);
    const method = options.method?.toUpperCase() ?? "GET";
    if (method !== "GET") throw new ApiError(401, "SESSION_RENEWED");

    try {
      return await send(renewed);
    } catch (retryError) {
      sessionFor(loginId);
      if (retryError instanceof ApiError && retryError.status === 401) {
        expire(renewed);
      }
      throw retryError;
    }
  }
}
