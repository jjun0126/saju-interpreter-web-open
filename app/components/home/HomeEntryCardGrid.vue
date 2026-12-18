<!-- ============================================================
  홈 진입 카드 그리드(HomeEntryCardGrid)

  히어로의 도토리 일러스트가 있던 자리를 진입 카드로 나눈 묶음이다
  (2026-07-19 홈 4분할 리디자인 → 2026-07-24 데이터 기반으로 전환).

  전환 배경: 기존에는 사주/궁합/수다방/실험실 4장을 이 파일에 하드코딩했다. 사주를
  다람쥐/스승 두 진입으로 나누고, 전체 카테고리 노출/순서/라벨을 어드민에서 제어하려면
  타일 목록이 데이터에서 와야 한다. 그래서 구성은 백엔드(home_menu_entry, V128)에서 받고,
  타일마다의 그림(픽셀 씬)·라우트·로그인 분기 같은 코드성 정보만 이 파일이 menuKey 로 보유한다.

  - menu prop 이 있으면(어드민 구성) 그 순서/라벨로 그린다.
  - menu 가 null인 조회 실패에서만 DEFAULT_MENU_ORDER의 기본 타일을 쓴다.
    최초 조회 중과 서버가 비운 목록은 임시 타일로 대체하지 않는다.

  로그인 분기는 이 컴포넌트가 직접 스토어를 읽지 않고 isLoggedIn prop 으로 받는다.
  홈에서 <ClientOnly> 의 기본 슬롯과 fallback 슬롯이 같은 마크업을 써야 하는데,
  스토어를 안에서 읽으면 fallback 을 비로그인 모양으로 고정할 수 없기 때문이다.

  카드와 PNG 기본 그림은 @dotori/home-menu-card를 통해 관리자 미리보기와 공유한다.
  등록 이미지는 기본 PNG보다 우선하며, 경로는 각 환경의 빌드가 결정한다.
  ============================================================ -->
<template>
  <div class="entry-card-grid">
    <HomeMenuCard
      v-for="entry in entries" :key="entry.menuKey"
      :as="entry.availability === 'TEMPORARILY_PAUSED' ? 'article' : isProductButton(entry) ? 'button' : NuxtLink"
      :type="isProductButton(entry) ? 'button' : undefined"
      :to="entry.availability === 'TEMPORARILY_PAUSED' || isProductButton(entry) ? undefined : entry.loginRequired && !isLoggedIn ? `/login?redirect=${encodeURIComponent(entry.route)}` : entry.route"
      :external="entry.external && (!entry.loginRequired || isLoggedIn)"
      :disabled="isProductButton(entry) ? productEntryPending : undefined"
      :scene="entry.scene" :image-url="entry.imageUrl" :render-mode="entry.imageRenderMode" :size="sceneSize"
      :label="entry.label" :caption="entry.availability === 'TEMPORARILY_PAUSED' ? entry.availabilityMessage : entry.caption"
      :price-cash="entry.productPriceCash" :price-point="entry.productPricePoint" :base-price-cash="entry.basePriceCash"
      :price-parts="entry.productPriceCash == null ? undefined : homePriceParts(entry.productPriceCash, siteText('homePrice'))"
      :base-price-label="entry.basePriceCash == null ? undefined : formatHomePrice(entry.basePriceCash, siteText('homePrice'))"
      :access-label="productAccessLabel(entry)" :paused="entry.availability === 'TEMPORARILY_PAUSED'"
      @click="onEntryClick(entry)"
    />
  </div>
</template>

<script setup lang="ts">
import { useDateServiceAvailability } from "@/composables/dating/useDateServiceAvailability";
import { useSitePresentation } from "@/composables/content/useSitePresentation";
import { formatHomePrice, homePriceParts } from "@dotori/service-header/presentation";
const { text: siteText } = useSitePresentation();
import { useRepresentativeProfile } from "@/composables/profile/useRepresentativeProfile";
import { computed, onMounted, watch } from "vue";

import HomeMenuCard from "@dotori/home-menu-card";
import { HOME_ENTRY_DEFINITIONS } from "@dotori/home-menu-card/catalog";
import { NuxtLink } from "#components";
import type { HomeEntrySceneName } from "@/data/dotori/homeEntryPixelSceneCatalog";
import type { HomeMenuItem } from "@/composables/content/useHomeMenu";
import type { SajuProductAccessResponse } from "@/types/interpretation";

