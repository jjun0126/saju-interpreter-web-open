<script setup lang="ts">
import type { ProfileResponse } from "@/types/profile";
import { formatProfileBirthLine, formatBirthTime, formatCalendarType } from "@/utils/profile/profileCardDisplayHelpers";
defineProps<{ profile: ProfileResponse; showBirthInfoChips: boolean }>();
</script>
<template>
  <p v-if="showBirthInfoChips" class="birth-information-line birth-information-chips text-sm">
    <span>{{ profile.birthDate }}</span>
    <span>{{ formatBirthTime(profile.birthHour, profile.birthMinute) }}</span>
    <span class="birth-chip-group">
      <span class="birth-chip" :class="profile.gender === 'MALE' ? 'birth-chip-male' : 'birth-chip-female'">{{ profile.gender === 'MALE' ? '남' : '여' }}</span>
      <span class="birth-chip birth-chip-calendar">{{ formatCalendarType(profile.calendarType) }}</span>
    </span>
  </p>
  <p v-else class="birth-information-line text-sm">
    {{ formatProfileBirthLine(profile) }}
  </p>
</template>
<style scoped>
.birth-information-chips { display: flex; align-items: center; flex-wrap: wrap; column-gap: 4px; row-gap: 2px; }
.birth-information-chips > span { white-space: nowrap; }
.birth-chip-group { display: inline-flex; align-items: center; gap: 3px; }
.birth-chip { display: inline-flex; align-items: center; justify-content: center; padding: 1px 3px; border-radius: 4px; font-size: 10px; line-height: 14px; font-weight: 700; }
.birth-chip-male { color: var(--dotori-element-water); background: #edf3fc; }
.birth-chip-female { color: var(--dotori-element-fire); background: #fcefeb; }
.birth-chip-calendar { color: var(--dotori-text-secondary); background: #f3ebde; }
</style>
