// ============================================================
// 명식 목록(pages/profiles/index.vue)의 사주 요약 카드 로딩 상태
//
// 프로필별 사주 요약(일주 / 신강신약 / 용신)을 받아 두고, 카드마다 loading / ready / unavailable
// 상태를 관리한다. 계산이 오래 걸리는 카드는 35초 감시 타이머가 unavailable 로 바꾸고,
// 놓친 계산 완료 푸시는 usePendingSummaryRecovery 가 짧은 재조회로 메운다.
//
// 페이지에서 그대로 옮겼다. 수명주기 연결(onMounted / onDeactivated / onBeforeUnmount 에서
// 무엇을 언제 부를지)은 페이지에 남긴다. 페이지가 세션·폐기 판정(isActive)을 소유하기 때문이다.
//
// 주의: usePendingSummaryRecovery 가 onMounted / onActivated / onDeactivated / onBeforeUnmount 와
// watch 를 등록한다. 페이지 setup 안에서, 원래 그 컴포저블을 만들던 순서대로 부른다.
// ============================================================
import { ref, type ComputedRef } from "vue";
import { usePendingSummaryRecovery } from "@/composables/profile/usePendingSummaryRecovery";
import type { ChartSummaryCardResponse, ProfileResponse } from "@/types/profile";
import { profileSajuSummaryFromCard, type ProfileSajuSummary } from "@/utils/profile/profileCardDisplayHelpers";
import { createDebouncedTrailingTask } from "@/utils/trailingTask";

export type SummaryLoadStatus = "loading" | "ready" | "unavailable";

// 신규 명식 계산은 별도 워커에서 처리된다. 10초 만에 실패처럼 바꾸면 정상 계산 중인 첫 명식도
// 수동 재시도가 필요한 것처럼 보여 35초 동안은 자동 갱신 상태를 유지한다.
export const SUMMARY_LOADING_WATCHDOG_MS = 35_000;

interface ChartSummariesResponse {
  success: boolean;
  data?: ChartSummaryCardResponse[] | null;
}

export interface ProfileSummaryLoadingOptions {
  /** 메인 목록에 보이는(숨기지 않은) 명식. */
  visibleProfiles: ComputedRef<ProfileResponse[]>;
  /** 내 명식 전건의 요약을 한 번에 받는 요청. */
  fetchChartSummaries: () => Promise<ChartSummariesResponse>;
  /** 페이지가 아직 살아 있고 같은 로그인 세션인지. false 면 응답을 버린다. */
  isActive: () => boolean;
}

