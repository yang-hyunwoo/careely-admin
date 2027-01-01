# 레이아웃과 탐색

## 레퍼런스에서 확인한 규칙

- 공통 레이아웃은 Sidebar와 본문 영역을 조합한다. Sidebar 내부는 상단 전환 영역, 그룹 메뉴, 하단 계정 영역으로 나뉜다.
- 데스크톱 Sidebar는 기본 16rem, 아이콘 접힘 3rem이다. 기본/부유/inset 형태와 접힘 방식을 지원한다. 모바일에서는 18rem Sheet를 사용한다. 데스크톱 열림 상태 초기값은 쿠키를 참고한다.
- 헤더 기본 높이는 `h-16`이며 Sidebar 토글, 세로 구분선, 화면별 내용을 순서대로 배치한다. 고정 옵션은 위쪽에 붙고, 스크롤 오프셋이 10을 넘으면 그림자와 흐림 효과를 적용한다.
- 본문은 `px-4 py-6`을 기본으로 하고 넓은 컨테이너에서 최대 폭을 제한할 수 있다. TopNav는 `lg` 이상에서 링크를 나열하고 그 아래에서는 드롭다운으로 전환한다.
- 건너뛰기 링크는 키보드 포커스 때 드러나고 `#content`로 이동한다. Sidebar 토글은 `aria-expanded`를 제공하며 Ctrl/Cmd+B도 지원한다. 현재 항목은 활성 스타일로 구분하고 접힌 아이콘 메뉴에는 툴팁을 제공한다.
- 공통 Breadcrumb 컴포넌트나 적용 패턴은 조사한 UI 소스에서 확인되지 않았다.

## Careely 적용 제안

- 항상 보이는 Sidebar와 페이지 안의 제목·주요 동작을 분리한다. 상세에는 목록으로 돌아가는 링크를 기본으로 두고, 여러 단계의 계층이 필요할 때만 Breadcrumb을 추가한다.

**근거** · `src/components/layout/{authenticated-layout,app-sidebar,header,main,top-nav}.tsx`, `src/components/ui/sidebar.tsx`, `src/components/skip-to-main.tsx`
