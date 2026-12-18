<template>
  <section class="representative-selector" aria-labelledby="representative-selector-title">
    <header class="representative-selector-header">
      <!-- 제목 줄은 명식 리스트 머리말과 같은 짜임(왼쪽 제목, 오른쪽 둥근 단추)이다(2026-08-25 운영자 지정).
           단추는 명식 리스트의 "새 명식 추가"와 같은 클래스·같은 화면(/profiles/create). -->
      <div class="representative-selector-title-row">
        <h1 id="representative-selector-title">홈에서 운세를<br />볼 사람</h1>
        <!-- 명식 리스트의 "새 명식 추가"와 같은 등록 화면으로 간다. 등록을 마치면 명식 리스트가 아니라
             이 교체 화면(원래 돌아갈 redirect 쿼리 포함)으로 돌아온다(2026-08-25 운영자 지정). -->
        <NuxtLink
          :to="newProfilePath"
          class="brand-pill-button text-sm font-bold px-3.5 py-2 rounded-lg transition shrink-0"
        >
          새 명식 추가
        </NuxtLink>
      </div>
    </header>

    <div v-if="loading" class="representative-selector-state" role="status">
      명식 목록 불러오는 중
    </div>
    <div v-else-if="errorMessage" class="representative-selector-state representative-selector-error">
      {{ errorMessage }}
    </div>
    <div v-else-if="profiles.length === 0" class="representative-selector-state">
      선택할 수 있는 명식이 없어요.
    </div>
    <div v-else class="representative-profile-list" role="list">
      <div
        v-for="profile in profiles"
        :key="profile.sajuProfileId"
        class="representative-profile-choice"
        :aria-current="profile.isRepresentative ? 'true' : undefined"
        role="listitem"
      >
        <ProfileListCard
          highlight-purchase-target
          :profile="profile"
          :saju-summary="sajuSummaries[profile.sajuProfileId] ?? null"
          :summary-status="summaryStatusByProfileId[profile.sajuProfileId] ?? 'unavailable'"
          :selection-mode="true"
          :selection-disabled="switchingProfileId !== null"
          :selection-state="profile.isRepresentative
            ? 'current'
            : switchingProfileId === profile.sajuProfileId
              ? 'switching'
              : 'available'"
          @set-representative="emit('select', $event)"
        />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { ProfileResponse } from "@/types/profile";
import ProfileListCard from "@/components/profile/ProfileListCard.vue";
import type { ProfileSajuSummary } from "@/utils/profile/profileCardDisplayHelpers";

// "새 명식 추가" 경로. 등록을 마치면 이 교체 화면(원래 돌아갈 redirect 쿼리 포함)으로 돌아온다.
const route = useRoute();
const newProfilePath = computed<string>(() =>
  `/profiles/create?returnTo=${encodeURIComponent(route.fullPath)}`
);

defineProps<{
  profiles: ProfileResponse[];
  loading: boolean;
  errorMessage: string | null;
  switchingProfileId: number | null;
  sajuSummaries: Record<number, ProfileSajuSummary>;
  summaryStatusByProfileId: Record<number, "loading" | "ready" | "unavailable">;
}>();

const emit = defineEmits<{
  (event: "select", sajuProfileId: number): void;
}>();
</script>

<style scoped>
.representative-selector {
  display: grid;
  gap: 16px;
}

.representative-selector-header {
  display: grid;
  gap: 5px;
}

.representative-selector-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.representative-selector-title-row > a {
  margin-left: auto;
}

.representative-selector-header h1 {
  color: var(--dotori-text-primary);
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.4;
  word-break: keep-all;
}

.representative-profile-list {
  display: grid;
  gap: 10px;
}

.representative-profile-choice {
  background: transparent;
  border: 0;
  color: inherit;
  display: block;
  padding: 0;
  text-align: left;
  transition: opacity 160ms ease, transform 160ms ease;
  width: 100%;
}

.representative-selector-state {
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-line-tan);
  border-radius: 6px;
  color: var(--dotori-text-muted);
  font-size: 13px;
  padding: 24px 16px;
  text-align: center;
}

.representative-selector-error {
  color: var(--dotori-element-fire);
}

/* 선택 화면의 강조와 오른쪽 변경 칩 배치는 이 화면에서만 적용한다. */
.representative-selector :deep(.purchase-target-badge) {
  padding: 7px 12px;
  font-size: 14px;
}

.representative-selector :deep(.profile-card-actions) {
  align-self: center;
}

.representative-selector :deep(.profile-name) {
  overflow-wrap: anywhere;
}

@media (max-width: 370px) {
  .representative-selector :deep(.profile-card-main-row) {
    flex-wrap: nowrap;
    align-items: center;
    gap: 6px;
  }

  .representative-selector :deep(.profile-card-actions) {
    margin-left: 0;
    flex-basis: auto;
  }

  .representative-selector :deep(.birth-information-line) {
    font-size: 12px;
    word-break: keep-all;
  }
}
</style>
