<!-- 공개용 소스 발췌본입니다. 생략 범위는 docs/publication-scope.md를 참고하세요. -->
<template>
  <ProfileWorkspace active="/profiles" :hide-navigation="isRepresentativeSelectionMode">
    <template #navigation-actions>
      <div class="purchase-person-navigation">
        <NuxtLink
          to="/profiles?selectRepresentative=1&redirect=%2Fprofiles"
          class="purchase-person-link"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M17 3l4 4-4 4M3 7h18M7 21l-4-4 4-4M21 17H3" />
          </svg>
          홈에서 사주 볼 사람 바꾸기
        </NuxtLink>
      </div>
    </template>
    <template #toolbar>
    <!-- 이름 검색(페이지 최상단): 부분 일치("이" -> 이상준/이유진, "상" -> 이상준).
         매칭 글자는 카드 이름에서 하이라이트된다. 모바일 우선 화면이라 전체 폭 입력을 쓴다. -->
    <div class="relative min-w-0 flex-1">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="search-icon w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
        fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"
      >
        <path stroke-linecap="round" stroke-linejoin="round" d="m21 21-4.35-4.35M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z" />
      </svg>
      <!-- v-model 대신 :value + @input 직결: v-model 은 한글 IME 조합 중 갱신을 미뤄
           "엔터를 쳐야 검색되는" 문제가 있었다(2026-07-05). @input 은 조합 중에도 즉시 반영된다. -->
      <input
        :value="searchQuery"
        type="text"
        placeholder="이름이나 일주, 필요한 기운을 검색해 보세요"
        class="dotori-search-input w-full rounded-full pl-9 pr-9 py-2.5 text-sm"
        @input="searchQuery = ($event.target as HTMLInputElement).value"
      />
      <!-- 입력이 있을 때만 지우기 버튼 표시 -->
      <button
        v-if="searchQuery !== ''"
        type="button"
        class="search-clear-button absolute right-2 top-1/2 -translate-y-1/2 p-1 transition"
        aria-label="검색어 지우기"
        @click="searchQuery = ''"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
        </svg>
      </button>
    </div>

      <ProfileSortToggle :sort-mode="sortMode" :sort-direction="sortDirection" @select="handleSortClick" />
    </template>
    <RepresentativeProfileSelector
      v-if="isRepresentativeSelectionMode"
      :profiles="representativeCandidates"
      :loading="isInitialLoading"
      :error-message="errorMessage"
      :switching-profile-id="switchingRepresentativeProfileId"
      :saju-summaries="sajuSummaries"
      :summary-status-by-profile-id="summaryStatusByProfileId"
      @select="handleSetRepresentative"
    />
    <template v-else>
    <button
      v-if="hiddenItemCount > 0"
      @click="showHiddenList = !showHiddenList"
      class="outline-pill-button self-end text-sm font-bold px-3.5 py-2 rounded-lg transition"
    >
      {{ showHiddenList ? '숨김 목록 닫기' : `살리기 (${hiddenItemCount})` }}
    </button>

    <!-- 로딩 상태: 스피너 대신 실제 카드와 같은 크기의 스켈레톤(2026-07-11 로딩 잭 개선).
         가운데 스피너 -> 카드 목록으로 확 바뀌는 레이아웃 점프("툭" 끊기는 느낌)를 없애고,
         로딩 중에도 최종 화면과 같은 골격을 미리 그려 전환을 매끄럽게 한다. -->
    <div v-if="isInitialLoading" class="space-y-4" role="status" aria-label="명식 목록 불러오는 중">
      <!-- 스켈레톤 위 스피너 칩: 골격만으로는 "로딩 중"이 약해서 도는 표시를 함께 준다(2026-07-11). -->
      <div class="flex justify-center">
        <span class="loading-status-chip inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold">
          <span class="loading-spinner-ring h-3.5 w-3.5 rounded-full border-2 animate-spin" aria-hidden="true"></span>
          명식 목록 불러오는 중
        </span>
      </div>
      <!-- 스켈레톤 골격은 실제 카드(일주 캐릭터 자리 + 텍스트 3줄 + 버튼)와 같은 배치를 미리 그린다. -->
      <div v-for="skeletonIndex in 3" :key="skeletonIndex" class="dotori-card animate-pulse">
        <div class="flex items-center justify-between gap-3">
          <div class="skeleton-bone-soft h-7 w-14 rounded-lg shrink-0"></div>
          <div class="flex-1 space-y-2.5">
            <div class="skeleton-bone-strong h-4 w-24 rounded-full"></div>
            <div class="skeleton-bone-soft h-3 w-44 rounded-full"></div>
            <div class="flex gap-1.5 pt-1">
              <div class="skeleton-bone-soft h-5 w-14 rounded-full"></div>
              <div class="skeleton-bone-soft h-5 w-14 rounded-full"></div>
              <div class="skeleton-bone-soft h-5 w-20 rounded-full"></div>
            </div>
          </div>
          <div class="skeleton-bone-strong h-9 w-20 rounded-full shrink-0"></div>
        </div>
      </div>
    </div>

    <!-- 에러 상태: 위험 신호는 원색 danger 대신 화(火) 오행 톤 글자로 준다. -->
    <div
      v-else-if="errorMessage"
      class="error-notice text-sm p-4 rounded-xl"
    >
      {{ errorMessage }}
    </div>

    <!-- 명식 없음 -->
    <div
      v-else-if="profiles.length === 0"
      class="text-center py-12 space-y-4"
    >
      <p class="empty-state-text">등록된 명식이 없습니다.</p>
      <NuxtLink
        to="/profiles/create"
        class="accent-link hover:underline text-sm font-bold"
      >
        첫 명식을 등록해보세요
      </NuxtLink>
    </div>

    <!-- 명식 카드 목록 (숨기지 않은 것만). 카드 마크업은 ProfileListCard 컴포넌트 참고. -->
    <div v-else class="space-y-4">
      <p v-if="visibleProfiles.length === 0" class="muted-notice-text text-center py-8 text-sm">
        표시할 명식이 없습니다. 위 살리기로 숨긴 명식을 되돌릴 수 있어요.
      </p>
      <!-- 검색 결과 없음(검색어가 있고 매칭이 0일 때) -->
      <p v-else-if="filteredProfiles.length === 0" class="muted-notice-text text-center py-8 text-sm">
        "{{ searchQuery }}" 이름에 해당하는 명식이 없습니다.
      </p>
      <ProfileListCard
        show-birth-info-chips
        compact-header
        highlight-purchase-target
        v-for="profile in filteredProfiles"
        :key="profile.sajuProfileId"
        :profile="profile"
        :saju-summary="sajuSummaries[profile.sajuProfileId] ?? null"
        :summary-status="summaryStatusByProfileId[profile.sajuProfileId] ?? 'loading'"
        :highlight-query="searchQuery"
        @set-representative="handleSetRepresentative"
        @toggle-hidden="handleToggleHidden"
        @delete="handleDelete"
        @edit="handleEdit"
        @retry-summary="handleRetrySummary"
      >
        <template #extra-actions><ProfileChartImageButton :profile="profile" /></template>
      </ProfileListCard>
    </div>

    <!-- 궁합 (2026-08-25 복원, 제목은 "궁합"). 명식 목록 아래에 이 계정이 등록한 궁합 쌍을 나열한다.
         여기서 들어가면 무료 화면(두 사람 카드 + 원국 + 점수)까지만 보이고, 구매한 풀이를
         자세히 보는 것은 구매한 목록의 몫이다(사주의 명식 등록 / 풀이 구매 분리와 같은 규칙).
         2026-08-22 에 "구매 서재 분리" 작업으로 이 자리를 비웠는데, 명식 리스트에서 궁합으로
         바로 가는 길이 함께 사라져 운영자가 되살리라 했다. 구매 여부와 무관한 열람 이력이므로
         구매 데이터(구매한 목록)는 여기서 읽지 않는다. -->
    <section v-if="!isRepresentativeSelectionMode && visibleCompatibilityHistory.length > 0" class="space-y-3 pt-2">
      <h2 class="section-title text-lg font-bold">궁합</h2>
      <ProfileCompatibilityHistoryCard
        v-for="historyItem in visibleCompatibilityHistory"
        :key="historyItem.compatibilityViewHistoryId"
        :history-item="historyItem"
        :person-a-summary="sajuSummaries[historyItem.personAProfileId] ?? null"
        :person-b-summary="sajuSummaries[historyItem.personBProfileId] ?? null"
        @toggle-hidden="handleToggleCompatibilityHistoryHidden"
      >
        <template #extra-actions><ProfileChartImageButton :snapshot-id="historyItem.compatibilitySnapshotId" /></template>
      </ProfileCompatibilityHistoryCard>
    </section>

    <!-- 숨긴 궁합. 숨긴 명식과 같은 "살리기" 토글 아래에서만 펼친다. -->
    <section v-if="showHiddenList && hiddenCompatibilityHistory.length > 0" class="space-y-3 pt-2">
      <h2 class="section-title text-lg font-bold">숨긴 궁합</h2>
      <ProfileHiddenCompatibilityCard
        v-for="historyItem in hiddenCompatibilityHistory"
        :key="historyItem.compatibilityViewHistoryId"
        :history-item="historyItem"
        @restore="handleToggleCompatibilityHistoryHidden"
      />
    </section>

    <!-- 공개용 발췌: 테스트 데이터 정리 UI 생략. -->
    <div v-if="showHiddenList && hiddenProfiles.length > 0" class="space-y-3 pt-2">
      <h2 class="section-title text-lg font-bold">숨긴 명식</h2>
      <ProfileHiddenListCard
        v-for="profile in hiddenProfiles"
        :key="profile.sajuProfileId"
        :profile="profile"
        @restore="handleToggleHidden"
      />
    </div>
    </template>

  </ProfileWorkspace>
