<template>
  <div class="profile-name-line flex items-center gap-2 flex-wrap" :class="{ compact }">
    <span class="profile-name font-semibold" :title="profile.name" :aria-label="profile.name">
      <template v-for="(part, index) in nameParts" :key="index">
        <mark v-if="part.matched" class="search-highlight-mark">{{ part.text }}</mark>
        <template v-else>{{ part.text }}</template>
      </template>
    </span>
    <span v-if="profile.isSelf" class="identity-badge representative-badge text-xs font-bold px-2 py-0.5 rounded-full">본인</span>
    <span
      v-else-if="profile.relationshipLabel"
      class="identity-badge relationship-badge text-xs font-bold px-2 py-0.5 rounded-full"
      :title="profile.relationshipLabel">{{ profile.relationshipLabel }}</span>
    <span v-if="profile.isRepresentative && !compact && showRepresentativeBadge" class="identity-badge representative-badge text-xs font-bold px-2 py-0.5 rounded-full">대표</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { ProfileResponse } from "@/types/profile";
import { splitByQuery } from "@/utils/profile/profileCardDisplayHelpers";

const props = withDefaults(defineProps<{
  profile: ProfileResponse;
  highlightQuery?: string;
  compact?: boolean;
  showRepresentativeBadge?: boolean;
}>(), { highlightQuery: "", compact: false, showRepresentativeBadge: true });
const nameParts = computed(() => {
  const characters = Array.from(props.profile.name);
  const name = props.compact && characters.length > 5
    ? `${characters.slice(0, 5).join("")}…` : props.profile.name;
  return splitByQuery(name, props.highlightQuery);
});
</script>

<style scoped>
.profile-name { color: var(--dotori-text-primary); }
.search-highlight-mark {
  background: var(--dotori-surface-honey); color: var(--dotori-accent-orange);
  font-weight: 800; border-radius: 3px; padding: 0;
}
.identity-badge { background: var(--dotori-surface-white); border: 1px solid var(--dotori-line-tan-strong); }
.representative-badge { color: var(--dotori-accent-orange); }
.relationship-badge { color: var(--dotori-text-secondary); }
.compact { flex-wrap: nowrap; min-width: 0; }
.compact .profile-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.compact .identity-badge { flex-shrink: 0; max-width: 50%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
