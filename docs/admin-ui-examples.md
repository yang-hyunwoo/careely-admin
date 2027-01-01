# 관리자 공통 UI 사용 예

공통 UI는 `src/components/ui/`와 `AdminShell`을 사용한다. 글꼴·색상·간격·경계는 `src/app/globals.css`의 토큰을 따른다. 화면별 데이터 조회, 검증 조건, 권한 및 저장 동작은 기능 코드에서 결정한다.

## 레이아웃

`AdminHome`이 인증된 계정과 메뉴를 `AdminShell`에 연결한다. 콘텐츠의 제목과 필요한 동작은 `PageHeader`로 배치한다.

```tsx
<PageHeader id="terms-title" title="약관·정책 관리" />
```

## 목록과 페이지 이동

`DataTable`은 네이티브 표 마크업과 가로 스크롤 영역을 제공한다. 표 제목은 `aria-labelledby` 또는 `caption`으로 설명한다. 검색, 필터 및 페이지의 데이터는 호출하는 화면에서 계산하고 `Pagination`에 현재 페이지와 이동 콜백을 전달한다. 약관 화면은 `TermsPreview`의 목록에서 상세로 이동하고 돌아올 때 검색 조건을 유지한다.

```tsx
<DataTable aria-label="예시 문서">
  <thead>
    <tr><th scope="col">문서명</th></tr>
  </thead>
  <tbody>
    <tr><td>서비스 이용약관</td></tr>
  </tbody>
</DataTable>
<Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
```

## 폼과 피드백

`FormField`가 전달하는 속성을 입력 요소에 펼쳐 라벨, 설명, 오류를 연결한다. 제출 버튼에는 `type="submit"`을 지정한다. `Alert`, `EmptyState`, `LoadingStatus`는 각각 오류, 빈 결과, 진행 중인 상태에 사용한다.

```tsx
<FormField label="검색어" description="문서명이나 버전을 입력하세요.">
  {(field) => <input {...field} type="search" name="keyword" />}
</FormField>
<Button type="submit" variant="primary">검색</Button>
```

확인이 필요한 경우에만 `ConfirmDialog`를 마운트한다. 취소와 확인 콜백은 기능에서 처리한다. 약관 개발 미리보기의 확인 버튼은 예시 문서의 로컬 상태만 변경한다.