</template>

<script setup lang="ts">
import ProfileSortToggle from "~/components/profile/ProfileSortToggle.vue";
import ProfileWorkspace from "~/components/profile/ProfileWorkspace.vue";
import { useRepresentativeProfile } from "@/composables/profile/useRepresentativeProfile";
// ============================================================
// 명식 목록 페이지
// 로그인 필수. 등록된 명식을 카드 형태로 나열한다.
// 카드 마크업은 시각 섹션 단위로 @/components/profile/ 하위 컴포넌트로
// 분리했다. API 호출 / 라우팅 / 상태 소유는 이 페이지가 담당하고,
// 하위 컴포넌트는 props 로 받아 그리고 emit 으로만 올린다.
// - ProfileListCard: 메인 목록의 명식 카드
// - ProfileHiddenListCard: "숨긴 명식" 섹션의 카드
// ============================================================
import { ref, computed, onMounted, onActivated, onDeactivated, onBeforeUnmount } from "vue";
import RepresentativeProfileSelector from "@/components/profile/RepresentativeProfileSelector.vue";
import ProfileListCard from "@/components/profile/ProfileListCard.vue";
import ProfileChartImageButton from "@/components/profile/ProfileChartImageButton.vue";
import ProfileHiddenListCard from "@/components/profile/ProfileHiddenListCard.vue";
import ProfileCompatibilityHistoryCard from "@/components/profile/ProfileCompatibilityHistoryCard.vue";
import ProfileHiddenCompatibilityCard from "@/components/profile/ProfileHiddenCompatibilityCard.vue";
import {
  compatibilityHistoryDisplayItem,
  profileSearchableTexts,
} from "@/utils/profile/profileListPresentation";
import { useProfile } from "@/composables/profile/useProfile";
import type { ProfileResponse } from "@/types/profile";
// 신강신약 등급 라벨(극약~극왕 6단계)은 도토리 카피 카탈로그가 단일 원천이다(2026-07-18 리스킨).
// 구 표기(극신약/신약/신강 등, useSajuLabelLookup)는 이 화면에서 더 쓰지 않는다.
import { useConfirm } from "@/composables/useConfirm";
import { useCompatibilityViewHistory, type CompatibilityViewHistoryItem } from "@/composables/compatibility/useCompatibilityViewHistory";
import { useWebPushNotifications } from "@/composables/notifications/useWebPushNotifications";
import { useProfileSummaryLoading } from "@/composables/profile/useProfileSummaryLoading";
import { captureAuthSession } from "@/utils/authSessionOwner";
import { useAuthStore } from "@/stores/useAuthStore";

