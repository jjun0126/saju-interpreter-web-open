import type { ProfileResponse, SajuResultResponse } from "@/types/profile";

// ============================================================
// 통변(AI 해석) 관련 타입
// 백엔드 OrchestrationController(/api/interpretations) 응답과 1:1로 맞춘다.
// Jackson 기본 직렬화라 필드명은 camelCase다.
// ============================================================

// 통변 타입. 백엔드 InterpretationType enum의 이름과 정확히 일치해야 한다.
// 현재 활성 템플릿이 시딩된 것은 NATAL_CHART / GRAND_LUCK / YEARLY_LUCK 3종뿐이다.
// 나머지(LOVE/CAREER/HEALTH)는 템플릿이 없으면 백엔드가 INTERP_002로 거부하므로 버튼 노출 금지.
export type InterpretationType =
  "NATAL_CHART" | "GRAND_LUCK" | "YEARLY_LUCK" | "LOVE" | "CAREER" | "HEALTH";

// 통변 요청 상태. 백엔드 InterpretationRequestStatus enum과 일치.
export type InterpretationRequestStatus =
  "PENDING" | "PROCESSING" | "COMPLETED" | "PARTIAL" | "FAILED" | "HELD_REVIEW";

// 결제 화폐. 백엔드 wallet AccountType과 일치한다(CASH/POINT).
export type PaymentCurrency = "CASH" | "POINT";

// POST /api/interpretations/{profileId}/request 요청 바디.
export interface InterpretationRequestBody {
  interpretationTypes: InterpretationType[];
  // 모델 C: 결제 화폐. 지정 시 백엔드가 그 화폐의 카탈로그 가격으로 단독 차감한다.
  // 생략(undefined) 시 백엔드 레거시 경로(단일 설정가 + 자동분배)로 동작한다.
  paymentCurrency?: PaymentCurrency;
  // 상품 스코프(홈 타일이 지정한 상품). 지정 시 백엔드가 그 상품에 속한 통변 아이템으로
  // 가격 조회와 프롬프트 조립을 수행한다(제자 상품, 스승 상품을 동시에 판매하기 위한 스코프).
  // 생략(undefined) 시 백엔드는 기존처럼 적용중(applied) 상품 기준으로 동작한다.
  productId?: number | null;
  // 진입한 홈 타일 id(V240). 타일 판매가(한시 할인) 검증·적용용. 생략 시 상품 기본가.
  homeMenuEntryId?: number | null;
}

// ============================================================
// 통변 카탈로그 트리 (GET /api/interpretation-items)
// 백엔드 CatalogProductResponse/CatalogCategoryResponse/CatalogInterpretationResponse와 1:1.
//
// 어드민 "통변상품관리"에서 운영자가 정하고 "적용하기"로 라이브가 된 적용중 상품 구조를
// 손님 화면 아코디언이 그대로 그린다.
//
// 트리 규칙(catalog-redesign-v2 §4-1):
//   상품(product, 1뎁스) -> 카테고리(category, 2뎁스, 선택) -> 통변(interpretation, 3뎁스).
//   카테고리에 속하지 않은 통변은 상품 직속(directInterpretations)이며, 화면에서 카테고리가 없으면 2뎁스로 승격해 그린다.
//
// 가격(priceCash/pricePoint)은 nullable이다(방식 B). null = 그 노드를 통째로는 판매하지 않음.
// ============================================================

// 3뎁스: 통변 한 꼭지(트리의 잎). 아코디언 가장 안쪽 행 1개.
// code는 백엔드상 자유 문자열이며, 1단계에서는 InterpretationType 이름과 동일하다.
export interface CatalogInterpretation {
  code: string;
  displayName: string;
  description: string | null;
  displayOrder: number;
  priceCash: number | null;
  pricePoint: number | null;
  // 어드민 "사주 재료" 선택값의 표시명 목록(2026-07-18 도토리 리디자인).
  // 미리보기 패널의 "이 풀이가 살펴보는 것" 재료 칩에 그대로 쓴다. 선택이 없으면 빈 배열.
  materialNames: string[];
  // 태어난 시각이 있어야 살 수 있는 통변인가(V170). 시각 모름 명식이면 구매가 서버에서 거부된다.
  // 화면이 미리 안내하는 용도이며, 최종 차단은 서버가 한다(규칙이 두 곳에 생기지 않게).
  requiresBirthTime?: boolean;
}

