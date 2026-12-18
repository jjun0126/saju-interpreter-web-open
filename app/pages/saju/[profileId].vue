<!-- ============================================================
  사주 계산 결과 페이지 (도토리 리디자인 2026-07-18)
  URL: /saju/{profileId}

  역할:
  - 저장된 사주 스냅샷 우선 조회 (GET /api/saju/{profileId}/result)
  - 저장 결과가 없는 예전 명식만 사주 계산 요청 (POST /api/saju/{profileId}/calculate)
  - 명식 상세 조회 (GET /api/profiles/{profileId}/detail)
  - 도토리 목업(dotori-saju-app-redesign-mockup) 구성 그대로 렌더링

  화면 구성(목업1+2 통합, 2026-07-18):
  1) 프로필 카드(ProfileHeader) — 이름 / 일주 스프라이트 / 캐릭터 라인 / 정보 칩
  2) 기본 정보 카드(DotoriBasicInfoCard) — 양력·음력 생일 / 출생 시각 / 나이
  3) 사주 원국 카드(DotoriNatalChartCard) — 만세력 셀 스타일(스프라이트) +
     원국/합충형파해/대운/세운 탭. 컬럼 순서: 시-일-월-연 -> 대운 -> 세운
  4) 신강신약 요약 스트립(DotoriStrengthStrip) — 순수 요약(링크 기능 제거)
  5) 만세력 통합 카드 — 다섯 갈래 / 나를 지탱하는 힘 / 심을 도토리
  6) 상품을 골라 진입했을 때만 해당 통변 구매 패널(InterpretationPanel)
  7) 공유 플로팅 버튼(ShareLinkButton)

  구요소 정리(2026-07-18):
  - 구 스타일 표시(SajuResultView: 기본정보 박스 / 구 원국 패널 / 분석 아코디언 /
    대운·세운·월운 리스트)는 목업 요소와 정보가 중복되어 이 페이지에서 제거했다.
  - 공유 페이지도 회원 화면과 같은 DotoriSajuSnapshotView를 써 화면 구성이 갈라지지 않는다.
  - /manseryeok/{id} 라우트는 남아 있지만 이 화면에서의 진입점은 없앴다(화면 통합).

  대운/세운 적용 탭:
  - 선택 상태머신은 구 화면과 동일하게 useCycleSelection 을 재사용한다.
  - 저장 스냅샷의 대운·세운을 탐색하되 보기 탭은 유지하고, 해당 운 탭에서만 기둥을 갱신한다.
  ============================================================ -->
