export interface RequestBoundary {
  signal?: AbortSignal;
  deadlineAt?: number;
}

export interface RequestSignalLease {
  signal?: AbortSignal;
  release: () => void;
}

function timeoutError(): DOMException {
  return new DOMException("Request deadline exceeded", "TimeoutError");
}

/**
 * 한 호출자가 공유 작업(refresh single-flight 등)을 기다리는 시간만 제한한다.
 * 호출자 경계가 끝나도 다른 화면이 함께 기다리는 공유 작업 자체는 취소하지 않는다.
 */
export function awaitWithinRequestBoundary<T>(
  work: Promise<T>,
  boundary: RequestBoundary,
): Promise<T> {
  const { signal, deadlineAt } = boundary;
  if (signal?.aborted) {
    return Promise.reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
  }
  if (deadlineAt !== undefined && Date.now() >= deadlineAt) {
    return Promise.reject(timeoutError());
  }
  if (!signal && deadlineAt === undefined) return work;

  return new Promise<T>((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onAbort = () => finish(() => reject(
      signal?.reason ?? new DOMException("Aborted", "AbortError"),
    ));
    const finish = (complete: () => void) => {
      if (timer !== undefined) clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      complete();
    };

    signal?.addEventListener("abort", onAbort, { once: true });
    if (deadlineAt !== undefined) {
      timer = setTimeout(
        () => finish(() => reject(timeoutError())),
        Math.max(0, deadlineAt - Date.now()),
      );
    }
    work.then(
      (value) => finish(() => resolve(value)),
      (error) => finish(() => reject(error)),
    );
  });
}

/** 실제 fetch와 body decode가 끝날 때까지 같은 signal/deadline을 적용한다. */
export function leaseRequestSignal(boundary: RequestBoundary): RequestSignalLease {
  const { signal, deadlineAt } = boundary;
  if (deadlineAt === undefined) {
    return { signal, release: () => {} };
  }

  const controller = new AbortController();
  const forwardAbort = () => controller.abort(
    signal?.reason ?? new DOMException("Aborted", "AbortError"),
  );
  signal?.addEventListener("abort", forwardAbort, { once: true });
  if (signal?.aborted) forwardAbort();

  const remaining = deadlineAt - Date.now();
  const timer = remaining <= 0
    ? undefined
    : setTimeout(() => controller.abort(timeoutError()), remaining);
  if (remaining <= 0 && !controller.signal.aborted) controller.abort(timeoutError());

  return {
    signal: controller.signal,
    release: () => {
      if (timer !== undefined) clearTimeout(timer);
      signal?.removeEventListener("abort", forwardAbort);
    },
  };
}