// 2뎁스: 카테고리(상품 아래 분류이자 생성 단위). 펼치면 그 안 통변(interpretations)을 그린다.
export interface CatalogCategory {
  categoryId: number;
  categoryName: string;
  // 생성 방식: CO_GENERATED(공동생성) / INDIVIDUAL(개별생성). 화면 표시용이 아니라 향후 분기용으로 보유.
  generationMode: string;
  priceCash: number | null;
  pricePoint: number | null;
  interpretations: CatalogInterpretation[];
}

// 1뎁스: 상품(최상위 판매 단위). 판매 구역(category 필드, 예: SAJU/COMPATIBILITY)별 1개씩 적용중인 상품이 내려온다.
export interface CatalogProduct {
  productId: number;
  productName: string;
  description: string | null;
  category: string;
  priceCash: number | null;
  pricePoint: number | null;
  // 통변 열람 화면에서 기본 원국 카드 묶음을 숨길지(2026-08-23). 열람 화면 전용 상품 옵션.
  hideNatalCardsInReading: boolean;
  // 2뎁스 카테고리 목록(노출 순서). 카테고리가 없으면 빈 배열.
  categories: CatalogCategory[];
  // 상품 직속 통변(카테고리 미지정). 화면에서 카테고리가 없으면 이 목록을 2뎁스로 승격해 그린다.
  directInterpretations: CatalogInterpretation[];
}

// POST 응답: 큐 적재 결과(202). 실제 결과는 아직 없고 requestId로 폴링한다.
export interface InterpretationEnqueueResponse {
  interpretationRequestId: number;
  requestStatus: InterpretationRequestStatus;
}

// 통변 섹션 1건(생성된 결과 본문 + 메타).
// 백엔드 OrchestrationResponse.SectionResult와 일치.
export interface InterpretationSection {
  interpretationResultId: number;
  interpretationType: InterpretationType;
  // 이 통변이 속한 상품 id(2026-08-08). 결과 화면의 "다음 풀이" 이동이 어느 상품의 순서를
  // 따를지 정하는 값이다. 카탈로그에서 통변을 못 찾으면 null 이고, 그때는 다음 풀이 대신 목록으로 보낸다.
  productId: number | null;
  content: string;
  // AI 가 본문과 함께 생성한 개인화 아코디언 제목. null 이면 미사용(카탈로그 표시명으로 폴백).
  generatedTitle: string | null;
  // 통변 표시명. 카탈로그에서 숨겨진(판매 종료된) 통변이라도 결과 보유자가 열람할 수 있도록
  // 결과 응답이 자체적으로 표시명을 가진다.
  displayName: string;
  // 이 통변에 선택된 재료 표시명 목록(2026-07-18 도토리 리디자인).
  // 통변 상세 화면의 "이 풀이에 들어간 재료" 칩에 쓴다. 선택이 없으면 빈 배열.
  materialNames: string[];
  // 장별 중심 재료 칩(2026-08 장 구성 재설계). chapterIndex 는 본문을 [제목] 줄로 나눈
  // 장 순서(0부터)와 짝이다. 장 구성이 없는 결과는 빈 배열/undefined.
  chapterMaterialChips?: ChapterMaterialChips[];
  // 스냅샷에 기록된 장 수. 파싱된 장 수와 같을 때만 칩을 그린다(어긋난 매칭 방지).
  plannedChapterCount?: number | null;
  // 상품의 생애 흐름 그래프 기준 연도. null이면 실제 현재 연도를 강조한다.
  // 결과 생성 당시 상품 설정을 스냅샷한 값이라 이후 상품 설정 변경의 영향을 받지 않는다.
  readingFocusYear?: number | null;
  // CS 재작성 새 이력 행이 PROCESSING인 동안 true. 기존 완료 본문 대신 재작성 화면을 그린다.
  regenerating: boolean;
  // 주의(2026-07-17): 모델명/토큰/캐시 같은 AI 내부 메타는 백엔드가 손님 응답에서 제거했다.
  createdAt: string;
}