// keepalive: 상세를 봤다가 뒤로 왔을 때 컴포넌트를 파괴하지 않고 그대로 되붙인다(2026-08-05).
// 실측(파괴-재생성이던 시절): 복귀마다 API 3+N건 재발사, 스켈레톤 0.4초 재노출,
// 검색어 / 정렬 / 스크롤 전부 리셋. keepalive 로 이 전부가 0이 된다.
// 신선도는 아래 onActivated 의 조용한 재검증이 맡는다.
//
// 주의 - 이 옵션은 목록 성격 페이지 전용이다. 다른 페이지에 함부로 붙이지 않는다:
// - /chat: onBeforeUnmount 의 스크롤 잠금 해제가 안 불려 2026-08-02 버그가 부활한다
// - 상세 페이지: 1회성 플래그(hasTrackedSajuView 등)가 리셋되지 않아 통계가 샌다
// - 결제 성공/실패: 매번 새로 마운트되는 것을 전제한 화면이다
definePageMeta({ middleware: "auth", keepalive: true });

const { fetchMyProfiles, deleteProfile, setRepresentative, fetchChartSummaries, toggleHidden } = useProfile();
const route = useRoute();
const router = useRouter();
const { loadRepresentativeProfile } = useRepresentativeProfile();
// 헤더 스왑은 교체 전용 화면을 열고, 완료 뒤 redirect 로 원래 화면에 돌아간다.
const isRepresentativeSelectionMode = computed(() => route.query.selectRepresentative === "1");
// 확인과 알림 모두 공통 다이얼로그를 쓴다. 예전에는 확인만 공통이고 실패 알림은 브라우저
// alert 이라, 잘못된 순간에만 화면이 남의 것처럼 보였다(2026-08-05).
const { confirm, notify } = useConfirm();
const { fetchMyViewHistory, toggleViewHistoryHidden } = useCompatibilityViewHistory();
const pushNotifications = useWebPushNotifications();

