import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from "vue";
import { useHomeMenu, type HomeMenuItem } from "@/composables/content/useHomeMenu";
import { useInterpretation } from "@/composables/interpretation/useInterpretation";
import { useRepresentativeProfile } from "@/composables/profile/useRepresentativeProfile";
import { useAuthStore } from "@/stores/useAuthStore";
import type { SajuProductAccessResponse } from "@/types/interpretation";
import { captureAuthSession } from "@/utils/authSessionOwner";

/** 홈을 복원할 때 문서/스크롤은 유지하고 대표 명식의 구매 상태만 다시 확인한다. */
export function useHomeProductAccess() {
  const authStore = useAuthStore();
  const { fetchHomeMenuResult } = useHomeMenu();
  const { fetchProductAccessBatch } = useInterpretation();
  const { representativeProfile, refreshRepresentativeProfile } = useRepresentativeProfile();
  const homeMenuItems = ref<HomeMenuItem[] | null>([]);
  const productAccessStatusByProductId = ref<Record<number, SajuProductAccessResponse["status"]>>(
    {}
  );
  const profileKey = computed(() => JSON.stringify(representativeProfile.value));
  let active = false;
  let refreshRevision = 0;
  let accessRevision = 0;
  let refreshing = false;
  let pendingMenuItems: HomeMenuItem[] | null | undefined;

  async function refreshAccess(
    menuItems = homeMenuItems.value,
    publishMenu = false
  ): Promise<void> {
    const request = ++accessRevision;
    const owner = captureAuthSession(authStore);
    const profile = representativeProfile.value;
    const startedProfileKey = profileKey.value;
    const productIds = [
      ...new Set(
        (menuItems ?? [])
          .filter((item) => item.templateType === "sajuReading" && item.targetProductId !== null)
          .map((item) => item.targetProductId as number)
      ),
    ];
    if (!active) return;
    if (!authStore.isLoggedIn || !profile || !productIds.length) {
      productAccessStatusByProductId.value = {};
      if (publishMenu) {
        homeMenuItems.value = menuItems;
        pendingMenuItems = undefined;
      }
      return;
    }
    const response = await fetchProductAccessBatch(profile.sajuProfileId, productIds);
    if (
      !active ||
      request !== accessRevision ||
      !owner.isCurrent() ||
      startedProfileKey !== profileKey.value
    )
      return;
    if (response.success && response.data) {
      productAccessStatusByProductId.value = Object.fromEntries(
        Object.entries(response.data).map(([productId, access]) => [
          Number(productId),
          access.status,
        ])
      );
    } else if (publishMenu) {
      productAccessStatusByProductId.value = {};
    }
    if (publishMenu) {
      homeMenuItems.value = menuItems;
      pendingMenuItems = undefined;
    }
  }

  async function refresh(): Promise<void> {
    const request = ++refreshRevision;
    const owner = captureAuthSession(authStore);
    // 복귀 전에 시작된 구매 조회가 더 늦게 끝나도 새 조회를 덮을 수 없다.
    accessRevision += 1;
    refreshing = true;
    try {
      const [menuItems] = await Promise.all([
        fetchHomeMenuResult(),
        authStore.isLoggedIn ? refreshRepresentativeProfile() : Promise.resolve(null),
      ]);
      if (!active || request !== refreshRevision || !owner.isCurrent()) return;
      pendingMenuItems = menuItems;
      refreshing = false;
      await refreshAccess(menuItems, true);
    } finally {
      if (request === refreshRevision) refreshing = false;
    }
  }

  function resume() {
    if (active) return; // KeepAlive의 첫 mounted/activated는 한 번만 조회한다.
    active = true;
    void refresh();
  }
  function pause() {
    active = false;
    refreshRevision += 1;
    accessRevision += 1;
    refreshing = false;
    pendingMenuItems = undefined;
  }
  function onPageShow(event: PageTransitionEvent) {
    // 문서 BFCache 복원은 Vue mounted가 다시 실행되지 않는다.
    if (event.persisted && active) void refresh();
  }

  watch(
    profileKey,
    () => {
      accessRevision += 1;
      productAccessStatusByProductId.value = {};
      if (active && !refreshing)
        void refreshAccess(
          pendingMenuItems === undefined ? homeMenuItems.value : pendingMenuItems,
          pendingMenuItems !== undefined
        );
    },
    { flush: "sync" }
  );
  watch(
    () => [authStore.userId, authStore.sessionRevision],
    () => {
      productAccessStatusByProductId.value = {};
      if (active) void refresh();
    },
    { flush: "sync" }
  );
  onMounted(() => {
    window.addEventListener("pageshow", onPageShow);
    resume();
  });
  onActivated(resume);
  onDeactivated(pause);
  onBeforeUnmount(() => {
    pause();
    window.removeEventListener("pageshow", onPageShow);
  });
  return { homeMenuItems, productAccessStatusByProductId };
}
