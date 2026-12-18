# 도토리 사주 · Frontend

**[서비스 홈페이지 바로가기](https://saju.dotori-village.com/)**

사주 프로필을 등록하고 명식·분석 결과와 AI 풀이를 탐색하는 웹 서비스입니다.
이 저장소는 실제 프로젝트의 구현 방식을 보여주기 위해 **프론트엔드 소스 일부만 공개**한 포트폴리오입니다.
서비스 화면과 동작은 위 홈페이지에서 확인할 수 있습니다.

## 사용 기술

| 구분 | 기술 |
|---|---|
| 프레임워크 | Nuxt 4 · Vue 3 |
| 언어 | TypeScript |
| 상태 관리 | Pinia · Vue Composition API |
| UI | Tailwind CSS · 공통 Vue 컴포넌트 |
| 다국어 | Nuxt i18n |

## 구현한 영역

- 사주 프로필 관리와 결과 탐색 화면
- 통변 요청·열람, 알림 및 결과 공유
- 재사용 UI와 화면 상태 관리
- 비동기 요청의 취소·시간 제한·중복 실행 처리
- 모바일 브라우저의 이미지 공유·다운로드 처리

위 목록은 전체 프로젝트의 구현 영역이며, 아래 선별 코드만 이 저장소에 포함합니다.

## 공개한 실제 소스

| 코드 | 살펴볼 내용 |
|---|---|
| [BaseAccordion.vue](app/components/ui/BaseAccordion.vue) | 슬롯·v-model·중첩 깊이를 지원하는 공통 아코디언 |
| [ConfirmDialog.vue](app/components/ui/ConfirmDialog.vue) | 공통 확인·알림 UI |
| [useConfirm.ts](app/composables/useConfirm.ts) | UI와 상태를 분리하고 사용자 선택을 Promise로 반환 |
| [requestBoundary.ts](app/utils/requestBoundary.ts) | 공유 작업과 호출자의 대기 시간·취소 경계를 분리 |
| [trailingTask.ts](app/utils/trailingTask.ts) | 실행 중 들어온 마지막 요청을 보존하는 비동기 실행 조정 |
| [saveImageFile.ts](app/utils/image/saveImageFile.ts) | iOS 공유 제약, 파일 다운로드 및 임시 URL 해제 |

6개 파일은 실제 원본 소스를 변경 없이 선별했습니다. [파일 목록과 체크섬](docs/source-manifest.json)을 제공합니다.
전체 소스·실행 설정·빌드 파일은 포함하지 않으며, 이 저장소만으로 서비스를 실행하는 구성은 아닙니다.

## 설계 방향

페이지의 표시, 컴포저블의 상태·흐름, API 경계, 재사용 UI와 순수 유틸리티의 역할을 분리했습니다.
공통 UI는 props·이벤트·슬롯으로 재사용하고, 브라우저의 timer·listener·object URL은 사용이 끝나면 해제합니다.
공유 작업은 한 화면의 취소 때문에 다른 화면의 호출까지 영향을 받지 않도록 호출자 경계를 별도로 둡니다.

[백엔드 소스 일부 공개본](https://github.com/jjun0126/saju-interpreter-backend-open) · [공개 범위와 이용 안내](NOTICE.md)

계산·통변의 핵심 로직과 운영 정보는 비공개로 유지합니다. 이 저장소는 원본과 독립적인 커밋 이력을 갖습니다.