const profiles = ref<ProfileResponse[]>([]);
// 이 계정이 본 궁합 쌍(열람 이력). 구매 여부와 무관하며 "궁합" 섹션의 원천이다.
// 명식·저장 요약과 함께 조회하고 첫 화면에서 같이 공개한다.
const compatibilityHistory = ref<CompatibilityViewHistoryItem[]>([]);
// 첫 진입 게이트. true(스켈레톤) -> false(완성 화면) 로 한 번만 바뀐다.
// 되돌리지 않는 것이 이 화면의 규칙이다. 예전에는 loadProfiles 안에서 먼저 false 로 풀고
// onMounted 가 다시 true 로 되돌렸는데, 궁합 이력 조회가 명식 목록보다 늦게 끝나면
// 그 사이에 브라우저가 실제로 한 번 그린다. 목록이 떴다가 스켈레톤으로 되돌아가고
// 다시 목록이 뜨는 깜빡임이 여기서 나왔다(2026-08-05).
const isInitialLoading = ref(true);
const errorMessage = ref<string | null>(null);

// 메인 목록에는 숨기지 않은 명식만 노출(숨김 = 삭제가 아니라 가리기, 되돌릴 수 있음).
const visibleProfiles = computed(() => profiles.value.filter((profile) => !profile.isHidden));

// 이 화면이 아직 살아 있고 같은 로그인 세션인지. 늦게 온 응답은 이 판정으로 버린다.
const summarySession = captureAuthSession(useAuthStore());
let summaryDisposed = false;

// 프로필별 사주 요약(일주 / 신강신약 / 용신)과 카드별 로딩 상태, 35초 감시 타이머,
// 놓친 계산 완료 푸시 복구는 useProfileSummaryLoading 이 맡는다.
const {
  sajuSummaries,
  summaryStatusByProfileId,
  loadSajuSummaries,
  missingVisibleProfileIds,
  initializeSummaryStatuses,
  markStillMissingSummariesUnavailable,
  startSummaryLoadingWatchdog,
  clearSummaryWatchdogs,
  handleRetrySummary,
  scheduleSummaryRefreshFromPush,
  disposeSummaryPushRefresh,
} = useProfileSummaryLoading({
  visibleProfiles,
  fetchChartSummaries,
  isActive: () => !summaryDisposed && summarySession.isCurrent(),
});

// 검색어(페이지 최상단 검색바). 부분 일치 필터 + 카드에서 매칭 글자 하이라이트에 쓴다.
// 검색 대상: 이름 + 사주 요약(일주 한자/한글, 신강신약 라벨, 용신 오행·십성).
// 예: "이" -> 이상준/이유진, "을해"·"乙亥" -> 일주 을해, "화" -> 용신 화(火), "신강" -> 신강 등급.
const searchQuery = ref<string>("");

// 정렬(우측 상단 토글): 등록순 / ㄱㄴㄷ순 + 방향(오름차순 / 내림차순, 셰브론 아이콘으로 표시).
// 같은 버튼을 다시 누르면 방향이 뒤집힌다. 대표 명식은 정렬과 무관하게 항상 맨 위 고정.
const sortMode = ref<"REGISTERED" | "NAME">("REGISTERED");
// 기본은 등록일 내림차순(최근 등록이 위). 구매한 목록의 구매일 내림차순과 같은 방향이다(2026-08-25 운영자 지정).
const sortDirection = ref<"asc" | "desc">("desc");

