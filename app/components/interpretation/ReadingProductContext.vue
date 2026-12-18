<script setup lang="ts">
defineProps<{ productName: string; description?: string | null; profileName?: string }>();
</script>
<template>
  <section class="selected-product-context">
    <span class="selected-product-eyebrow">선택한 사주 상품</span>
    <strong>{{ productName }}</strong>
    <p v-if="description">{{ description }}</p>
    <p v-if="profileName" class="selected-product-target">{{ profileName }}님의 명식으로 보고 있어요</p>
  </section>
</template>
<style scoped>
.selected-product-context {
  display: flex;
  flex-direction: column;
  gap: 4px;
  border: 1px solid var(--dotori-line-tan);
  border-radius: 6px;
  padding: 12px 13px;
  background: var(--dotori-surface-warm-tint);
  color: var(--dotori-brand-brown);
}

.selected-product-eyebrow {
  font-size: 11px;
  font-weight: 700;
  color: var(--dotori-text-muted);
}

.selected-product-context strong {
  font-size: 20px;
}

.selected-product-context p {
  font-size: 13px;
  line-height: 1.55;
  color: var(--dotori-text-secondary);
}

.selected-product-target {
  margin-top: 3px;
  font-weight: 700;
}

</style>