export interface InterpretationRegenerationStatus {
  regenerating: boolean;
}

// 한 장의 중심 재료 칩(손님 표시명). 백엔드 OrchestrationResponse.ChapterMaterialChips와 1:1.
export interface ChapterMaterialChips {
  chapterIndex: number;
  chips: string[];
  // 운영자가 이 장에 붙인 분류 이름(2026-08-23). 장 제목 위 작은 배지로 그린다.
  // 지정하지 않은 장이 대부분이라 optional 이고, 없으면 배지 자체를 그리지 않는다.
  categoryLabel?: string | null;
  // 그 장의 중심 재료 code 원본(2026-08-23). 표시명은 운영자가 언제든 바꾸므로,
  // "대운 등급을 중심으로 본 장" 같은 화면 판정(등급 띠 그래픽 배치)은 이 code 로 한다.
  // 구 결과 응답에는 없을 수 있어 optional 이다.
  materialCodes?: string[];
  // 운영자가 이 장에 지정한 그림 key(2026-08-23). null/부재 = 지정 없음(재료 code 추론 폴백).
  visualKey?: string | null;
  // 여러 원본 장이 한 장으로 합쳐졌을 때의 전체 그림 목록. 구 결과는 visualKey만 제공한다.
  visualKeys?: string[];
  monthLuckGrades?: MonthLuckGradeItem[];
  lifeFlowPresentation?: LifeFlowPresentation | null;
  lifeEventTimeline?: import("./lifeEventTimeline").LifeEventTimeline | null;
  relationshipPresentation?: import("./relationshipMaterials").RelationshipPresentation | null;
}

export interface LifeFlowPresentation {
  focusYear: number;
  relationshipYears?:
    import("@/types/api/webApiResponseResult/lifeFlow/lifeFlow.type").LifeFlowYearItem[] | null;
  wealthYears?:
    import("@/types/api/webApiResponseResult/lifeFlow/lifeFlow.type").LifeFlowYearItem[] | null;
}

export interface MonthLuckGradeItem {
  startDate: string;
  endDate: string;
  ganjiLabel: string;
  heavenlyStemKey: string;
  earthlyBranchKey: string;
  gradeLabel: string;
}

// 대운 등급 띠 한 칸(2026-08-23). 원국 스냅샷의 대운 나이 구간 + 계산기 등급을 화면이
// 직접 그리기 위한 표시용 데이터다. 모델이 그리던 코드블록 띠를 대체한다.
export interface LuckGradeBandItem {
  startAt?: string;
  endAt?: string;
  startYear?: number;
  endYear?: number;
  bandIndex: number;
  startAge: number;
  endAge: number;
  // 상 / 중상 / 중 / 중하 / 하
  gradeLabel: string;
  // 1(하) ~ 5(상). 등급 배지 색 계산용.
  gradeLevel: number;
  // 지금 나이가 속한 구간이면 true(강조 표시).
  isCurrentBand: boolean;
  // 이 구간의 간지(도토리 픽셀 스프라이트 카드 표시용). 없으면 스프라이트 없이 그린다.
  heavenlyStemKey?: string;
  earthlyBranchKey?: string;
}