// 정렬 버튼 클릭: 비활성 버튼이면 그 기준으로 전환(오름차순 시작), 활성 버튼이면 방향만 뒤집는다.
function handleSortClick(mode: "REGISTERED" | "NAME"): void {
  if (sortMode.value === mode) {
    sortDirection.value = sortDirection.value === "asc" ? "desc" : "asc";
  } else {
    sortMode.value = mode;
    sortDirection.value = "asc";
  }
}

// 검색어 부분 일치로 거른 뒤 정렬한 표시 목록. 공백만 있으면 전체를 보여준다.
const filteredProfiles = computed(() => {
  const query = searchQuery.value.trim();
  const matched = query === ""
    ? [...visibleProfiles.value]
    : visibleProfiles.value.filter((profile) =>
        profileSearchableTexts(profile, sajuSummaries.value[profile.sajuProfileId])
          .some((text) => text.includes(query)));
  const directionSign = sortDirection.value === "asc" ? 1 : -1;
  if (sortMode.value === "NAME") {
    matched.sort((left, right) => directionSign * left.name.localeCompare(right.name, "ko"));
  } else {
    // 등록순: 오름차순 = 먼저 등록한 명식이 위.
    matched.sort((left, right) => directionSign * left.createdAt.localeCompare(right.createdAt));
  }
  // 대표 명식은 정렬과 무관하게 항상 맨 위에 고정한다(안정 정렬이라 나머지 순서는 유지).
  matched.sort((left, right) => Number(right.isRepresentative) - Number(left.isRepresentative));
  return matched;
});
// 숨긴 명식. 맨 위 "살리기" 버튼으로 펼쳐 개별 복원한다.
const hiddenProfiles = computed(() => profiles.value.filter((profile) => profile.isHidden));
// 대표 명식 교체 후보: 현재 대표가 맨 위, 나머지는 등록일 내림차순(명식 리스트 기본 정렬과 같은 방향).
const representativeCandidates = computed(() => [...visibleProfiles.value].sort(
  (left, right) => Number(right.isRepresentative) - Number(left.isRepresentative)
    || right.createdAt.localeCompare(left.createdAt)
));
const switchingRepresentativeProfileId = ref<number | null>(null);
// 숨긴 명식 / 숨긴 궁합 목록(복원용) 펼침 여부. 하나의 토글이 두 섹션을 함께 연다.
const showHiddenList = ref(false);

// 궁합 목록은 등록(처음 만든) 시각 내림차순으로 고정한다. 서버 응답은 updatedAt 순이라 결과를 열어 볼
// 때마다 그 궁합이 맨 위로 튀어 올랐다(운영자 지적 2026-08-25). 열람은 순서를 바꾸지 않는다.
const visibleCompatibilityHistory = computed(() => compatibilityHistory.value
  .filter((history) => !history.isHidden)
  .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
  .map(compatibilityHistoryDisplayItem));
const hiddenCompatibilityHistory = computed(() => compatibilityHistory.value
  .filter((history) => history.isHidden)
  .map(compatibilityHistoryDisplayItem));
// "살리기 (N)" 의 N. 숨긴 명식과 숨긴 궁합을 합친 수.
const hiddenItemCount = computed<number>(() => hiddenProfiles.value.length + hiddenCompatibilityHistory.value.length);

// 첫 화면은 독립 조회를 묶되 600ms 뒤에는 준비된 내용부터 공개한다.
let initialRevealTimer: ReturnType<typeof setTimeout> | undefined;
onDeactivated(() => { disposeSummaryPushRefresh(); clearSummaryWatchdogs(); });

onMounted(async () => {
  const publishInitial = () => {
    if (!summaryDisposed && summarySession.isCurrent()) isInitialLoading.value = false;
  };
  initialRevealTimer = setTimeout(publishInitial, 600);
  try {
    await Promise.all([
      loadProfiles(), loadSajuSummaries(),
      isRepresentativeSelectionMode.value ? Promise.resolve() : loadCompatibilityHistory(),
    ]);
    if (summaryDisposed || !summarySession.isCurrent()) return;
    initializeSummaryStatuses();
    if (isRepresentativeSelectionMode.value) markStillMissingSummariesUnavailable();
    else startSummaryLoadingWatchdog();
  } finally {
    clearTimeout(initialRevealTimer);
    publishInitial();
  }
});

