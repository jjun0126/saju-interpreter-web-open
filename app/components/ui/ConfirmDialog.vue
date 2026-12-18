<!-- ============================================================
  공통 확인 다이얼로그
  레이아웃에 1번만 마운트한다. useConfirm().confirm()이 띄운다.
  ============================================================ -->
<template>
  <transition name="fade">
    <div
      v-if="state.visible"
      class="fixed inset-0 z-[110] flex items-center justify-center p-4"
    >
      <!--
        배경(클릭 시 취소).
        알림 모드에서는 배경 클릭으로 닫지 않는다. 선택지가 없는 창이라 취소라는 개념이 없고,
        실패 사유를 못 읽고 지나치면 띄운 의미가 사라진다.
      -->
      <div
        class="absolute inset-0 bg-black/40"
        @click="state.notifyOnly ? undefined : respond(false)"
      ></div>

      <!-- 다이얼로그 본체 -->
      <div class="relative bg-white rounded-lg shadow-xl w-full max-w-sm p-6 space-y-5">
        <h2 v-if="state.heading" class="text-base text-gray-800">{{ state.heading }}</h2>
        <p class="text-gray-800 whitespace-pre-wrap leading-relaxed" :class="state.heading ? 'text-xl font-bold break-words' : 'text-sm'">
          {{ state.message }}
        </p>
        <div class="flex justify-end gap-2" :class="{ 'flex-wrap': state.heading }">
          <button
            v-if="!state.notifyOnly"
            type="button"
            class="px-4 py-2 rounded-md text-sm text-gray-600 border border-gray-300 hover:bg-gray-50 transition"
            @click="respond(false)"
          >
            {{ state.cancelText }}
          </button>
          <button
            type="button"
            class="px-4 py-2 rounded-md text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 transition"
            @click="respond(true)"
          >
            {{ state.confirmText }}
          </button>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { useConfirm } from "@/composables/useConfirm";

const { state, respond } = useConfirm();
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
