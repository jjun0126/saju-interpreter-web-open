<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold text-gray-900">알림</h1>
      <button
        v-if="unreadCount > 0"
        type="button"
        class="text-sm text-gray-500 hover:text-gray-900 transition"
        @click="handleMarkAllRead"
      >
        모두 읽음
      </button>
    </div>

    <!-- 로딩 -->
    <div v-if="isLoading" class="text-center py-12">
      <p class="text-gray-500">알림 불러오는 중...</p>
    </div>

    <!-- 빈 상태 -->
    <div v-else-if="items.length === 0" class="card-base card-py-12 text-center">
      <p class="text-sm text-gray-400">알림이 없습니다.</p>
    </div>

    <!-- 목록(읽음 + 안읽음). 클릭은 읽음 + 이동, X만 삭제. -->
    <div v-else class="card-base card-px-0 card-py-0 overflow-hidden">
      <ul class="divide-y divide-gray-100">
        <li
          v-for="item in items"
          :key="item.notificationId"
          class="flex cursor-pointer items-start gap-3 px-5 py-4 transition hover:bg-gray-50"
          :class="item.read ? '' : 'bg-primary-50/40'"
          @click="handleItemClick(item)"
        >
          <!-- 안읽음 점 -->
          <span
            class="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full"
            :class="item.read ? 'bg-transparent' : 'bg-primary-500'"
          ></span>

          <!-- 본문 -->
          <div class="min-w-0 flex-1">
            <p
              class="text-sm"
              :class="item.read ? 'font-normal text-gray-600' : 'font-medium text-gray-900'"
            >
              {{ item.title }}
            </p>
            <p
              class="mt-0.5 text-sm"
              :class="item.read ? 'text-gray-400' : 'text-gray-600'"
            >
              {{ item.message }}
            </p>
            <p class="mt-1 text-xs text-gray-400">{{ formatRelativeTime(item.createdAt) }}</p>
          </div>

          <!-- 삭제 X -->
          <button
            type="button"
            class="flex-shrink-0 rounded p-1.5 text-gray-300 transition hover:bg-gray-200 hover:text-gray-600"
            aria-label="알림 삭제"
            @click.stop="handleDelete(item)"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2"
            >
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </li>
      </ul>
    </div>

    <p
      v-if="!isLoading && items.length >= MAX_FETCH"
      class="text-center text-xs text-gray-400"
    >
      최근 {{ MAX_FETCH }}개까지 표시합니다.
    </p>
  </div>
</template>

<script setup lang="ts">
// ============================================================
// 과거 알림 페이지. 벨 드롭다운의 "과거 알림"에서 진입한다.
// 최근 알림(읽음 + 안읽음)을 한 번에 보여주고, 클릭은 읽음 + 이동, X는 삭제(하드).
// 이동/읽음/삭제/시각표기는 벨과 동일한 공통 행위(useNotificationCenter)를 쓴다.
// ============================================================

import { onMounted } from "vue";
import { useRecentNotifications } from "@/composables/notifications/useRecentNotifications";
import { useNotificationState } from "@/composables/notifications/useNotificationState";
import { useNotificationCenter } from "@/composables/notifications/useNotificationCenter";
import type { NotificationItem } from "@/types/notification";

definePageMeta({ middleware: "auth" });

// 과거 페이지는 최근 50개까지 본다(그 이상은 추후 페이지네이션 대상).
const MAX_FETCH = 50;

const { items: items, loading: isLoading, load: loadNotificationList } = useRecentNotifications(true);
const { unreadCount, markAllRead } = useNotificationState();
const { readAndNavigate, removeNotification, formatRelativeTime } = useNotificationCenter();


onMounted(async () => {
  await load();
});

async function load(): Promise<void> {
  await loadNotificationList(MAX_FETCH);
}

// 클릭: 읽음 + 출처 이동(공통). 이동하므로 목록 갱신은 불필요.
async function handleItemClick(item: NotificationItem): Promise<void> {
  await readAndNavigate(item);
}

// 삭제(X): 공통 삭제 후 목록에서 제거.
async function handleDelete(item: NotificationItem): Promise<void> {
  await removeNotification(item);
}

async function handleMarkAllRead(): Promise<void> {
  await markAllRead();
}
</script>