// 푸시는 즉시 갱신하고, 유실/미구독은 미완료 카드에 한정한 재조회로 복구한다.
const releaseCalculationPush = pushNotifications.subscribeResourceChanged((event) => {
  if (event.resourceType === "SAJU_CALCULATION" && missingVisibleProfileIds().includes(event.resourceId)) {
    scheduleSummaryRefreshFromPush();
  }
}, () => { if (missingVisibleProfileIds().length) scheduleSummaryRefreshFromPush(); });
onBeforeUnmount(() => {
  summaryDisposed = true;
  clearTimeout(initialRevealTimer);
  clearSummaryWatchdogs();
  releaseCalculationPush();
  disposeSummaryPushRefresh();
});

// 최초 활성화는 onMounted 와 함께 오므로 건너뛰고, 복귀부터 재검증한다.
let hasCompletedFirstActivation = false;
onActivated(() => {
  if (!hasCompletedFirstActivation) {
    hasCompletedFirstActivation = true;
    return;
  }
  void refreshQuietlyAfterReturn();
  startSummaryLoadingWatchdog();
});
/**
 * 목적:
 * keepalive 로 살아 돌아온 화면을 즉시 보여주면서, 뒤에서 목록을 다시 받아 다르면 반영한다.
 *
 * 규칙(깜빡임 재발 방지):
 * - 로딩 게이트(isInitialLoading)를 절대 건드리지 않는다. 보이던 목록 위에서 조용히 갱신한다.
 * - 실패는 화면을 건드리지 않는다. 보던 목록이 에러 화면으로 바뀌는 것이 낡은 목록보다 나쁘다.
 *   다음 복귀에서 다시 시도된다.
 * - 요약은 바뀐 명식이 하나라도 있을 때만 다시 받는다. 예전에는 명식마다 전체 계산을 부르는
 *   구조라 "바뀐 것만" 고르는 것이 필수였는데, 지금은 요약 전건이 요청 1회라 판정만 남겨 두고
 *   받을 때는 통째로 받는다(명식별 부분 갱신을 유지하면 삭제된 명식의 낡은 카드가 남는다).
 */
async function refreshQuietlyAfterReturn(): Promise<void> {
  // 갱신 전 행 스냅샷. 어떤 명식이 바뀌었는지 행 단위 문자열 비교로 판정한다.
  const previousRowJsonByProfileId = new Map(
    profiles.value.map((profile) => [profile.sajuProfileId, JSON.stringify(profile)])
  );

  const profilesResponse = await fetchMyProfiles();
  if (!profilesResponse.success || !profilesResponse.data) {
    return;
  }

  // 새로 생겼거나(요약 없음) 행이 바뀐(수정 / 복원 등) 명식이 하나라도 있으면 요약을 다시 받는다.
  const hasProfileNeedingSummary = profilesResponse.data.some(
    (profile) =>
      !profile.isHidden &&
      (sajuSummaries.value[profile.sajuProfileId] === undefined ||
        previousRowJsonByProfileId.get(profile.sajuProfileId) !== JSON.stringify(profile))
  );
  await Promise.all([
    isRepresentativeSelectionMode.value ? Promise.resolve() : loadCompatibilityHistory(),
    hasProfileNeedingSummary ? loadSajuSummaries() : Promise.resolve(),
  ]);
  if (summaryDisposed || !summarySession.isCurrent()) return;
  profiles.value = profilesResponse.data;
}

/**
 * 목적:
 * 명식 목록을 받아 화면 상태에 채운다.
 *
 * 반환:
 * - 없음. 결과는 profiles / errorMessage 에 담는다.
 *
 * 재사용:
 * - 첫 진입(onMounted)
 * - 삭제 / 숨김 / 대표 지정 뒤의 갱신
 *
 * 주의:
 * - 이 함수는 로딩 게이트(isInitialLoading)를 건드리지 않는다.
 *   게이트는 첫 진입 흐름(onMounted)만 소유한다. 갱신 호출이 게이트를 다시 켜면
 *   이미 보고 있던 목록이 스켈레톤으로 되돌아가는 깜빡임이 생긴다.
 */
async function loadProfiles(): Promise<void> {
  errorMessage.value = null;

  const response = await fetchMyProfiles();
  if (summaryDisposed || !summarySession.isCurrent()) return;

  if (response.success && response.data) {
    profiles.value = response.data;
  } else {
    errorMessage.value =
      response.error?.message || "명식 목록을 불러오지 못했습니다.";
  }
}

