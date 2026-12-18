// ============================================================
// 알림 타입 (백엔드 NotificationResponse DTO에 대응)
// ============================================================

// 알림 종류. 백엔드 enum 이름(키)과 1:1. 새 종류가 늘면 여기에 추가한다.
export type NotificationType =
  | "INTERPRETATION_COMPLETED"
  | "INQUIRY_ANSWERED"
  | "REFUND_COMPLETED"
  | "MATCHMAKING"
  | "COMMUNITY"
  | "VILLAGE_REWARD"
  | "ACCOUNT_RESTRICTION"
  | "SHARE_REWARD"
  | "POINT_GRANTED";

// 단일 알림 항목.
export interface NotificationItem {
  notificationId: number;
  // 백엔드 enum 이름. 알 수 없는 신규 종류가 와도 깨지지 않도록 string도 허용한다.
  type: NotificationType | string;
  title: string;
  message: string;
  referenceType: string | null;
  referenceId: number | null;
  // 완료 당시 저장한 특정 풀이 링크. 이전 알림은 기존 참조를 사용한다.
  targetUrl?: string | null;
  // true인 상품 완료 알림만 화면 우하단 토스트로도 보여준다. 알림함에는 값과 무관하게 모두 노출된다.
  showToast: boolean;
  read: boolean;
  // ISO-8601 instant 문자열
  createdAt: string;
}
