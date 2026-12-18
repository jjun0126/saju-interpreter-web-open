import { watch } from "vue";
import { useAuthStore } from "@/stores/useAuthStore";

type RequestContext = Record<string, unknown>;

export type RequestOwner<T extends RequestContext> = Readonly<
  T & {
    userId: number | null;
    sessionRevision: number;
    epoch: number;
  }
>;

export function useRequestOwner<T extends RequestContext>(
  readContext: () => T,
  onInvalidate: () => void,
  isActive: () => boolean = () => true
) {
  const authStore = useAuthStore();
  let epoch = 0;

  const capture = (): RequestOwner<T> => ({
    ...readContext(),
    userId: authStore.userId,
    sessionRevision: authStore.sessionRevision,
    epoch,
  });

  const owns = (owner: RequestOwner<T>): boolean => {
    if (!isActive() || owner.epoch !== epoch || !ownsSession(owner)) {
      return false;
    }
    const current = readContext();
    return Object.entries(current).every(([key, value]) => owner[key as keyof T] === value);
  };

  const ownsSession = (owner: RequestOwner<T>): boolean =>
    owner.userId === authStore.userId && owner.sessionRevision === authStore.sessionRevision;

  const invalidate = () => {
    epoch += 1;
    onInvalidate();
  };

  watch(
    () => [...Object.values(readContext()), authStore.userId, authStore.sessionRevision],
    invalidate,
    { flush: "sync" }
  );

  return { capture, owns, ownsSession, invalidate };
}