/**
 * 목적:
 * 이 계정의 궁합 열람 이력을 받아 compatibilityHistory 에 채운다.
 *
 * 반환:
 * - 없음. 실패하면 보던 목록을 그대로 둔다(이력은 부가 정보라 에러 화면으로 바꾸지 않는다).
 */
async function loadCompatibilityHistory(): Promise<void> {
  const response = await fetchMyViewHistory();
  if (summaryDisposed || !summarySession.isCurrent()) return;
  if (response.success && response.data) {
    compatibilityHistory.value = response.data;
  }
}

// "수정": 명식 등록 화면을 수정 모드(?edit=id)로 연다(통변 없는 명식만 — 카드가 노출 조건을 가진다).
function handleEdit(sajuProfileId: number): void {
  navigateTo(`/profiles/create?edit=${sajuProfileId}`);
}

async function handleDelete(sajuProfileId: number, profileName: string): Promise<void> {
  const deleteConfirmed = await confirm(`"${profileName}" 명식을 삭제하시겠습니까?`);
  if (!deleteConfirmed) {
    return;
  }

  const response = await deleteProfile(sajuProfileId);

  if (response.success) {
    // 명식 삭제는 해당 명식이 포함된 궁합 이력도 함께 정리된다.
    // 프로필만 다시 읽으면 같은 화면에 "(삭제된 명식)" 궁합 카드가 잠시 남는다.
    await Promise.all([loadProfiles(), loadCompatibilityHistory()]);
  } else {
    void notify(response.error?.message || "삭제에 실패했습니다.");
  }
}
// 공개용 발췌: 테스트 데이터 정리 이벤트 처리 생략.


// 대표(본인) 명식 설정. 등록 시뿐 아니라 목록에서 언제든 다시 지정할 수 있다.
// 기존 대표는 백엔드가 자동 해제한다.
async function handleSetRepresentative(sajuProfileId: number): Promise<void> {
  if (switchingRepresentativeProfileId.value !== null) return;
  const selectedProfile = profiles.value.find((profile) => profile.sajuProfileId === sajuProfileId);
  if (!selectedProfile || selectedProfile.isRepresentative) return;
  const approved = await confirm(
    `${selectedProfile.name}님의 사주로\n풀이해 드려요.`,
    { heading: "홈에서 운세를 구매하면", confirmText: `${selectedProfile.name}님으로 바꾸기` },
  );
  if (!approved) return;
  switchingRepresentativeProfileId.value = sajuProfileId;
  try {
    const response = await setRepresentative(sajuProfileId);

    if (response.success) {
      await loadProfiles();
      await loadRepresentativeProfile(true);
      if (isRepresentativeSelectionMode.value) {
        const redirectCandidate = typeof route.query.redirect === "string"
          ? route.query.redirect
          : "";
        const redirect = redirectCandidate.startsWith("/") && !redirectCandidate.startsWith("//")
          ? redirectCandidate
          : "/";
        // 선택 전용 화면은 상세 명식 진입점이 아니다. 기존 상세 경로의 profileId 를
        // 새 대표 명식으로 치환하지 않고, 사용자가 보고 있던 화면 그대로 돌아간다.
        await router.replace(redirect);
      }
    } else {
      void notify(response.error?.message || "대표 설정에 실패했습니다.");
    }
  } finally {
    switchingRepresentativeProfileId.value = null;
  }
}

// 숨기기 / 살리기 토글. 통변이 있어 삭제 못 하는 명식도 숨김은 가능하다.
async function handleToggleHidden(sajuProfileId: number): Promise<void> {
  const response = await toggleHidden(sajuProfileId);

  if (response.success) {
    await loadProfiles();
    // 복원(살리기) 시 다시 보이게 된 명식의 요약도 채운다(이미 계산된 건 캐시).
    void loadSajuSummaries();
  } else {
    void notify(response.error?.message || "숨김 상태 변경에 실패했습니다.");
  }
}

/**
 * 목적:
 * 궁합 열람 이력 1건의 숨김 상태를 뒤집는다(숨기기 / 살리기 공용).
 */
async function handleToggleCompatibilityHistoryHidden(compatibilityViewHistoryId: number): Promise<void> {
  const response = await toggleViewHistoryHidden(compatibilityViewHistoryId);
  if (response.success) {
    await loadCompatibilityHistory();
  } else {
    void notify(response.error?.message || "궁합 기록 상태를 변경하지 못했습니다.");
  }
}
// 공개용 발췌: 테스트 데이터 정리 이벤트 처리 생략.