// ============================================================
// 챕터 그림 카탈로그(2026-08-23).
// 어드민 챕터 구성의 visualKey 와 화면 컴포넌트를 잇는 계약이다.
// key 를 추가하면: (1) 여기 목록, (2) 페이지의 데이터 빌더, (3) 렌더 분기,
// (4) 어드민 챕터 편집기의 선택지, 네 곳이 함께 늘어난다.
// (3) 의 자리는 재료에 따라 다르다 - 사주 그림은 ReadingChapterVisual 이 분기하고,
// 궁합 그림은 CompatibilityChapterVisual 배치기가 분기한다. readingChapterVisuals의 알려진 key 집합
// (KNOWN_VISUAL_KEYS)에는 어느 쪽이든 반드시 함께 넣어야 한다 - 거기 없는 key 는
// 운영자가 지정해도 아코디언이 무시한다.
//
// 2026-08-24: 그림의 재료가 두 갈래가 됐다.
// - 사주(단식) 그림은 한 사람 원국 스냅샷(ChapterVisualData)에서 나온다.
// - 궁합 그림은 두 사람 교차 분석(CompatibilityChapterVisualData)에서 나온다.
// key 하나는 언제나 한 갈래의 재료만 쓴다. 그래서 아코디언은 두 재료를 따로 받고,
// 자기 재료가 없는 key 는 아무것도 그리지 않는다(빈 화면이지 오류가 아니다).
// 두 재료를 한 덩어리로 합치지 않은 이유는 섞이면 안 되기 때문이다 - 궁합 화면에는
// 한 사람 원국이 없고, 사주 화면에는 상대가 없다.
// ============================================================
export type ChapterVisualKey =
  | "luckGradeBand"
  | "yearLuckGrades"
  // 2026-08-23: 같은 세운 등급 데이터를 작년~사 년 뒤 여섯 해 흐름으로 부르는 이름.
  // 그림 컴포넌트는 yearLuckGrades 와 같고 제목만 다르다(칸 수는 데이터가 정한다).
  | "yearLuckTrend"
  | "monthLuckGrades"
  | "partnerFit"
  | "approachStyle"
  | "wealthYearEvents"
  | "wealthMonthEvents"
  | "careerYearEvents"
  | "careerMonthEvents"
  | "relationshipYearEvents"
  | "relationshipMonthEvents"
  | "lifeEventTimeline"
  | "relationshipLifeFlow"
  | "wealthLifeFlow"
  | "climateGauge"
  | "elementNeedGap"
  // 2026-08-23 확장: 위 고정 카드에서 챕터 그림으로 옮겨 붙일 수 있는 원국 카드들.
  | "elementStrengthBalance"
  | "tenGodFlow"
  | "bodyStrength"
  | "useGod"
  // ── 2026-08-24 궁합 장 그림. 재료는 CompatibilityChapterVisualData 다. ──
  // 이미 있던 궁합 화면 컴포넌트를 장 그림 자리로 부르는 세 가지.
  | "compatibilityRelationChart"
  | "compatibilityLuckFlowTimeline"
  | "compatibilityScorePanel"
  // 장 그림 전용으로 새로 만든 네 가지.
  | "compatibilityElementBalance"
  | "compatibilityUseGodMatch"
  | "compatibilityTenGodCross"
  | "compatibilityLuckBridge";

// 글자 수 vs 실제 세기 한 줄(오행별). "글자 수로는 골고루인데 힘은 쏠렸다"를 그리는 그림.
export interface ElementStrengthBalanceItem {
  elementKey: string;
  elementLabel: string;
  color: string;
  // 원국 표면 여덟 글자 중 이 오행 글자 수(0~8). 지장간은 세지 않는다.
  letterCount: number;
  // 실제 세기 비율(0~100, elementRatio 기준).
  strengthPercent: number;
}

// 세운 등급 칸 하나(올해/내년).
export interface YearLuckGradeItem {
  year: number;
  // 상 / 중상 / 중 / 중하 / 하
  gradeLabel: string;
  gradeLevel: number;
  isCurrentYear: boolean;
  // 그 해의 간지(도토리 픽셀 스프라이트 카드 표시용). 없으면 스프라이트 없이 그린다.
  heavenlyStemKey?: string;
  earthlyBranchKey?: string;
  relationshipGradeLabel?: "좋음" | "보통" | "주의";
  relationshipGradeLevel?: 1 | 2 | 3;
  wealthGradeLabel?: "좋음" | "보통" | "주의";
  wealthGradeLevel?: 1 | 2 | 3;
}