<template>
  <div class="space-y-3">
    <ReadingProductContext
      v-if="sajuProductId !== null && selectedProduct && (activeReadingResultId !== null || !isProductGenerating)"
      :product-name="selectedProduct.productName"
      :description="selectedProduct.description"
      :profile-name="profileDetail?.name" />

    <!-- 로딩 상태: 최종 화면(프로필 카드 + 기본정보 + 원국 카드 + 카탈로그)과 같은 골격의
         스켈레톤(2026-07-11 로딩 잭 개선). 가운데 스피너 -> 콘텐츠로 확 바뀌는 레이아웃 점프를 없앤다. -->
    <div v-if="isLoading" class="space-y-3" role="status" aria-label="명식 불러오는 중">
      <!-- 스켈레톤 위 스피너 칩: 회색 골격만으로는 "로딩 중"이 약해서 도는 표시를 함께 준다(2026-07-11). -->
      <div class="flex justify-center">
        <span class="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 border text-xs font-bold bg-white border-[#eadfca] text-gray-500 shadow-sm">
          <span class="h-3.5 w-3.5 rounded-full border-2 border-gray-200 border-t-primary-500 animate-spin" aria-hidden="true"></span>
          명식 불러오는 중
        </span>
      </div>
      <div class="rounded-2xl border border-[#d3c2a4] bg-[#fbf3dd] h-32 animate-pulse"></div>
      <div class="rounded-2xl border border-[#e4d7c0] bg-white h-28 animate-pulse"></div>
      <div class="rounded-2xl border border-[#e4d7c0] bg-white h-72 animate-pulse"></div>
      <div class="rounded-2xl border border-[#e4d7c0] bg-white h-40 animate-pulse"></div>
    </div>

    <section v-else-if="isCalculationPending" class="calculation-wait" role="status">
      <strong>명식을 계산하고 있어요.</strong>
      <p>이 화면에서 계속 조회하지 않아요. 완성되면 푸시 알림으로 알려드려요.</p>
    </section>

    <!-- 에러 상태 -->
    <div
      v-else-if="errorMessage"
      class="bg-danger-50 text-danger-700 text-sm p-4 rounded-md border border-danger-200 space-y-3"
    >
      <p>{{ errorMessage }}</p>
      <button @click="loadEntry" class="text-primary-600 hover:underline text-sm">
        다시 시도
      </button>
    </div>

    <!-- 사주 결과 표시 (목업 구성 순서 그대로) -->
    <template v-else-if="analysisResponse">
      <!-- 회원 화면과 공개 공유 화면이 이 한 컴포넌트를 함께 쓴다.
           원국·합충형파해·대운·세운 및 아래 근거 그림이 화면별로 갈라지지 않는다. -->
      <DotoriSajuSnapshotView
        v-if="profileDetail"
        :profile="profileDetail"
        :analysis="analysisResponse"
        :hide-natal-cards="hideNatalCardsForReading"
      >
        <template #afterNatal>
          <FreeNatalReading
            @view="$trackEvent('free_natal_view', { code: 'FREE_NATAL', source: 'saju' })"
            v-if="activeReadingResultId !== null"
            :key="profileId ?? 'reading'"
            :reading="freeNatalReading"
          />
        </template>
        <template #default="{ visualData: sharedVisualData }">
          <FreeNatalReading
            @view="$trackEvent('free_natal_view', { code: 'FREE_NATAL', source: 'saju' })"
            v-if="isEntryReady && profileId !== null && activeReadingResultId === null"
            :key="profileId"
            :reading="freeNatalReading"
          />
          <SajuChartImageButton v-if="isEntryReady && sajuProductId === null && activeReadingResultId === null && profileDetail" :profile="profileDetail" :analysis="analysisResponse" />
          <div ref="purchasedReadingAnchor">
            <PurchasedReadingDetail
              v-if="profileId !== null && activeReadingResultId !== null && purchasedReading !== null"
              :profile-id="profileId"
              :result-id="activeReadingResultId"
              :visual-data="sharedVisualData"
              :snapshot-reading="purchasedReading"
              @refresh="requestCalculation"
            />
          </div>

          <InterpretationPanel
            v-if="isEntryReady && profileId !== null && sajuProductId !== null && activeReadingResultId === null"
            :profile-id="profileId as number"
            :product-id="sajuProductId"
            :home-menu-entry-id="sajuTileId"
            :tile-price-cash="tilePriceCash"
            :tile-price-point="tilePricePoint"
            @open-reading="handleOpenReadingInline"
            @generation-state="isProductGenerating = $event"
          />
        </template>
      </DotoriSajuSnapshotView>
    </template>

    <!-- 6) 공유 버튼: 우하단 플로팅 FAB. 명식 상세가 로드된 뒤에만 노출한다.
         카카오톡 공유 / 링크 복사 / 유입 통계는 눌렀을 때 열리는 하단 시트에서 처리한다. -->
    <ShareLinkButton
      v-if="profileDetail"
      :key="`${profileDetail.sajuProfileId}:${activeReadingResultId ?? 'chart'}`"
      :reading-result-id="activeReadingResultId"
      :hide-natal-cards="hideNatalCardsForReading"
      floating
      share-type="SAJU"
      :saju-profile-id="profileDetail.sajuProfileId"
      :share-message="`${profileDetail.name}의 사주는?`"
    />
  </div>
</template>

<script setup lang="ts">
import { provideReadingDisclosureGroup } from "@/composables/interpretation/useReadingChapterDisclosure";
import { getFreeNatalReading } from "@/utils/saju/freeNatalReading";
import SajuChartImageButton from "@/components/saju/detail/SajuChartImageButton.vue";
import FreeNatalReading from "@/components/saju/detail/FreeNatalReading.vue";
import ReadingProductContext from "@/components/interpretation/ReadingProductContext.vue";
import { useHomeMenu } from "@/composables/content/useHomeMenu";
import { useInterpretation } from "@/composables/interpretation/useInterpretation";
import { useInterpretationCatalog } from "@/composables/interpretation/useInterpretationCatalog";
import { ref, computed, nextTick, onBeforeUnmount, onMounted } from "vue";
import { useRoute } from "vue-router";
import { useNuxtApp } from "#app";
import { useRequestOwner } from "@/composables/request/useRequestOwner";
import { useProfile } from "@/composables/profile/useProfile";
import type { ProfileResponse, SajuResultResponse } from "@/types/profile";
import type {
  CatalogProduct,
  InterpretationSection,
} from "@/types/interpretation";
import type { SajuAnalysisResponse } from "@/types/api/webApiResponseResult/sajuResponse.type";