</script>

<style scoped>
.purchase-person-navigation {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  margin-top: -12px;
  text-align: right;
}
.purchase-person-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  color: var(--dotori-brand-brown);
  font-size: 14px;
  font-weight: 700;
  text-decoration: none;
}
.purchase-person-link:hover {
  color: var(--dotori-brand-brown-deep);
}
.purchase-person-link svg {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}
/* ============================================================
   도토리 톤 스타일(2026-07-18 리스킨). 색은 전역 토큰(tailwind.css :root 의
   --dotori-*)만 쓴다. 레이아웃/간격은 템플릿의 Tailwind 유틸리티가 담당하고,
   여기서는 면/선/글자색만 정의한다. 카드 내부 스타일은 각 카드 컴포넌트의
   scoped CSS 가 갖는다(스코프 격리라 페이지에서 내려가지 않는다).
   ============================================================ */

/* 제목/섹션 제목 글자색. */
.page-title,
.section-title {
  color: var(--dotori-text-primary);
}

/* 검색 인풋: 흰 면 + 탄 라인, 포커스 시 브랜드 브라운 라인(파랑 포커스 링 제거). */
.dotori-search-input {
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-line-tan);
  color: var(--dotori-text-primary);
}
.dotori-search-input::placeholder {
  color: var(--dotori-text-muted);
}
.dotori-search-input:focus {
  outline: none;
  border-color: var(--dotori-brand-brown);
  box-shadow: 0 0 0 1px var(--dotori-brand-brown);
}
.search-icon {
  color: var(--dotori-text-muted);
}
.search-clear-button {
  color: var(--dotori-text-muted);
}
.search-clear-button:hover {
  color: var(--dotori-text-primary);
}

/* 새 명식 추가는 예전 주 버튼처럼 도토리 브라운 면으로 강조한다. */
.brand-pill-button {
  background: var(--dotori-brand-brown);
  color: var(--dotori-text-on-brand);
}
.brand-pill-button:hover {
  background: var(--dotori-brand-brown-deep);
}
/* 복원한 궁합 등록: 주 버튼과 경쟁하지 않는 브랜드 테두리형. */
.brand-outline-pill-button {
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-brand-brown);
  color: var(--dotori-brand-brown);
}
.brand-outline-pill-button:hover {
  background: var(--dotori-surface-warm-tint);
  color: var(--dotori-brand-brown-deep);
}
/* 중립 보조 버튼(살리기 토글): 강한 탄 라인 테두리형. */
.outline-pill-button {
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-line-tan-strong);
  color: var(--dotori-text-secondary);
}
.outline-pill-button:hover {
  background: var(--dotori-surface-warm-tint);
  color: var(--dotori-text-primary);
}

/* 로딩 스피너 칩 + 링(회색/파랑 대신 탄 라인 + 브랜드 브라운). */
.loading-status-chip {
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-line-tan);
  color: var(--dotori-text-muted);
}
.loading-spinner-ring {
  border-color: var(--dotori-line-tan);
  border-top-color: var(--dotori-brand-brown);
}

/* 스켈레톤 카드: 실제 카드와 같은 규격(흰 면 + 탄 라인 + 16px 라운드). */
.dotori-card {
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-line-tan);
  border-radius: var(--dotori-radius-card);
  padding: 18px 16px;
}
/* 스켈레톤 뼈대: 회색 대신 웜 톤 2단계(진한 뼈대=탄 라인색 / 옅은 뼈대=허니면). */
.skeleton-bone-strong {
  background: var(--dotori-line-tan);
}
.skeleton-bone-soft {
  background: var(--dotori-surface-honey);
}

/* 에러 상자: 웜 틴트 면 + 강한 탄 라인 + 화(火) 오행 톤 글자(원색 danger 대체). */
.error-notice {
  background: var(--dotori-surface-warm-tint);
  border: 1px solid var(--dotori-line-tan-strong);
  color: var(--dotori-element-fire);
}

/* 비어 있음/안내 문구. */
.empty-state-text {
  color: var(--dotori-text-secondary);
}
.muted-notice-text {
  color: var(--dotori-text-muted);
}
/* 강조 링크(첫 명식 등록 유도): 주황 강조(도토리 액센트). */
.accent-link {
  color: var(--dotori-accent-orange);
}

</style>
