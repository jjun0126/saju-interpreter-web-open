<template>
  <button
    type="button"
    class="representative-action rounded-full transition whitespace-nowrap"
    :class="{ 'representative-action-current': state === 'current' }"
    :disabled="state !== 'available' || disabled"
    @click="emit('select')"
  >
    {{ state === "current" ? "현재 대표" : state === "switching" ? "변경 중" : "프로필 변경" }}
  </button>
</template>

<script setup lang="ts">
defineProps<{ state: "available" | "current" | "switching"; disabled: boolean }>();
const emit = defineEmits<{ (event: "select"): void }>();
</script>

<style scoped>
.representative-action {
  padding: 8px 10px;
  border: 0;
  background: var(--dotori-brand-brown);
  color: var(--dotori-text-on-brand);
  font-size: 12px;
  font-weight: 800;
  line-height: 1.35;
}
.representative-action:hover:not(:disabled) { background: var(--dotori-brand-brown-deep); }
.representative-action-current {
  border: 1px solid var(--dotori-line-tan-strong);
  background: var(--dotori-surface-warm-tint);
  color: var(--dotori-text-muted);
}
.representative-action:disabled { cursor: default; }
</style>