import DotoriSajuSnapshotView from "@/components/saju/detail/DotoriSajuSnapshotView.vue";
import InterpretationPanel from "@/components/interpretation/InterpretationPanel.vue";
import PurchasedReadingDetail from "@/components/interpretation/PurchasedReadingDetail.vue";
import ShareLinkButton from "@/components/share/ShareLinkButton.vue";
import { useWebPushNotifications } from "@/composables/notifications/useWebPushNotifications";

// 로그인 필요 페이지. 비로그인 상태이면 auth 미들웨어가 메인(로그인 화면)으로 리다이렉트한다.
definePageMeta({ middleware: "auth" });

provideReadingDisclosureGroup();
const route = useRoute();

// 홈 타일에서 넘어온 target 상품 id(?product=). 없으면 null(적용중 상품).
const sajuProductId = computed<number | null>(() => {
  const raw = route.query.product;
  const value = Array.isArray(raw) ? raw[0] : raw;
  const parsed = Number(value);
  return value != null && value !== "" && !Number.isNaN(parsed) ? parsed : null;
});

// 진입한 홈 타일 id(?tile=, V240). 타일 판매가(한시 할인) 결제의 출처 검증에 쓴다.
const sajuTileId = computed<number | null>(() => {
  const raw = route.query.tile;
  const value = Array.isArray(raw) ? raw[0] : raw;
  const parsed = Number(value);
  return value != null && value !== "" && !Number.isNaN(parsed) ? parsed : null;
});

// 타일 최종 판매가(표시용). 홈 구성 공개 API 에서 "이 타일이 실제로 이 상품을 가리킬 때"만 읽는다.
// 표시용일 뿐 실제 청구액은 서버가 타일 id 로 다시 검증한다(조작 불가).
const tilePriceCash = ref<number | null>(null);
const tilePricePoint = ref<number | null>(null);
const { fetchHomeMenu } = useHomeMenu();
async function loadTilePrice(owner: SajuPageOwner): Promise<void> {
  tilePriceCash.value = null;
  tilePricePoint.value = null;
  if (owner.tileId === null || owner.productId === null) {
    return;
  }
  const menuItems = await fetchHomeMenu();
  if (!pageOwner.owns(owner) || owner.entrySequence !== entryLoadSequence) return;
  const matchedTile = menuItems.find((item) =>
    item.homeMenuEntryId === owner.tileId && item.targetProductId === owner.productId);
  if (matchedTile) {
    tilePriceCash.value = matchedTile.productPriceCash;
    tilePricePoint.value = matchedTile.productPricePoint;
  }
}

const readingResultId = computed<number | null>(() => {
  const raw = route.query.readingResult;
  const value = Array.isArray(raw) ? raw[0] : raw;
  const parsed = Number(value);
  return value != null && value !== "" && Number.isFinite(parsed) ? parsed : null;
});

// 상품 타일 흐름에서 패널이 요청한 열람 대상(2026-08-23). 라우터 이동 없이 이 값으로
// 패널 자리를 풀이 화면으로 교체한다(같은 라우트 쿼리 내비게이션의 레이아웃 중첩 결함 회피).
const inlineReadingResultId = ref<number | null>(null);

// 실제로 붙일 풀이: 내 서재 진입(쿼리)이 우선, 없으면 패널 열람 요청.
const activeReadingResultId = computed<number | null>(
  () => readingResultId.value ?? inlineReadingResultId.value
);
// 홈 상품의 구매·생성 대기 중에는 원국 아래 그림을 모두 유지한다. 실제 풀이 본문을 연 뒤에만
// 운영자가 상품에 지정한 "풀이에서 원국 카드 숨김" 설정을 적용한다.
const hideNatalCardsForReading = computed<boolean>(() =>
  activeReadingResultId.value !== null
  && sajuProductId.value !== null
  && selectedProduct.value?.hideNatalCardsInReading === true);