const props = withDefaults(
    defineProps<{
        // 로그인 여부. 로그인 필요한 타일의 목적지를 가른다.
        isLoggedIn: boolean;
        // 선택적으로 그림 크기를 지정한다. 기본 크기는 공유 카드가 소유한다.
        sceneSize?: number;
        // 어드민 구성. null은 조회 실패, 빈 배열은 초기 대기 또는 성공한 빈 목록이다.
        menu?: HomeMenuItem[] | null;
        // 대표 명식 기준 상품별 구매 상태. 구매한 상품은 가격 대신 다시보기 상태를 보여준다.
        productAccessStatusByProductId?: Record<number, SajuProductAccessResponse["status"]>;
        productEntryPending?: boolean;
    }>(),
    {
        menu: () => [],
        productAccessStatusByProductId: () => ({}),
        productEntryPending: false,
    }
);

const emit = defineEmits<{
    (event: "select-product", entry: RenderableEntry): void;
}>();

const { accessible: dateServiceAccessible } = useDateServiceAvailability();
const { representativeProfile, loadRepresentativeProfile } = useRepresentativeProfile();
const serviceRoutes = useServiceRouteCatalog();
const { profilePath } = useSajuServiceRoutes();
const villageHomeUrl = serviceRoutes.village.webUrl;
const { $trackEvent } = useNuxtApp();
let birthMatchViewTracked = false;

onMounted(() => {
    if (props.isLoggedIn) void loadRepresentativeProfile();
});

function isProductButton(entry: RenderableEntry): boolean {
    return entry.availability !== "TEMPORARILY_PAUSED" && props.isLoggedIn && entry.templateType === "sajuReading" && entry.targetProductId !== null;
}

function onEntryClick(entry: RenderableEntry): void {
    if (entry.availability === "TEMPORARILY_PAUSED") return;
    if (isProductButton(entry)) emit("select-product", entry);
    else if (!entry.loginRequired || props.isLoggedIn) trackEntryClick(entry.menuKey);
}

function trackEntryClick(menuKey: string): void {
    if (menuKey === "birthMatch") $trackEvent("birth_match_home_card_clicked");
}

function productAccessLabel(entry: RenderableEntry): string | null {
    if (entry.templateType !== "sajuReading" || entry.targetProductId === null) return null;
    const status = props.productAccessStatusByProductId[entry.targetProductId];
    if (status === "CURRENT_PURCHASE" || status === "PREVIOUS_PURCHASE") return "구매한 풀이 · 다시보기";
    if (status === "CURRENT_INFLIGHT") return "구매한 풀이 · 준비 중";
    return null;
}

// 비로그인 상태에서 로그인 필요한 카드를 눌렀을 때 홈이 카카오 로그인을 시작하도록 알린다.

/**
 * 타일 한 종류의 코드성 정의.
 *
 * 노출/순서/라벨은 데이터(home_menu_entry)에서 오지만, 그림/라우트/로그인 분기는
 * 코드가 알아야 하는 값이라 menuKey 별로 여기 고정한다. 완전히 새로운 타일을 추가하려면
 * 이 맵에 정의를 더하고(그림 씬·라우트) home_menu_entry 행을 넣으면 된다.
 */


// 목적지 타입별 라우팅 규칙. 어드민 "홈 구성"의 목적지 선택이 이 표를 통해 실제 경로가 된다(하드코딩 제거).
interface TemplateRouting {
    loginRequired: boolean;
    buildRoute: (
        targetProductId: number | null,
        representativeProfileId: number | null,
        homeMenuEntryId: number | null,
    ) => string;
}

// 상품 연결 타일의 진입 쿼리. 상품 id 에 더해 타일 id(V240)를 실어,
// 결제 시 이 타일의 판매가(한시 할인)가 검증·적용되게 한다.
function productEntryQuery(targetProductId: number | null, homeMenuEntryId: number | null): string {
    if (targetProductId == null) {
        return "";
    }
    const tileQuery = homeMenuEntryId != null ? `&tile=${homeMenuEntryId}` : "";
    return `?product=${targetProductId}${tileQuery}`;
}

