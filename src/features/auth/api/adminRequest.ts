"use client";

import { ApiError, request } from "@/lib/api/client";
import { useAdminSessionStore } from "../store/useAdminSessionStore";

export async function adminRequest<T>(
  path: `/api/${string}`,
  options: RequestInit = {},
): Promise<T> {
  const { state, renew, expire } = useAdminSessionStore.getState();
  if (state.kind !== "ready") throw new ApiError(401);

  function send(accessToken: string) {
    const headers = new Headers(options.headers);
    headers.set("Authorization", `Bearer ${accessToken}`);
    return request<T>(path, { ...options, headers });
  }

  try {
    return await send(state.session.accessToken);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    const renewed = await renew(state.session);
    const method = options.method?.toUpperCase() ?? "GET";
    if (method !== "GET") throw new ApiError(401, "SESSION_RENEWED");

    try {
      return await send(renewed.accessToken);
    } catch (retryError) {
      if (retryError instanceof ApiError && retryError.status === 401) {
        expire(renewed);
      }
      throw retryError;
    }
  }
}
