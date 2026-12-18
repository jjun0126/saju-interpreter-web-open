export type ImageSaveResult = "shared" | "download-started" | "ready" | "cancelled" | "preview";

export function isIosPhotoDevice(): boolean {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

/** iOS는 사진 저장 공유 시트, 다른 기기는 PNG 다운로드. 호출자는 파일을 재사용한다. */
export async function saveImageFiles(
  files: File[],
  preparedInThisClick = false
): Promise<ImageSaveResult> {
  if (isIosPhotoDevice()) {
    if (!navigator.share || !navigator.canShare?.({ files })) return "preview";
    // Async rendering cannot carry a trusted tap into WebKit's native share sheet.
    // Some in-app/Safari versions also omit userActivation, so test it explicitly.
    if (preparedInThisClick) return "ready";
    if (navigator.userActivation && !navigator.userActivation.isActive) return "ready";
    try {
      await navigator.share({ files });
      return "shared";
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return "cancelled";
      if (
        error instanceof Error &&
        error.name === "NotAllowedError" &&
        navigator.userActivation &&
        !navigator.userActivation.isActive
      )
        return "ready";
      return "preview";
    }
  }
  return downloadImageFiles(files);
}

/** Prepared-file fallback for browsers without native photo sharing. */
export function downloadImageFiles(files: File[]): ImageSaveResult {
  const urls: string[] = [];
  try {
    for (const file of files) {
      const url = URL.createObjectURL(file);
      urls.push(url);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.name;
      document.body.append(anchor);
      try {
        anchor.click();
      } finally {
        anchor.remove();
      }
    }
    return "download-started";
  } catch {
    return "preview";
  } finally {
    // Safari/Chromium may read the URL after click() returns.
    globalThis.setTimeout(() => urls.forEach((url) => URL.revokeObjectURL(url)), 60_000);
  }
}