const TEMPLATE_ROUTING: Record<string, TemplateRouting> = {
    // 유료 사주 상품: 대표 명식이 있을 때만 상품 문맥을 붙인다. 대표 명식이 없거나
    // 비로그인 상태면 일반 명식 목록으로 가서 등록/열람만 하고, 상품 구매는 홈에서 다시 시작한다.
    // 무료 명식 목록을 상품 대상 선택 화면으로 재사용하면 두 기능이 다시 섞인다.
    sajuReading: {
        loginRequired: true,
        buildRoute: (targetProductId, representativeProfileId, homeMenuEntryId) => {
            return representativeProfileId != null
                ? `${profilePath(representativeProfileId)}${productEntryQuery(targetProductId, homeMenuEntryId)}`
                : "/profiles";
        },
    },
    // 궁합: 명식 선택 화면. 상품 연결 시 그 상품으로 스코핑(카탈로그 스코핑은 후속).
    compatibility: {
        loginRequired: false,
        buildRoute: (targetProductId, _representativeProfileId, homeMenuEntryId) =>
            `/compatibility${productEntryQuery(targetProductId, homeMenuEntryId)}`,
    },
    birthMatch: { loginRequired: false, buildRoute: () => "/birth-match" },
    // 도토리 데이트는 메인 서비스 카드다. 기존 상세·알림 링크를 깨지 않도록 화면 URL은 유지한다.
    matchmaking: { loginRequired: true, buildRoute: () => serviceRoutes.date.webUrl },
    // 빌리지 브리지가 로그인 토큰과 환경별 주소(dev/운영)를 이어 준다.
    village: { loginRequired: false, buildRoute: () => villageHomeUrl || "/laboratory/pet" },
    chat: { loginRequired: true, buildRoute: () => "/chat" },
    lab: { loginRequired: false, buildRoute: () => "/laboratory" },
};

// 코드에 전용 정의가 없는 새 타일이 어드민 그림도 없을 때 쓰는 공용 자리표시 도트.
const NEW_ENTRY_FALLBACK_SCENE: HomeEntrySceneName = "newEntryPlaceholder";



// API 가 비었을 때 쓰는 내장 기본 타일 순서(현행 4장, 사주 → 다람쥐 라벨).
// 스승은 콘텐츠 준비 전이라 기본 목록에 넣지 않는다(어드민에서 켜면 API 로 들어온다).
const DEFAULT_MENU_ORDER: readonly string[] = [
    "sajuDisciple",
    "gunghap",
    "matchmaking",
    "village",
    "sudabang",
    "silheomsil",
];

interface RenderableEntry {
    menuKey: string;
    // 코드 내장 도트 씬. 등록 이미지가 없거나 로드 실패 시 이걸로 그린다.
    scene: HomeEntrySceneName;
    // 어드민에 등록된 그림의 절대 URL. 없으면 null(= 도트 씬 사용).
    imageUrl: string | null;
    // 등록된 그림의 렌더 방식(pixelated / smooth). 그림이 없으면 null.
    imageRenderMode: string | null;
    label: string;
    caption: string;
    productPriceCash: number | null;
    productPricePoint: number | null;
    // 상품 기본가(정가). 최종가보다 크면 할인 표시(정가 취소선)에 쓴다(V240).
    basePriceCash: number | null;
    basePricePoint: number | null;
    loginRequired: boolean;
    external: boolean;
    route: string;
    templateType: string;
    targetProductId: number | null;
    homeMenuEntryId: number | null;
    availability: "AVAILABLE" | "TEMPORARILY_PAUSED";
    availabilityMessage: string | null;
    estimatedWaitMinutes: number | null;
}

/**
 * 실제로 그릴 타일 목록.
 *
 * 서버 목록은 빈 배열까지 그대로 쓰고, 조회 실패(null)에서만 기본 순서를 쓴다.
 *
 * 코드에 정의가 없는 menuKey 도 그린다. 어드민 "홈 구성"에서 타일을 추가할 때마다
 * 이 파일을 고쳐 배포해야 하는 구조를 만들지 않기 위해서다. 라벨·캡션·그림·목적지·대상 상품은
 * 전부 어드민 데이터로 정해지고, HOME_ENTRY_DEFINITIONS 는 기존 타일의 기본값 폴백으로만 남는다.
 *
 * 예외는 목적지(templateType)를 TEMPLATE_ROUTING 에서 못 찾는 경우 하나다. 그건 갈 화면이
 * 아직 없다는 뜻이라 실제로 코드 작업이 필요하고, 그때만 타일을 건너뛴다.
 */
