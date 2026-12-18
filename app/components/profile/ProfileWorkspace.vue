<template>
  <div class="profile-workspace">
    <nav v-if="!hideNavigation" class="workspace-navigation" aria-label="명식 관리">
      <NuxtLink
        v-for="item in items"
        :key="item.to"
        :to="item.to"
        :aria-current="active === item.to ? 'page' : undefined"
        :class="['workspace-link', active === item.to ? 'brand-pill-button' : 'brand-outline-pill-button']"
      >{{ item.label }}</NuxtLink>
    </nav>
    <slot v-if="!hideNavigation" name="navigation-actions" />
    <div v-if="!hideNavigation" class="workspace-toolbar"><slot name="toolbar" /></div>
    <slot />
  </div>
</template>

<script setup lang="ts">
defineProps<{ active: string; hideNavigation?: boolean }>();
const items = [
  { to: '/profiles', label: '명식 리스트' },
  { to: '/library', label: '구매한 목록' },
  { to: '/compatibility', label: '궁합 등록' },
  { to: '/profiles/create', label: '새 명식 추가' },
];
</script>

<style scoped>
.profile-workspace {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}
.workspace-toolbar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  min-height: 42px;
}
.workspace-navigation {
  position: sticky;
  top: 0;
  z-index: 20;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
  padding: 8px 0;
  background: #faf6ef;
}
.workspace-link {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 40px;
  padding: 6px 2px;
  border-radius: 8px;
  font-size: clamp(11px, 3vw, 13px);
  font-weight: 700;
  white-space: nowrap;
  text-decoration: none;
}
</style>
