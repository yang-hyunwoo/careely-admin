# careely-admin

Careely 관리자 웹입니다. Next.js App Router, TypeScript로 구성했습니다.

## 실행

```bash
npm install
npm run dev
```

Gateway 주소는 `.env.example`을 참고해 `API_BASE_URL`로 설정합니다. 브라우저는 같은 출처의 `/api` 경로를 사용합니다. 로컬은 localhost, 운영은 HTTPS에서 실행합니다.

화면 작업 시 클라이언트 컴포넌트에서 `AdminGate`에 로그인 폼을 연결하고, 인증된 영역에 `AdminShell`과 메뉴를 배치합니다. 게이트는 웹 세션을 복구하거나 로그인한 뒤 `/api/auth/v1/me` 응답에서 `ADMIN`을 확인합니다. 보호 데이터는 게이트 통과 후 요청하고, Gateway 뒤의 서비스는 매 요청마다 토큰과 권한을 검증해야 합니다.

인증 상태는 `useAdminSessionStore`에서 구독합니다. Zustand 스토어는 Access Token을 메모리에 두며, 새로고침 시 HttpOnly Refresh 쿠키로 세션을 복구합니다.

약관 관리 연동에는 목록·상세·게시 경로와 DTO, 게시 가능 상태 및 관리자 권한 계약이 필요합니다. 로그아웃에는 Refresh 토큰 폐기와 쿠키 만료를 처리하는 서버 경로가 필요합니다.

## 글꼴

관리자 웹은 Pretendard 1.3.9 웹폰트를 로컬에서 제공합니다. 출처는 [Pretendard](https://github.com/orioncactus/pretendard)이며, SIL Open Font License 1.1 원문은 [public/fonts/Pretendard-LICENSE.txt](public/fonts/Pretendard-LICENSE.txt)에 있습니다.

## 검증

```bash
npm run lint
npm run typecheck
npm run build
```

변경한 파일만 `npm run format -- <파일 경로>`로 정리합니다.

설계 원본은 [`careely-server/docs`](../careely-server/docs)에 있습니다.
