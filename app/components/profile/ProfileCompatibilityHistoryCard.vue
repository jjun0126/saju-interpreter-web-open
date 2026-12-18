<template>
  <!-- 궁합 카드 1장(도토리 톤). 명식 리스트의 명식 카드(ProfileListCard)와 같은 짜임:
       [왼쪽 캐릭터 자리] [이름 + 관계 배지 / 요약 칩] [궁합 보기 + 더보기]
       2026-08-25 운영자 지정: 위 명식 카드와 똑같이 맞추고 조회 날짜는 뺀다.
       종전에는 카드 전체가 링크이고 오른쪽에 조회 시각 + 숨기기 글자 단추가 있었다. -->
  <div class="dotori-card compatibility-history-card">
    <div class="compatibility-card-main-row">
      <CompatibilityPairListSummary
        class="flex-1 min-w-0"
        :relationship-label="historyItem.relationshipLabel"
        :persons="pairPersons"
      />

      <!-- 액션: 명식 카드의 [명식 보기] + [•••] 와 같은 두 개. 나머지 동작(숨기기)은 팝업 메뉴에 둔다. -->
      <div class="compatibility-card-actions shrink-0">
        <div class="flex items-center gap-2">
          <NuxtLink
            :to="resultPath"
            class="brand-pill-button text-sm font-bold px-4 py-2 rounded-full transition whitespace-nowrap"
          >
            궁합 보기
          </NuxtLink>

          <div class="relative">
            <button
              type="button"
              class="more-menu-button text-sm px-2.5 py-2 rounded-full transition leading-none"
              aria-label="더보기 메뉴"
              @click="isMenuOpen = !isMenuOpen"
            >
              •••
            </button>
            <div v-if="isMenuOpen" class="fixed inset-0 z-40" @click="isMenuOpen = false"></div>
            <div v-if="isMenuOpen" class="popup-menu absolute right-0 top-full mt-1 z-50 w-36 rounded-xl py-1">
              <button
                type="button"
                class="popup-menu-item w-full text-left px-4 py-2 text-sm transition"
                @click="handleHide"
              >
                숨기기
              </button>
            </div>
          </div>
        </div>
        <slot name="extra-actions" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// ============================================================
// 궁합 카드 (프레젠테이션 전용)
// 화면 위치: /profiles (명식 리스트) 하단 "궁합" 섹션의 카드 1장.
// 명식 카드(ProfileListCard)와 같은 짜임으로 그린다(2026-08-25 운영자 지정): 왼쪽 캐릭터 자리,
// 가운데 이름·관계·요약 칩, 오른쪽 [궁합 보기] + [•••]. 조회 날짜는 표시하지 않는다.
// API 호출 / 상태 소유는 페이지(pages/profiles/index.vue)가 담당하고, 이 카드는 팝업 메뉴 열림만 가진다.
// ============================================================

import { computed, ref } from "vue";
import { NuxtLink } from "#components";
import type { ProfileCompatibilityHistoryDisplayItem, ProfileSajuSummary } from "@/utils/profile/profileCardDisplayHelpers";
import CompatibilityPairListSummary from "@/components/compatibility/CompatibilityPairListSummary.vue";
import type { CompatibilityPairListPerson } from "@/types/compatibilityPairList";

const props = withDefaults(
  defineProps<{
    // 카드에 표시할 궁합 1건 (페이지에서 표시용으로 가공한 데이터)
    historyItem: ProfileCompatibilityHistoryDisplayItem;
    // 두 사람의 사주 요약(일주/신강신약/용신). 명식 목록이 이미 계산해 둔 값을 그대로 받는다.
    // 아직 미계산이거나 조회 실패면 null 로 내려와 그 사람 칩은 "요약 준비 중"으로 남는다.
    personASummary?: ProfileSajuSummary | null;
    personBSummary?: ProfileSajuSummary | null;
  }>(),
  { personASummary: null, personBSummary: null }
);

const emit = defineEmits<{
  // "숨기기" 클릭 (숨김 = 삭제가 아니라 가리기, 토글)
  (event: "toggleHidden", compatibilityViewHistoryId: number): void;
}>();

// 궁합 결과 화면 경로. 명식 리스트에서 들어가는 길이라 최근 풀이를 바로 열지 않는다(무료 화면까지).
const resultPath = computed<string>(() =>
  `/compatibility/result?a=${props.historyItem.personAProfileId}&b=${props.historyItem.personBProfileId}&rel=${props.historyItem.relationshipType}&snapshot=${props.historyItem.compatibilitySnapshotId}`
);

const pairPersons = computed<CompatibilityPairListPerson[]>(() => [
  {
    profileId: props.historyItem.personAProfileId,
    name: props.historyItem.selfName,
    birthText: props.historyItem.selfBirthText,
    dayStemKey: props.personASummary?.dayStemKey ?? null,
    dayBranchKey: props.personASummary?.dayBranchKey ?? null,
  },
  {
    profileId: props.historyItem.personBProfileId,
    name: props.historyItem.counterpartName,
    birthText: props.historyItem.counterpartBirthText,
    dayStemKey: props.personBSummary?.dayStemKey ?? null,
    dayBranchKey: props.personBSummary?.dayBranchKey ?? null,
  },
]);

const isMenuOpen = ref(false);

function handleHide(): void {
  isMenuOpen.value = false;
  emit("toggleHidden", props.historyItem.compatibilityViewHistoryId);
}
</script>

<style scoped>
/* ============================================================
   도토리 톤 스타일. 값은 명식 카드(ProfileListCard)와 같다 - 두 목록이 한 화면에 위아래로
   서므로 한쪽만 바꾸지 말 것.
   ============================================================ */
.dotori-card {
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-line-tan);
  border-radius: 6px;
  padding: 18px 16px;
}

.compatibility-card-main-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
}

.brand-pill-button {
  background: var(--dotori-brand-brown);
  color: var(--dotori-text-on-brand);
}
.brand-pill-button:hover {
  background: var(--dotori-brand-brown-deep);
}

.compatibility-card-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  align-self: flex-start;
  gap: 7px;
  padding-top: 2px;
}
.more-menu-button {
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-line-tan-strong);
  color: var(--dotori-text-secondary);
}
.more-menu-button:hover {
  color: var(--dotori-text-primary);
  border-color: var(--dotori-brand-brown);
}
.popup-menu {
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-line-tan-strong);
  box-shadow: 0 8px 18px rgba(0, 0, 0, 0.08);
}
.popup-menu-item {
  color: var(--dotori-text-primary);
}
.popup-menu-item:hover {
  background: var(--dotori-surface-warm-tint);
}
</style>