const purchasedReadingAnchor = ref<HTMLElement | null>(null);

async function handleOpenReadingInline(interpretationResultId: number): Promise<void> {
  const owner = pageOwner.capture();
  inlineReadingResultId.value = interpretationResultId;
  await requestCalculation();
  // 풀이는 원국 카드들 아래에 붙는다. 갈아끼운 것을 사용자가 놓치지 않게 그 위치로 내려준다.
  void nextTick(() => {
    if (!pageOwner.owns(owner) || activeReadingResultId.value !== interpretationResultId) return;
    purchasedReadingAnchor.value?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}
const { fetchProfileDetail, fetchSajuResult, calculateSaju, fetchSajuCalculationStatus } = useProfile();
const pushNotifications = useWebPushNotifications();
let releaseCalculationSignal: (() => void) | null = null;
const { fetchPurchasedChartSnapshot, fetchProductAccess } = useInterpretation();
const { fetchCatalogTree } = useInterpretationCatalog();
const selectedProduct = ref<CatalogProduct | null>(null);
// 상품의 진행 여부를 복원하기 전에도 대기 화면 위에 상품명이 잠깐 나타나지 않게 한다.
const isProductGenerating = ref(true);
const isEntryReady = ref(false);

// 행동 이벤트 발행기(analytics.client.ts 가 주입). 원국 열람을 관계와 함께 기록하는 데 쓴다.
const { $trackEvent } = useNuxtApp() as unknown as {
  $trackEvent: (eventName: string, properties?: Record<string, unknown>) => void;
};
// 한 번 진입에 원국 열람 이벤트를 한 번만 보낸다("다시 시도" 재호출 시 중복 방지).
let hasTrackedSajuView = false;

// 원국 열람 이벤트를 발행한다. 관계는 저카디널리티 key 로만 싣는다(V162 key 체계 -
// 서버 발행 saju_view 이벤트와 같은 값 규약: 프리셋이면 key, 직접입력이면 'custom').
// 기타 자유입력 원문이나 이름·생일 같은 개인정보는 넣지 않는다(집계 카디널리티·개인정보 보호).
// 미지정은 프로퍼티를 아예 넣지 않는다(서버 발행분과 동일 - 어드민 통계가 '-'로 묶는다).
function trackSajuView(profile: ProfileResponse): void {
  if (hasTrackedSajuView) {
    return;
  }
  hasTrackedSajuView = true;
  const relationshipKey = profile.relationshipKey
    ? profile.relationshipKey
    : profile.customRelationshipLabel
      ? "custom"
      : null;
  $trackEvent("saju_view", relationshipKey ? { relationship: relationshipKey } : {});
}

// profileId 파싱 및 NaN 방어
const profileId = computed(() => {
  const raw = route.params.profileId;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
});

const profileDetail = ref<ProfileResponse | null>(null);
const sajuResult = ref<SajuResultResponse | null>(null);
const purchasedReading = ref<InterpretationSection | null>(null);
const isLoading = ref(true);
const errorMessage = ref<string | null>(null);
const isCalculationPending = ref(false);
const isCheckingCalculation = ref(false);
let calculationCheckQueued = false;

// 같은 경로의 상품/풀이 query가 바뀌어도 Nuxt는 페이지를 재사용한다.
// 접근 확인·가격·원국·풀이 결과는 같은 진입과 로그인 세대가 끝까지 소유한다.
let isPageMounted = false;
let entryReloadQueued = false;
let entryLoadSequence = 0;
let calculationLoadSequence = 0;
let calculationStatusSequence = 0;
const pageOwner = useRequestOwner(
  () => ({ profileId: profileId.value, productId: sajuProductId.value,
    tileId: sajuTileId.value, readingResultId: readingResultId.value }),
  () => {
    inlineReadingResultId.value = null;
    selectedProduct.value = null;
    tilePriceCash.value = null;
    tilePricePoint.value = null;
    isProductGenerating.value = true;
    isEntryReady.value = false;
    profileDetail.value = null;
    sajuResult.value = null;
    purchasedReading.value = null;
    errorMessage.value = null;
    isLoading.value = true;
    isCalculationPending.value = false;
    isCheckingCalculation.value = false;
    calculationCheckQueued = false;
    hasTrackedSajuView = false;
    if (!isPageMounted || entryReloadQueued) return;
    entryReloadQueued = true;
    void nextTick(() => {
      entryReloadQueued = false;
      if (isPageMounted && pageOwner.capture().userId !== null) void loadEntry();
    });
  },
  () => isPageMounted,
);
type SajuPageOwner = ReturnType<typeof pageOwner.capture> & { entrySequence: number };

// 계산 응답 래퍼(resultData)에서 실제 분석 응답을 꺼낸다.
// resultData 는 calculator SajuAnalysisResponse 형식이다(백엔드 passthrough).
const analysisResponse = computed<SajuAnalysisResponse | null>(() =>
  sajuResult.value ? (sajuResult.value.resultData as unknown as SajuAnalysisResponse) : null
);

const freeNatalReading = computed(() => getFreeNatalReading(analysisResponse.value));

// ============================================================
// 사주 계산 요청
// ============================================================
async function requestCalculation(): Promise<void> {
  const owner = pageOwner.capture();
  const sequence = ++calculationLoadSequence;
  const resultId = activeReadingResultId.value;
  const ownsCalculation = () => pageOwner.owns(owner) && sequence === calculationLoadSequence
    && resultId === activeReadingResultId.value;
  if (owner.profileId === null) {
    errorMessage.value = "잘못된 명식 ID입니다.";
    isLoading.value = false;
    return;
  }

  isLoading.value = true;
  isCalculationPending.value = false;
  errorMessage.value = null;

  purchasedReading.value = null;
  if (resultId !== null) {
    const snapshotResponse = await fetchPurchasedChartSnapshot(resultId);
    if (!ownsCalculation()) return;
    if (snapshotResponse.success && snapshotResponse.data) {
      const snapshot = snapshotResponse.data;
      profileDetail.value = {
        ...snapshot.profile,
        relationshipKey: null,
        customRelationshipLabel: null,
        relationshipLabel: null,
        isRepresentative: false,
        isSelf: false,
        isHidden: false,
        hasInterpretation: true,
      };
      sajuResult.value = snapshot.result;
      purchasedReading.value = snapshot.reading;
    } else {
      errorMessage.value = snapshotResponse.error?.message || "구매한 풀이의 명식을 불러오지 못했습니다.";
    }
    isLoading.value = false;
    return;
  }

  // 명식 상세와 저장된 전체 결과 스냅샷을 먼저 읽는다. 예전 명식처럼 스냅샷이 없는
  // SAJU_002 경우에만 계산 큐를 호출해 새 스냅샷을 만든다.
  const [profileResponse, storedResultResponse] = await Promise.all([
    fetchProfileDetail(owner.profileId),
    fetchSajuResult(owner.profileId),
  ]);
  if (!ownsCalculation()) return;
  const sajuResponse = storedResultResponse.success
    ? storedResultResponse
    : storedResultResponse.error?.code === "SAJU_002"
      ? await calculateSaju(owner.profileId)
      : storedResultResponse;
  if (!ownsCalculation()) return;

  // 명식 상세: 성공하면 헤더 표시용으로 저장하고 원국 열람 이벤트를 기록한다.
  if (profileResponse.success && profileResponse.data) {
    profileDetail.value = profileResponse.data;
    // 원국 열람 기록(관계 포함). 통계 자유 분석에서 관계 축으로 드릴다운하는 근거 데이터가 된다.
    trackSajuView(profileResponse.data);
  }

  // 사주 계산 결과: 성공하면 표시, 실패하면 에러 문구를 세운다(다시 시도 버튼으로 재요청 가능).
  if (sajuResponse.success && sajuResponse.data) {
    sajuResult.value = sajuResponse.data;
  } else if (sajuResponse.error?.code === "SAJU_CALCULATION_PENDING") {
    isCalculationPending.value = true;
  } else {
    errorMessage.value =
      sajuResponse.error?.message || "명식을 불러오지 못했습니다.";
  }

  isLoading.value = false;
}

/** 완료 푸시를 받았거나 사용자가 버튼을 눌렀을 때만 상태를 한 번 확인한다. */
async function checkCalculationResult(): Promise<void> {
  const owner = pageOwner.capture();
  if (owner.profileId === null || activeReadingResultId.value !== null) return;
  if (isCheckingCalculation.value) {
    calculationCheckQueued = true;
    return;
  }
  const sequence = ++calculationStatusSequence;
  const ownsCalculation = () => pageOwner.owns(owner) && sequence === calculationStatusSequence;
  isCheckingCalculation.value = true;
  try {
    const response = await fetchSajuCalculationStatus(owner.profileId);
    if (!ownsCalculation() || activeReadingResultId.value !== null) return;
    if (response.success && response.data?.status === "COMPLETED" && response.data.result) {
      sajuResult.value = response.data.result;
      isCalculationPending.value = false;
      errorMessage.value = null;
    } else if (response.success && response.data?.status === "HELD_REVIEW") {
      isCalculationPending.value = false;
      errorMessage.value = "자동 재시도를 멈추고 운영 확인 중입니다.";
    }
  } finally {
    if (ownsCalculation()) {
      isCheckingCalculation.value = false;
      if (calculationCheckQueued) {
        calculationCheckQueued = false;
        void checkCalculationResult();
      }
    }
  }
}

async function loadEntry(): Promise<void> {
  const owner = { ...pageOwner.capture(), entrySequence: ++entryLoadSequence };
  const ownsEntry = () => pageOwner.owns(owner) && owner.entrySequence === entryLoadSequence;
  calculationLoadSequence += 1;
  calculationStatusSequence += 1;
  isCheckingCalculation.value = false;
  calculationCheckQueued = false;
  isEntryReady.value = false;
  isLoading.value = true;
  errorMessage.value = null;
  if (owner.profileId === null) {
    errorMessage.value = "잘못된 명식 ID입니다.";
    isLoading.value = false;
    return;
  }
  // 홈 유료 상품은 홈/명식 선택 화면에서 구매 접수까지 끝난 뒤에만 들어온다.
  // 주소를 직접 입력한 미구매 접근도 원국 화면을 먼저 보여주지 않고 홈으로 돌려보낸다.
  if (owner.productId !== null && owner.readingResultId === null) {
    const response = await fetchProductAccess(owner.profileId, owner.productId);
    if (!ownsEntry()) return;
    const access = response.success ? response.data : null;
    if (access?.status === "PREVIOUS_PURCHASE" && access.interpretationResultId != null) {
      await navigateTo({ path: route.path, query: {
        ...route.query, readingResult: String(access.interpretationResultId),
      } }, { replace: true });
      return;
    }
    if (access?.status === "NOT_PURCHASED") {
      await navigateTo("/", { replace: true });
      return;
    }
    if (!access || access.status === "CALCULATION_PENDING" || access.status === "PREVIOUS_PURCHASE") {
      errorMessage.value = "구매 여부를 확인하지 못했습니다. 잠시 뒤 다시 시도해주세요.";
      isLoading.value = false;
      return;
    }
  }
  const productPromise = owner.productId !== null
    ? fetchCatalogTree("SAJU", owner.productId)
    : Promise.resolve(null);
  const [, , productResponse] = await Promise.all([
    requestCalculation(), loadTilePrice(owner), productPromise,
  ]);
  if (!ownsEntry()) return;
  selectedProduct.value = productResponse?.success && productResponse.data
    ? productResponse.data[0] ?? null : null;
  // 가격이 늦게 도착해 진행 중인 Panel owner를 바꾸지 않도록 한 진입의 입력을 먼저 확정한다.
  isEntryReady.value = true;
}

onMounted(async () => {
  isPageMounted = true;
  releaseCalculationSignal = pushNotifications.subscribeResourceChanged((event) => {
    if (event.resourceType === "SAJU_CALCULATION" && event.resourceId === profileId.value) {
      void checkCalculationResult();
    }
  }, () => { if (isCalculationPending.value) void checkCalculationResult(); });
  await loadEntry();
});

onBeforeUnmount(() => {
  isPageMounted = false;
  pageOwner.invalidate();
  releaseCalculationSignal?.();
});
</script>

<style scoped>
.calculation-wait {
  padding: 18px 16px;
  border: 1px solid var(--dotori-line-tan);
  border-radius: 6px;
  background: var(--dotori-surface-warm-tint);
}
.calculation-wait strong { font-size: 15px; }
.calculation-wait p { margin-top: 7px; color: var(--dotori-text-secondary); font-size: 13px; }

</style>