// 조후 게이지(한난·조습 2축) 표시 데이터.
export interface ClimateGaugeData {
  basis?: "natal-climate-v2" | "branch-counts";
  temperatureScore?: number;
  moistureScore?: number;
  temperatureStatus?: "negative" | "positive" | "neutral" | "undetermined";
  moistureStatus?: "negative" | "positive" | "neutral" | "undetermined";
  reinforcementStatus?: "required" | "satisfied" | "undetermined" | "conflict";
  coldStrength?: number;
  warmStrength?: number;
  dryStrength?: number;
  dampStrength?: number;
  coldCount: number;
  warmCount: number;
  dryCount: number;
  dampCount: number;
  // "차가운 쪽" / "따뜻한 쪽" / null(우세 없음)
  temperatureLabel: string | null;
  moistureLabel: string | null;
  // 보강 오행의 물상 라벨(예: "불"). null 이면 표시 생략.
  reinforcementLabel: string | null;
}

// 필요한 오행 vs 실제 오행 한 줄(계절 부족, distribution.seasonalGap).
export interface ElementNeedGapItem {
  elementKey: string;
  // 물상 라벨(나무/불/흙/쇠/물)
  elementLabel: string;
  // 0~1. 계절이 요구하는 이상치와 실제 보유치.
  needStrength: number;
  actualStrength: number;
  // 가장 크게 모자란 오행이면 true(부족 배지 표시).
  isPrimaryDeficit: boolean;
}

// 챕터 그림들이 쓰는 데이터 묶음. 페이지가 원국 스냅샷에서 만들어 아코디언에 내려준다.
export interface ChapterVisualData {
  luckGradeBands: LuckGradeBandItem[];
  yearLuckGrades: YearLuckGradeItem[];
  relationshipLifeFlowYears: import("@/types/api/webApiResponseResult/lifeFlow/lifeFlow.type").LifeFlowYearItem[];
  wealthLifeFlowYears: import("@/types/api/webApiResponseResult/lifeFlow/lifeFlow.type").LifeFlowYearItem[];
  climateGauge: ClimateGaugeData | null;
  elementNeedGaps: ElementNeedGapItem[];
  // ── 2026-08-23 확장: 기본 원국 카드 재사용 그림 ──
  elementStrengthBalance: ElementStrengthBalanceItem[];
  // 다섯 갈래 흐름(ManseryeokElementFlowCard 재사용). 구조는 DotoriTenGodGroupNode 와 동일.
  tenGodFlowNodes: import("@/composables/saju/useDotoriAnalysisCardData").DotoriTenGodGroupNode[];
  // 신강신약 게이지 카드(ManseryeokBodyStrengthCard 재사용) 데이터. 미비면 null.
  bodyStrength: {
    grade: import("@/types/api/webApiResponseResult/analysis/enums/bodyStrengthGrade.enum").BodyStrengthGrade;
    guideCopy: string;
    rootBadges: import("@/composables/saju/useDotoriAnalysisCardData").DotoriRootBadgeData[];
  } | null;
  // 심을 도토리(용신) 카드(ManseryeokUseGodCard 재사용) 데이터.
  useGodSeedCards: import("@/composables/saju/useDotoriAnalysisCardData").DotoriUseGodSeedCard[];
}

