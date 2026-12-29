export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code?: string,
  ) {
    super("API 요청에 실패했습니다.");
  }
}

export async function request<T>(
  path: `/api/${string}`,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(path, {
    ...options,
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
  }).catch(() => {
    throw new ApiError(0);
  });

  const body = await response.json().catch(() => null);
  if (!response.ok || body?.resultCode !== "SUCCESS") {
    throw new ApiError(response.status, body?.errorCode);
  }
  return body.data as T;
}
