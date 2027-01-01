# 입력과 검증

## 레퍼런스에서 확인한 규칙

- 공통 폼은 React Hook Form의 Provider·Controller로 필드 상태를 관리한다. 예제 로그인 폼은 Zod resolver를 사용한다. 필드 단위로 라벨, 컨트롤, 설명, 오류 메시지를 조합한다.
- 필드 래퍼는 `grid gap-2`다. 생성된 ID로 라벨과 입력을 연결하고 `aria-describedby`에 설명 및 오류 ID를 지정한다. 오류 발생 시 `aria-invalid`와 위험 색상을 적용하고 입력 아래에 메시지를 표시한다.
- 기본 입력은 전체 폭, `h-9`, 중간 반경, 입력 경계 토큰을 사용한다. 플랫한 표면에 포커스 링을 더하며, 비활성은 흐린 스타일을 적용한다. 767px 이하에서는 input·select·textarea 글씨를 16px로 지정해 모바일 포커스 확대를 줄인다.

## Careely 적용 제안

- 필드 위치와 오류 행동이 명확하도록 라벨을 항상 표시하고, 필드 오류는 해당 입력 아래에 둔다. 전송 중에는 같은 제출을 막되 값은 유지한다. 확인이 필요한 동작은 [피드백](feedback.md)의 확인 패턴을 따르며 폼 라이브러리 채택은 별도로 판단한다.

**근거** · `src/components/ui/{form,input}.tsx`, `src/styles/index.css`, `src/features/auth/sign-in/components/user-auth-form.tsx`의 입력 및 검증 UI
