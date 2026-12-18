type AsyncTask<Args extends unknown[]> = (...args: Args) => Promise<void>;

/**
 * 같은 작업이 실행 중일 때 들어온 요청을 버리지 않고 마지막 인자 한 건만 이어서 실행한다.
 * 화면마다 in-flight/queued 플래그를 복제하지 않도록 공통화한 비반응형 실행 조정기다.
 */
export function createTrailingTask<Args extends unknown[]>(task: AsyncTask<Args>) {
  let inFlight: Promise<void> | null = null;
  let queuedArgs: Args | null = null;

  async function run(...args: Args): Promise<void> {
    if (inFlight) {
      queuedArgs = args;
      return await inFlight;
    }

    const request = task(...args);
    inFlight = request;
    let failure: unknown;
    try {
      await request;
    } catch (error) {
      failure = error;
    } finally {
      if (inFlight === request) inFlight = null;
    }

    const nextArgs = queuedArgs;
    queuedArgs = null;
    if (nextArgs) await run(...nextArgs);
    if (failure) throw failure;
  }

  function clear(): void {
    queuedArgs = null;
  }

  return { run, clear };
}

/** 키별로 독립적인 single-flight를 유지하고 같은 키의 마지막 요청만 후속 실행한다. */
export function createKeyedTrailingTask<Key, Args extends unknown[]>(
  task: (key: Key, ...args: Args) => Promise<void>,
  canRunTrailing: () => boolean = () => true,
) {
  const activeKeys = new Set<Key>();
  const queuedArgsByKey = new Map<Key, Args>();

  async function run(key: Key, ...args: Args): Promise<void> {
    if (activeKeys.has(key)) {
      queuedArgsByKey.set(key, args);
      return;
    }
    activeKeys.add(key);
    try {
      await task(key, ...args);
    } finally {
      activeKeys.delete(key);
      const nextArgs = queuedArgsByKey.get(key);
      queuedArgsByKey.delete(key);
      if (nextArgs && canRunTrailing()) void run(key, ...nextArgs);
    }
  }

  function clear(): void {
    queuedArgsByKey.clear();
  }

  return { run, clear };
}

/** 짧은 burst는 한 번으로 합치고, 실행 중 신호는 작업 완료 후 한 번 더 수행한다. */
export function createDebouncedTrailingTask(task: () => Promise<void>, delayMs: number) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let inFlight = false;
  let queued = false;

  function schedule(): void {
    if (inFlight) {
      queued = true;
      return;
    }
    if (timer !== null) return;
    timer = setTimeout(async () => {
      timer = null;
      inFlight = true;
      try {
        await task();
      } finally {
        inFlight = false;
        if (queued) {
          queued = false;
          schedule();
        }
      }
    }, delayMs);
  }

  function dispose(): void {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    queued = false;
  }

  return { schedule, dispose };
}
