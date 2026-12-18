import { useAsyncData, useRuntimeConfig } from "#imports";
import {
  PRESENTATION_CATALOG,
  presentationText,
  type PresentationEntries,
  type PresentationKey,
} from "@dotori/service-header/presentation";

export function useSitePresentation() {
  const config = useRuntimeConfig();
  const base = String(config.public.coreApiBaseUrl).replace(/\/$/, "");
  const { data } = useAsyncData(
    "site-presentation",
    async () => {
      try {
        const response = await $fetch<{
          success: boolean;
          data?: { entries: PresentationEntries };
        }>(`${base}/display-texts/${PRESENTATION_CATALOG}?locale=ko`, { timeout: 4000 });
        return response.success ? (response.data?.entries ?? {}) : {};
      } catch {
        return {};
      }
    },
    { default: () => ({}) as PresentationEntries }
  );
  const text = (key: PresentationKey) => presentationText(data.value ?? {}, key);
  return { text };
}
