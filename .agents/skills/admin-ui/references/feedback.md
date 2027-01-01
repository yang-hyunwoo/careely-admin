# 피드백과 상태

## 레퍼런스에서 확인한 규칙

- Dialog와 Sheet는 Radix 기반이며 Portal, 반투명 오버레이, 제목·설명, 스크린 리더용 닫기 이름을 사용한다. Dialog는 중앙에 놓이고 작은 화면에서 가장자리 여백을 확보한다. Sheet는 기본적으로 오른쪽에서 열리며 네 방향을 지원한다.
- Dialog 푸터는 좁은 화면에서 역순 세로, `sm` 이상에서 오른쪽 정렬 가로다. Sheet 푸터는 하단에 배치한다. ConfirmDialog는 AlertDialog 위에 취소·확인 동작을 두고 로딩 중 취소·확인을 비활성화한다.
- Toast는 루트에 Sonner Toaster를 배치해 기본 표시 시간 5초를 전달한다. 현재 테마와 팝오버 배경·전경·경계 토큰을 사용한다. Alert는 인라인 메시지에 `role="alert"`를 지정하고 일반·위험 변형을 제공한다.
- 로딩은 루트 탐색 진행 표시와 별개로 `Skeleton` 기본 요소를 제공한다. Skeleton은 `bg-accent`와 pulse를 사용하며 Sidebar 메뉴 스켈레톤에서 실제 사용을 확인했다.
- 표의 빈 상태는 [데이터 표](data-table.md)의 패턴을 따르며 명령·필터 팝오버에도 결과 없음 문구가 있다. 루트 라우트에는 404 및 일반 오류 UI가 있다. 일반 오류 화면은 설명과 이전/홈 이동을 제공하고 최소 모드에서는 큰 오류 코드와 이동 버튼을 생략한다.

## Careely 적용 제안

- 초기 데이터 로딩에는 실제 목록/상세의 크기에 맞춘 스켈레톤을 쓰고, 부분 갱신 시 기존 내용을 유지한다. 모션 감소 설정에서는 pulse를 끈다.
- 일시적인 성공은 Toast로, 작업을 막는 오류는 문맥 안에 유지하고 재시도가 가능한 경우 재시도 동작을 제공한다. 게시 확인은 중복 제출 방지와 함께 취소로 기본 포커스를 두고, 닫으면 호출 위치로 복귀시키는지 검증한다.

**근거** · `src/components/ui/{dialog,sheet,alert-dialog,sonner,alert,skeleton,sidebar}.tsx`, `src/components/{confirm-dialog,navigation-progress,command-menu}.tsx`, `src/components/data-table/faceted-filter.tsx`, `src/routes/__root.tsx`, `src/features/errors/general-error.tsx`
