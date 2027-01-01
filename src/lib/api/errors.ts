import { ApiError } from "./client";

export function apiErrorMessage(error: unknown) {
  if (!(error instanceof ApiError))
    return "요청을 처리하지 못했습니다. 다시 시도해 주세요.";
  if (error.code === "REFRESH_LOCK_UNAVAILABLE")
    return "세션을 확인하려면 HTTPS 또는 localhost에서 지원 브라우저를 사용해 주세요.";
  if (error.status === 0)
    return "서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.";
  if (error.code === "SESSION_RENEWED")
    return "세션을 갱신했습니다. 요청을 다시 실행해 주세요.";
  if (error.code === "SESSION_CHANGED")
    return "로그인 세션이 변경되었습니다. 요청을 다시 실행해 주세요.";
  if (error.code === "TERM_VERSION_BEHIND_CURRENT")
    return "현재 게시 중인 버전보다 낮은 버전은 게시할 수 없습니다.";
  if (error.status === 401)
    return "로그인 정보가 올바르지 않거나 세션이 만료되었습니다.";
  if (error.status === 403)
    return "접근 권한이 없거나 요청을 확인할 수 없습니다.";
  if (error.status === 429)
    return "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.";
  return "요청을 처리하지 못했습니다. 다시 시도해 주세요.";
}
