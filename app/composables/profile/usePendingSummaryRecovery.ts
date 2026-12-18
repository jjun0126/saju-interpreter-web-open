import { onActivated, onBeforeUnmount, onDeactivated, onMounted, watch } from "vue";

/** Recover missed calculation pushes only while this list has unfinished cards. */
export function usePendingSummaryRecovery(
  pendingIds: () => number[],
  refresh: () => Promise<void>
) {
  const intervalMs = 3_000;
  const recoveryWindowMs = 120_000;
  let active = false;
  let deadline = 0;
  let generation = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function clearTimer() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  }

  function schedule() {
    clearTimer();
    if (!active || document.hidden || !pendingIds().length || Date.now() >= deadline) return;
    const owner = generation;
    timer = setTimeout(async () => {
      timer = undefined;
      try {
        await refresh();
      } catch {
        // A temporary read failure must not stop the remaining recovery window.
      } finally {
        if (owner === generation) schedule();
      }
    }, intervalMs);
  }

  function restart() {
    generation += 1;
    deadline = Date.now() + recoveryWindowMs;
    schedule();
  }

  function pause() {
    active = false;
    generation += 1;
    clearTimer();
  }

  function resume() {
    active = true;
    restart();
  }

  function onVisibilityChange() {
    if (document.hidden) {
      generation += 1;
      clearTimer();
    } else if (active) restart();
  }

  watch(() => pendingIds().join(","), restart);
  onMounted(() => {
    document.addEventListener("visibilitychange", onVisibilityChange);
    resume();
  });
  onActivated(resume);
  onDeactivated(pause);
  onBeforeUnmount(() => {
    pause();
    document.removeEventListener("visibilitychange", onVisibilityChange);
  });
  return { restart };
}
