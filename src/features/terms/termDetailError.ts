import { ApiError } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api/errors";

export function termDetailError(error: unknown) {
  const title = "약관 상세를 불러오지 못했습니다.";

  if (error instanceof ApiError) {
    if (error.status === 404) {
      return { title: "존재하지 않는 약관·정책입니다.", retryable: false };
    }
    if (error.status === 403) {
      return { title: "해당 문서에 접근할 권한이 없습니다.", retryable: false };
    }
    if (error.status === 0 && !error.code) {
      return {
        title,
        message: "네트워크 연결 상태를 확인해 주세요.",
        retryable: true,
      };
    }
    if (error.status >= 500) {
      return {
        title,
        message: "서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
        retryable: true,
      };
    }
  }

  return { title, message: apiErrorMessage(error), retryable: true };
}
