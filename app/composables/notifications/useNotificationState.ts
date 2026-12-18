import { computed, ref, watch } from "vue";
import { useAuthStore } from "@/stores/useAuthStore";
import { useNotifications } from "@/composables/notifications/useNotifications";
import { useWalletStore } from "@/stores/useWalletStore";
import type { NotificationItem } from "@/types/notification";

const unreadItems = ref<NotificationItem[]>([]);
const refreshRevision = ref(0);
const mutationRevision = ref(0);
const sessionRevision = ref(0);
const cancelledIds = new Set<number>();
const knownItems = new Map<number, NotificationItem>();
type Mutation =
  { kind: "push"; item: NotificationItem } | { kind: "read" | "delete"; ids: number[] };
const mutation = ref<Mutation | null>(null);
let sessionKey = "";
let refreshInFlight: Promise<void> | null = null;
/** 이 세션에서 안 읽은 알림을 한 번이라도 받았는지. 첫 목록의 환불·적립은 새 소식이 아니다. */
let unreadSnapshotLoaded = false;

export function useNotificationState() {
  const authStore = useAuthStore();
  const walletStore = useWalletStore();
  const api = useNotifications();
  const authKey = () =>
    JSON.stringify([authStore.userId, authStore.sessionRevision, authStore.isLoggedIn]);
  function resetSession(): void {
    sessionKey = authKey();
    sessionRevision.value += 1;
    unreadItems.value = [];
    knownItems.clear();
    cancelledIds.clear();
    mutation.value = null;
    mutationRevision.value += 1;
    refreshInFlight = null;
    unreadSnapshotLoaded = false;
  }
  function syncSession(): void {
    if (sessionKey !== authKey()) resetSession();
  }
  watch(authKey, syncSession, { flush: "sync", immediate: true });
  const captureSession = () => {
    syncSession();
    return { key: authKey(), revision: sessionRevision.value };
  };
  const ownsSession = (owner: ReturnType<typeof captureSession>) =>
    authStore.isLoggedIn && owner.key === authKey() && owner.revision === sessionRevision.value;

  function remember(items: NotificationItem[]): void {
    for (const item of items) knownItems.set(item.notificationId, item);
  }
  function applyMutation(items: NotificationItem[], change: Mutation): NotificationItem[] {
    if (change.kind === "push") {
      return [
        change.item,
        ...items.filter((item) => item.notificationId !== change.item.notificationId),
      ];
    }
    const ids = new Set(change.ids);
    return change.kind === "delete"
      ? items.filter((item) => !ids.has(item.notificationId))
      : items.map((item) => (ids.has(item.notificationId) ? { ...item, read: true } : item));
  }
  function publish(change: Mutation): void {
    unreadItems.value = applyMutation(unreadItems.value, change).filter((item) => !item.read);
    if (change.kind === "delete") change.ids.forEach((id) => knownItems.delete(id));
    else remember(applyMutation([...knownItems.values()], change));
    mutation.value = change;
    mutationRevision.value += 1;
  }

  async function refresh(): Promise<void> {
    const owner = captureSession();
    if (!ownsSession(owner)) return;
    if (refreshInFlight) return await refreshInFlight;
    const request = (async () => {
      // A mutation during GET invalidates its snapshot. Reconcile only that event;
      // failures stop here and never create a timer or a periodic polling loop.
      while (ownsSession(owner)) {
        const revision = mutationRevision.value;
        const result = await api.fetchUnread();
        if (!ownsSession(owner)) return;
        if (!result.success) {
          if (
            result.error?.code.startsWith("AUTH_") ||
            result.error?.code === "COMMON_004" ||
            result.error?.code === "CLIENT_AUTH_SESSION_EXPIRED"
          )
            resetSession();
          return;
        }
        if (revision !== mutationRevision.value) continue;
        const previousIds = new Set(unreadItems.value.map((item) => item.notificationId));
        // 첫 목록에 있던 환불·적립은 로그인 때 받은 잔액에 이미 들어 있다. 잔액을 다시 받지 않는다.
        const firstSnapshot = !unreadSnapshotLoaded;
        unreadSnapshotLoaded = true;
        unreadItems.value = result.data;
        remember(result.data);
        refreshRevision.value += 1;
        if (
          !firstSnapshot &&
          result.data.some(
            (item) =>
              !previousIds.has(item.notificationId) &&
              (item.type === "REFUND_COMPLETED" || item.type === "POINT_GRANTED")
          )
        ) {
          walletStore.invalidate();
          void walletStore.fetchBalance(true);
        }
        return;
      }
    })().finally(() => {
      if (refreshInFlight === request) refreshInFlight = null;
    });
    refreshInFlight = request;
    return await request;
  }
  async function markRead(id: number): Promise<boolean> {
    const owner = captureSession();
    if (!ownsSession(owner)) return false;
    const succeeded = await api.markRead(id);
    if (!succeeded || !ownsSession(owner)) return false;
    publish({ kind: "read", ids: [id] });
    return true;
  }
  async function markAllRead(): Promise<boolean> {
    const owner = captureSession();
    if (!ownsSession(owner)) return false;
    const ids = [...knownItems.keys()];
    const succeeded = await api.markAllRead();
    if (!succeeded || !ownsSession(owner)) return false;
    publish({ kind: "read", ids });
    return true;
  }
  async function deleteNotification(id: number): Promise<boolean> {
    const owner = captureSession();
    if (!ownsSession(owner)) return false;
    const succeeded = await api.deleteNotification(id);
    if (!succeeded || !ownsSession(owner)) return false;
    publish({ kind: "delete", ids: [id] });
    return true;
  }
  function ingestPush(item: NotificationItem): void {
    syncSession();
    if (!authStore.isLoggedIn || cancelledIds.has(item.notificationId)) return;
    publish({ kind: "push", item });
    if (item.type === "REFUND_COMPLETED" || item.type === "POINT_GRANTED") {
      walletStore.invalidate();
      void walletStore.fetchBalance(true);
    }
  }
  function ingestCancellation(id: number) {
    syncSession();
    if (!authStore.isLoggedIn) return;
    cancelledIds.add(id);
    publish({ kind: "delete", ids: [id] });
  }
  return {
    ingestCancellation,
    unreadItems,
    unreadCount: computed(() => unreadItems.value.length),
    refreshRevision,
    mutation,
    mutationRevision,
    sessionRevision,
    captureSession,
    ownsSession,
    applyMutation,
    remember,
    refresh,
    ingestPush,
    resetSession,
    markRead,
    markAllRead,
    deleteNotification,
  };
}
