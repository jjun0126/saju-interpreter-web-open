# 도토리 사주 · Frontend

**[실제 서비스 보기](https://saju.dotori-village.com/)** · [백엔드 소스](https://github.com/jjun0126/saju-interpreter-backend-open)

사주 프로필을 등록하고 명식·분석 결과와 AI 풀이를 탐색하는 웹 서비스입니다.
실제 프로젝트의 **홈·프로필 등록/목록·사주 결과·알림 화면과 그 기능 구현**을 선별 공개했습니다.
계산·통변의 핵심 로직과 운영 정보는 비공개로 유지합니다.

## 기능별로 읽기

| 실제 기능 | 화면 | 상태 관리·API 호출 | 검토 포인트 |
|---|---|---|---|
| 홈·상품 진입 | [홈](app/pages/index.vue), [메뉴 카드](app/components/home/HomeEntryCardGrid.vue) | [홈 메뉴 조회](app/composables/content/useHomeMenu.ts), [진입 상태](app/composables/home/useHomeProductAccess.ts) | 데이터로 구성하는 메뉴, 대표 프로필과 상품 상태 반영 |
| 프로필 등록·수정 | [입력 화면](app/pages/profiles/create.vue) | [입력 검증·포맷](app/utils/profile/profileFormHelpers.ts), [프로필 API](app/composables/profile/useProfile.ts) | 양력/음력·출생 시각 입력, 중복 제출 방지와 오류 처리 |
| 내 프로필 목록 | [검색·정렬·선택](app/pages/profiles/index.vue), [목록 카드](app/components/profile/ProfileListCard.vue) | [요약 로딩](app/composables/profile/useProfileSummaryLoading.ts), [대표 프로필](app/composables/profile/useRepresentativeProfile.ts) | 검색 강조, 대표 선택, 숨김·복원, 지연 응답 관리 |
| 사주 결과·풀이 표시 | [상세 화면](app/pages/saju/[profileId].vue), [결과 뷰](app/components/saju/detail/DotoriSajuSnapshotView.vue) | [요청 소유권](app/composables/request/useRequestOwner.ts), [구매 결과 표시](app/components/interpretation/PurchasedReadingDetail.vue) | 계산 완료 상태 반영, 늦은 응답 차단, 결과 스냅샷과 표시 분리 |
| 알림함 | [알림 화면](app/pages/notifications/index.vue) | [조회](app/composables/notifications/useRecentNotifications.ts), [읽음 상태](app/composables/notifications/useNotificationState.ts), [출처 이동](app/composables/notifications/useNotificationCenter.ts) | 최근 목록·읽음·삭제와 해당 결과 화면으로 이동 |

각 기능의 프론트 → 백엔드 연결은 **[소스 읽는 순서](docs/features.md)**에 정리했습니다.

## 기술과 구조

| 구분 | 사용 기술 |
|---|---|
| 프레임워크·언어 | Nuxt 4 · Vue 3 · TypeScript |
| 상태·다국어 | Pinia · Composition API · Nuxt i18n |
| UI | Tailwind CSS · 공통 컴포넌트 · 전역 디자인 토큰 |

페이지는 사용자 동선과 화면 조합, 컴포저블은 상태와 비동기 흐름, 컴포넌트는 props·이벤트·슬롯 기반 표시를 맡습니다.
서버에서 받은 결과의 표시·선택·탐색 코드와 계산·통변을 생성하는 핵심 구현을 구분했습니다.

공통 UI뿐 아니라 [프로필 UI](app/components/profile), [결과 UI](app/components/saju/detail),
[전역 스타일](app/assets/css/tailwind.css), [입력 스타일](app/assets/css/input.css)을 함께 볼 수 있습니다.
전역 CSS와 공통 컴포넌트는 원문 그대로이며 원본 서비스 화면을 수정하지 않았습니다.

## 공개 형태

**실제 소스 59개**를 공개했습니다. 원문 55개와 일부 기능을 생략한 발췌본 4개를 구분합니다.
실행용 데모·대체 구현은 없으며 서비스 화면은 위 홈페이지에서 확인할 수 있습니다.
일부 비공개 의존성과 실행·빌드 설정은 포함하지 않습니다.

[공개 범위·생략 지점](docs/publication-scope.md) · [파일 목록·체크섬](docs/source-manifest.json) · [이용 안내](NOTICE.md)