export function useProfileSummaryLoading(options: ProfileSummaryLoadingOptions) {
  const { visibleProfiles, fetchChartSummaries, isActive } = options;

  // 프로필별 사주 요약. 계산된 프로필만 채워지고 카드에 점진적으로 표시된다.
  // 키는 sajuProfileId. 값 없음 = 아직 미계산 / 조회 실패.
  // 타입 정의는 카드 컴포넌트와 공유하도록 profileCardDisplayHelpers 에 있다.
  const sajuSummaries = ref<Record<number, ProfileSajuSummary>>({});
  const summaryStatusByProfileId = ref<Record<number, SummaryLoadStatus>>({});

  let summaryRequestRevision = 0;
  const summaryWatchdogs = new Set<ReturnType<typeof setTimeout>>();

  function clearSummaryWatchdogs(): void {
    summaryWatchdogs.forEach(clearTimeout);
    summaryWatchdogs.clear();
  }

  /**
   * 서버가 준 요약 카드 1건을 화면 표시용 값으로 바꿔 sajuSummaries 에 채운다.
   * 도토리 리스킨(2026-07-18): 색상 클래스 대신 등급/일주 key 를 내려보내고,
   * 카드가 도토리 토큰 scoped CSS 와 픽셀 스프라이트로 표시를 결정한다.
   */
  function applyChartSummaryCard(card: ChartSummaryCardResponse): void {
    sajuSummaries.value[card.sajuProfileId] = profileSajuSummaryFromCard(card);
    summaryStatusByProfileId.value[card.sajuProfileId] = "ready";
  }

  /**
   * 내 명식 전건의 사주 요약을 한 번에 받아 sajuSummaries 에 채운다.
   * 실패는 조용히 둔다(요약 없는 카드는 배지 없이 그려진다).
   *
   * 왜 명식마다 부르지 않는가:
   * - 예전에는 명식 1건당 POST /api/saju/{id}/calculate 를 병렬로 호출했다. 그 응답은 원국
   *   전체(명식당 약 2.58MB)라, 명식 100건이면 목록에 들어갈 때마다 약 258MB 를 받아 카드에
   *   쓰는 100바이트 미만을 꺼내 썼다. 백엔드 캐시도 꺼져 있어 매 진입마다 전체 계산 100회가
   *   실제로 돌았고, 목록 로딩이 그 계산을 전부 기다렸다.
   * - 지금은 저장된 요약 스냅샷을 읽는 요청 1회로 끝난다. 계산기 호출은 없다.
   */
  async function loadSajuSummaries(): Promise<void> {
    if (!isActive()) return;
    const revision = ++summaryRequestRevision;
    const response = await fetchChartSummaries();
    if (!isActive() || revision !== summaryRequestRevision) return;
    if (!response.success || !response.data) return;
    response.data.forEach(applyChartSummaryCard);
  }

  function missingVisibleProfileIds(): number[] {
    return visibleProfiles.value
      .filter((profile) => !sajuSummaries.value[profile.sajuProfileId])
      .map((profile) => profile.sajuProfileId);
  }

  function initializeSummaryStatuses(): void {
    const next = { ...summaryStatusByProfileId.value };
    visibleProfiles.value.forEach((profile) => {
      next[profile.sajuProfileId] = sajuSummaries.value[profile.sajuProfileId]
        ? "ready"
        : "loading";
    });
    summaryStatusByProfileId.value = next;
  }

  function markStillMissingSummariesUnavailable(profileIds = missingVisibleProfileIds()): void {
    const next = { ...summaryStatusByProfileId.value };
    profileIds.forEach((profileId) => {
      if (!sajuSummaries.value[profileId]) next[profileId] = "unavailable";
    });
    summaryStatusByProfileId.value = next;
  }

  function startSummaryLoadingWatchdog(profileIds?: number[]): void {
    const timer = setTimeout(() => {
      summaryWatchdogs.delete(timer);
      markStillMissingSummariesUnavailable(profileIds);
    }, SUMMARY_LOADING_WATCHDOG_MS);
    summaryWatchdogs.add(timer);
  }

  const summaryRecovery = usePendingSummaryRecovery(missingVisibleProfileIds, loadSajuSummaries);

  // 완료 푸시 burst는 한 번으로 합치고, 조회 중 추가 완료는 후속 한 번으로 보존한다.
  const summaryPushRefresh = createDebouncedTrailingTask(loadSajuSummaries, 100);

  function handleRetrySummary(sajuProfileId: number): void {
    summaryRecovery.restart();
    summaryStatusByProfileId.value = {
      ...summaryStatusByProfileId.value,
      [sajuProfileId]: "loading",
    };
    startSummaryLoadingWatchdog([sajuProfileId]);
    void loadSajuSummaries();
  }

  return {
    sajuSummaries,
    summaryStatusByProfileId,
    loadSajuSummaries,
    missingVisibleProfileIds,
    initializeSummaryStatuses,
    markStillMissingSummariesUnavailable,
    startSummaryLoadingWatchdog,
    clearSummaryWatchdogs,
    handleRetrySummary,
    scheduleSummaryRefreshFromPush: summaryPushRefresh.schedule,
    disposeSummaryPushRefresh: summaryPushRefresh.dispose,
  };
}
