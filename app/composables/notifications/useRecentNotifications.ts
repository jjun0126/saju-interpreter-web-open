import { onScopeDispose, ref, watch } from "vue";
import { useNotifications } from "@/composables/notifications/useNotifications";
import { useNotificationState } from "@/composables/notifications/useNotificationState";
import type { NotificationItem } from "@/types/notification";

/** Each visible list owns its limit/sequence; all lists consume the same session mutations. */
export function useRecentNotifications(initialLoading = false) {
  const api = useNotifications();
  const state = useNotificationState();
  const items = ref<NotificationItem[]>([]);
  const loading = ref(initialLoading);
  let sequence = 0;
  let active = true;
  let limit = 0;
  watch(
    state.sessionRevision,
    () => {
      sequence += 1;
      items.value = [];
      loading.value = false;
    },
    { flush: "sync" }
  );
  watch(
    state.mutation,
    (change) => {
      if (change && limit) items.value = state.applyMutation(items.value, change).slice(0, limit);
    },
    { flush: "sync" }
  );
  onScopeDispose(() => {
    active = false;
    sequence += 1;
  });
  async function load(nextLimit: number): Promise<boolean> {
    const owner = state.captureSession();
    const request = ++sequence;
    const owns = () => active && request === sequence && state.ownsSession(owner);
    if (!owns()) return false;
    loading.value = true;
    try {
      while (owns()) {
        const revision = state.mutationRevision.value;
        const result = await api.fetchRecent(nextLimit);
        if (!owns()) return false;
        if (!result.success) {
          if (
            result.error?.code.startsWith("AUTH_") ||
            result.error?.code === "COMMON_004" ||
            result.error?.code === "CLIENT_AUTH_SESSION_EXPIRED"
          )
            state.resetSession();
          return false;
        }
        if (revision !== state.mutationRevision.value) continue;
        limit = nextLimit;
        items.value = result.data;
        state.remember(result.data);
        return true;
      }
      return false;
    } finally {
      if (active && request === sequence) loading.value = false;
    }
  }
  return { items, loading, load };
}
