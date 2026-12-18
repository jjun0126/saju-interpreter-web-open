// ============================================================
// 알림 조회/읽음 처리 래퍼. 인증 필요 API만 사용한다(useApi.authenticatedFetch).
// ============================================================

import { useApi } from "@/composables/useApi";
import type { ApiError } from "@/types/api";
import type { NotificationItem } from "@/types/notification";

export type NotificationQueryResult =
  { success: true; data: NotificationItem[] } | { success: false; error: ApiError | null };

export function useNotifications() {
  const { authenticatedFetch } = useApi();

  async function query(path: string): Promise<NotificationQueryResult> {
    try {
      const response = await authenticatedFetch<NotificationItem[]>(path);
      if (response.success && Array.isArray(response.data)) {
        return { success: true, data: response.data };
      }
      return { success: false, error: response.error };
    } catch {
      return { success: false, error: null };
    }
  }

  function fetchUnread(): Promise<NotificationQueryResult> {
    return query("/api/notifications/unread");
  }

  function fetchRecent(limit: number): Promise<NotificationQueryResult> {
    return query(`/api/notifications/recent?limit=${limit}`);
  }

  // 단건 삭제(하드). 클릭이 아니라 사용자가 명시적으로 X를 눌렀을 때만 호출한다.
  // API 컨벤션(A-3: 상태 변경은 POST)에 맞춰 POST /{notificationId}/delete 를 호출한다.
  async function deleteNotification(notificationId: number): Promise<boolean> {
    const response = await authenticatedFetch<void>(`/api/notifications/${notificationId}/delete`, {
      method: "POST",
    });
    return response.success;
  }

  // 단건 읽음 처리.
  async function markRead(notificationId: number): Promise<boolean> {
    const response = await authenticatedFetch<void>(`/api/notifications/${notificationId}/read`, {
      method: "POST",
    });
    return response.success;
  }

  // 전체 읽음 처리.
  async function markAllRead(): Promise<boolean> {
    const response = await authenticatedFetch<void>("/api/notifications/read-all", {
      method: "POST",
    });
    return response.success;
  }

  return { fetchUnread, fetchRecent, deleteNotification, markRead, markAllRead };
}
