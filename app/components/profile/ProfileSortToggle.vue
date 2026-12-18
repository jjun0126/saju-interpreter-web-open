<template>
        <div class="sort-toggle-group inline-flex rounded-full overflow-hidden text-xs">
          <button
            type="button"
            class="sort-toggle-button px-3 py-1.5 transition inline-flex items-center gap-1"
            :class="sortMode === 'REGISTERED' ? 'sort-toggle-button-active' : ''"
            :aria-pressed="sortMode === 'REGISTERED'" @click="emit('select', 'REGISTERED')"
          >
            등록순
            <!-- 방향 표시: 얇은 셰브론(스트로크). 꽉 찬 삼각형은 현재 디자인 톤과 안 맞아 교체(2026-07-05). -->
            <svg
              v-if="sortMode === 'REGISTERED'"
              xmlns="http://www.w3.org/2000/svg"
              class="sort-direction-icon w-3 h-3 transition-transform"
              :class="sortDirection === 'desc' ? 'rotate-180' : ''"
              fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2"
            >
              <path stroke-linecap="round" stroke-linejoin="round" d="m4.5 15.75 7.5-7.5 7.5 7.5" />
            </svg>
          </button>
          <button
            type="button"
            class="sort-toggle-button sort-toggle-button-divided px-3 py-1.5 transition inline-flex items-center gap-1"
            :class="sortMode === 'NAME' ? 'sort-toggle-button-active' : ''"
            :aria-pressed="sortMode === 'NAME'" @click="emit('select', 'NAME')"
          >
            ㄱㄴㄷ
            <svg
              v-if="sortMode === 'NAME'"
              xmlns="http://www.w3.org/2000/svg"
              class="sort-direction-icon w-3 h-3 transition-transform"
              :class="sortDirection === 'desc' ? 'rotate-180' : ''"
              fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2"
            >
              <path stroke-linecap="round" stroke-linejoin="round" d="m4.5 15.75 7.5-7.5 7.5 7.5" />
            </svg>
          </button>
        </div>
</template>
<script setup lang="ts">
defineProps<{ sortMode: 'REGISTERED' | 'NAME'; sortDirection: 'asc' | 'desc' }>();
const emit = defineEmits<{ select: [mode: 'REGISTERED' | 'NAME'] }>();
</script>
<style scoped>
/* 정렬 토글: 흰 면 + 강한 탄 라인 묶음. 활성 조각은 브랜드 브라운 면 + 흰 글자. */
.sort-toggle-group {
  flex-shrink: 0;
  white-space: nowrap;
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-line-tan-strong);
}
.sort-toggle-button {
  background: var(--dotori-surface-white);
  color: var(--dotori-text-secondary);
}
.sort-toggle-button:hover {
  background: var(--dotori-surface-warm-tint);
}
.sort-toggle-button-divided {
  border-left: 1px solid var(--dotori-line-tan);
}
.sort-toggle-button-active,
.sort-toggle-button-active:hover {
  background: var(--dotori-brand-brown);
  color: var(--dotori-text-on-brand);
}
/* 방향 셰브론: 활성 조각(브라운 면) 위에서만 보이므로 흰 글자 토큰을 쓴다. */
.sort-direction-icon {
  color: var(--dotori-text-on-brand);
  opacity: 0.85;
}
</style>
