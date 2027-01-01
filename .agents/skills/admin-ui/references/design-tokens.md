# 디자인 토큰

## 레퍼런스에서 확인한 규칙

- 색상은 OKLCH 값을 용도별 CSS 변수로 정의하고 Tailwind 유틸리티에 연결한다. 화면은 `background/foreground`, 카드와 팝오버는 각각 `card/card-foreground`, `popover/popover-foreground`를 조합한다.
- `primary`, `secondary`, `muted`, `accent`에는 대응 전경색이 있다. 위험 상태는 `destructive`, 경계·입력·포커스는 각각 `border`, `input`, `ring`을 사용한다. 차트는 `chart-1`부터 `chart-5`, 탐색은 기본 토큰을 참조하는 `sidebar-*`로 구분한다.
- 라이트는 흰 배경과 짙은 전경, 다크는 짙은 배경과 밝은 전경을 사용한다. `.dark`가 같은 의미 토큰의 값을 덮어쓴다. 다크의 경계와 입력은 각각 백색 10%, 15% 알파를 쓴다.
- 테마는 Light / Dark / System이며 시스템 모드가 기본이다. 선택값은 쿠키에 저장되고, 시스템 설정 변경을 감지해 루트 클래스와 브라우저의 `theme-color`를 갱신한다.
- 글꼴 옵션은 Inter, Manrope, System이다. 예를 들어 기본 버튼·표는 `text-sm`, Dialog 제목은 `text-lg font-semibold`다. 간격은 Tailwind 스케일을 쓰며 카드의 내부 수직 간격과 수평 패딩에 각각 `gap-6`, `px-6`이 사용된다.
- 기본 반경은 10px이고 `sm/md/lg/xl`은 6/8/10/14px이다. 입력·버튼 일부는 `shadow-xs`, 카드와 inset 본문은 `shadow-sm`, Dialog·Sheet는 `shadow-lg`를 사용한다. 별도 그림자 수치 토큰은 확인하지 않았다.

## Careely 적용 제안

- Pretendard와 기존 Careely 색상을 유지하고 배경·표면·전경·보조 텍스트·경계·포커스·위험의 역할 매핑만 먼저 정한다. 다크 모드를 도입할 때 같은 역할에 다크 값을 추가하고 텍스트/배경 조합의 대비를 검증한다.

**근거** · `src/styles/theme.css`, `src/styles/index.css`, `src/config/fonts.ts`, `src/context/theme-provider.tsx`, `src/components/ui/{button,card,dialog,input,sheet,sidebar,table}.tsx`