// 궁합 장 그림들이 쓰는 데이터 묶음(2026-08-24).
//
// 위 ChapterVisualData 처럼 그림마다 미리 가공한 목록을 담지 않고 교차 분석 응답을 통째로 싣는다.
// 궁합 그림 일곱 가지가 저마다 다른 가지를 보고(관계도는 persons+crossInteractions,
// 운 흐름은 luckFlows, 십성 격자는 crossTenGods ...) 겹치는 부분이 거의 없어서,
// 미리 일곱 벌을 만들어 두면 실제로 그릴 한 장을 위해 나머지 여섯 벌을 매번 함께 계산하게 된다.
// 가공은 각 그림이 열릴 때 그 안에서 한다.
//
// 이름은 표시용이라 없을 수 있다(프로필 조회 실패 등). 그때 그림은 "나"/"상대"로 떨어진다.
export interface CompatibilityChapterVisualData {
  dayPillarOnly?: boolean;
  analysis: import("@/types/compatibility").CompatibilityAnalysisResponse;
  personAName: string | null;
  personBName: string | null;
  relationshipCategory: import("@/types/compatibility").CompatibilityRelationshipCategory;
}

// GET /api/interpretations/purchased-products 응답.
// 명식 목록 카드용 경량 계약이라 AI 본문·재료·토큰 정보는 포함하지 않는다.
export interface PurchasedInterpretationProduct {
  sajuChartVersionId: number;
  sajuProfileId: number;
  profileInputHash: string;
  profileName: string;
  birthDate: string;
  birthHour: number;
  birthMinute: number;
  gender: ProfileResponse["gender"];
  calendarType: ProfileResponse["calendarType"];
  productId: number;
  productName: string;
  interpretationResultId: number;
  createdAt: string;
}

// GET /api/interpretations/purchased-products/pending 응답.
// 결제 접수와 선차감이 끝났지만 결과가 아직 한 건도 저장되지 않은 구매다.
// FAILED는 서버가 제외하며, HELD_REVIEW는 구매를 유지한 운영 확인 상태라 내려온다.
export interface PendingPurchasedInterpretationProduct {
  interpretationRequestId: number;
  sajuChartVersionId: number;
  sajuProfileId: number;
  profileName: string;
  birthDate: string;
  birthHour: number;
  birthMinute: number;
  gender: ProfileResponse["gender"];
  calendarType: ProfileResponse["calendarType"];
  productId: number | null;
  productName: string;
  requestStatus: "PENDING" | "PROCESSING" | "HELD_REVIEW";
  createdAt: string;
}

export interface SajuProductAccessResponse {
  status:
    | "CURRENT_PURCHASE"
    | "CURRENT_INFLIGHT"
    | "PREVIOUS_PURCHASE"
    | "NOT_PURCHASED"
    | "CALCULATION_PENDING";
  sajuChartVersionId: number;
  interpretationResultId: number | null;
}

export interface PurchasedSajuChartSnapshot {
  reading: InterpretationSection;
  sajuChartVersionId: number;
  profile: Pick<
    ProfileResponse,
    | "sajuProfileId"
    | "name"
    | "birthDate"
    | "birthHour"
    | "birthMinute"
    | "gender"
    | "calendarType"
    | "createdAt"
  >;
  result: SajuResultResponse;
}

// GET /api/interpretations/requests/{requestId} 응답(폴링).
// status가 PENDING/PROCESSING이면 sections는 빈 배열, COMPLETED/PARTIAL이면 채워진다.
export interface InterpretationRequestStatusResponse {
  interpretationRequestId: number;
  requestStatus: InterpretationRequestStatus;
  totalSections: number;
  completedSections: number;
  totalCostKrw: number;
  // 서버 지연·크레딧·인증 등으로 대기(보류) 중이면 true. 상태는 PENDING 이지만 "곧 처리해드릴게요" 안내 표시용.
  delayed: boolean;
  sections: InterpretationSection[];
  createdAt: string;
}

// GET /api/interpretations/{profileId}/inflight 응답.
// 진행 중(PENDING/PROCESSING) 요청이 있으면 그 정보를, 없으면 백엔드가 data=null로 내려 이 타입은 null이 된다.
// 화면 재진입 시 진행 중 여부 + requestId 복원(폴링 재개)에 쓴다.
export interface InterpretationInflightResponse {
  requestId: number;
  status: InterpretationRequestStatus;
  // 진행 중인 통변 타입 이름 목록(InterpretationType 이름). 표시용.
  requestedTypes: string[];
}