const entries = computed<RenderableEntry[]>(() => {
    const source: HomeMenuItem[] =
        props.menu !== null
            ? props.menu
            : DEFAULT_MENU_ORDER.map((menuKey) => ({
                  menuKey,
                  sortOrder: 0,
                  labelOverride: null,
                  captionOverride: null,
                  targetProductId: null,
                  templateType: null,
                  requiresLoginOverride: null,
                  imageUrl: null,
                  imageRenderMode: null,
                  productPriceCash: null,
                  productPricePoint: null,
                  basePriceCash: null,
                  basePricePoint: null,
                  homeMenuEntryId: null,
                  availability: "AVAILABLE",
                  availabilityMessage: null,
                  estimatedWaitMinutes: null,
              }));

    return source
        .map((item): RenderableEntry | null => {
            // 코드 정의는 기존 타일의 기본값(그림·문구·목적지) 폴백일 뿐이고, 없어도 그린다.
            const definition = HOME_ENTRY_DEFINITIONS[item.menuKey];
            // 목적지: API 의 templateType 우선, 없으면 이 타일의 기본 목적지. 라우팅은 그 목적지 규칙으로.
            const templateType = item.templateType ?? definition?.defaultTemplateType ?? null;
            if (templateType === "matchmaking" && !dateServiceAccessible.value) return null;
            const routing = templateType !== null ? TEMPLATE_ROUTING[templateType] : undefined;
            if (routing === undefined) {
                // 라우팅 표에 없는 목적지는 갈 화면 자체가 없다. 이때만 못 그린다.
                return null;
            }
            const route = routing.buildRoute(
                item.targetProductId,
                representativeProfile.value?.sajuProfileId ?? null,
                item.homeMenuEntryId ?? null
            );
            return {
                menuKey: item.menuKey,
                // 어드민에 올린 그림이 있으면 HomeEntryTileArt 가 그쪽을 쓴다. 여기 씬은 그림이 없을 때의 바탕이다.
                scene: (definition?.scene ?? NEW_ENTRY_FALLBACK_SCENE) as HomeEntrySceneName,
                imageUrl: item.imageUrl ?? definition?.defaultImageUrl ?? null,
                imageRenderMode: item.imageRenderMode ?? (definition?.defaultImageUrl ? "pixelated" : null),
                label: item.labelOverride ?? definition?.defaultLabel ?? item.menuKey,
                caption: item.captionOverride ?? definition?.defaultCaption ?? "",
                productPriceCash: item.productPriceCash ?? null,
                productPricePoint: item.productPricePoint ?? null,
                basePriceCash: item.basePriceCash ?? null,
                basePricePoint: item.basePricePoint ?? null,
                // 어드민 오버라이드가 있으면 그 값을, 없으면 목적지별 코드 기본값을 쓴다.
                loginRequired: item.requiresLoginOverride ?? routing.loginRequired,
                external: /^https?:\/\//.test(route),
                route,
                templateType,
                targetProductId: item.targetProductId,
                homeMenuEntryId: item.homeMenuEntryId ?? null,
                availability: item.availability ?? "AVAILABLE",
                availabilityMessage: item.availabilityMessage ?? null,
                estimatedWaitMinutes: item.estimatedWaitMinutes ?? null,
            };
        })
        .filter((entry): entry is RenderableEntry => entry !== null);
});

watch(entries, (current) => {
    if (!birthMatchViewTracked && current.some((entry) => entry.menuKey === "birthMatch")) {
        birthMatchViewTracked = true;
        $trackEvent("birth_match_home_card_viewed");
    }
}, { immediate: true });
</script>

<style scoped>

/* 2열 고정. 행은 타일 수에 따라 늘어난다(4장=2행, 5장=3행). 앱 프레임 430px 기준 한 칸이 대략 정사각형. */
.entry-card-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

</style>
