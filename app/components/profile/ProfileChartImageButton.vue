<template>
  <button
    type="button"
    class="profile-chart-image-button"
    :class="{ 'is-ready': files }"
    :disabled="busy || sharing"
    :aria-busy="busy || sharing"
    aria-live="polite"
    @click="save"
  >
    <span aria-hidden="true">↓</span>
    {{ busy ? '생성중' : files ? '눌러서 이미지 저장' : '이미지 만들기' }}
  </button>
  <Teleport to="body">
    <div v-if="capture" class="profile-chart-capture" aria-hidden="true" inert>
      <div ref="sheet" :style="{ width: `${width}px` }">
        <component :is="capture.component" v-bind="capture.props" :width="width" />
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { nextTick, onDeactivated, onScopeDispose, ref, shallowRef, watch, type Component } from "vue";
import { useProfile } from "@/composables/profile/useProfile";
import { useCompatibility } from "@/composables/compatibility/useCompatibility";
import { useConfirm } from "@/composables/useConfirm";
import { useAuthStore } from "@/stores/useAuthStore";
import { captureAuthSession } from "@/utils/authSessionOwner";
import { downloadImageFiles, saveImageFiles } from "@/utils/image/saveImageFile";
import type { ProfileResponse } from "@/types/profile";
import type { SajuAnalysisResponse } from "@/types/api/webApiResponseResult/sajuResponse.type";

// Only the normal profile list supplies this action. Shared cards remain presentation-only.
const props = defineProps<{ profile?: ProfileResponse; snapshotId?: number }>();
class ImagePreparationError extends Error {}
const { fetchProfileDetail, fetchSajuResult } = useProfile();
const { analyzeCompatibilitySnapshot } = useCompatibility();
const { notify } = useConfirm();
const auth = useAuthStore();
const busy = ref(false);
const sharing = ref(false);
const files = shallowRef<File[] | null>(null);
const capture = shallowRef<{ component: Component; props: Record<string, unknown> } | null>(null);
const sheet = ref<HTMLElement | null>(null);
const width = ref(430);
let generation = 0;
let controller: AbortController | null = null;
let downloadOnly = false;

function reset() {
  generation++;
  controller?.abort();
  controller = null;
  busy.value = false;
  sharing.value = false;
  capture.value = null;
  files.value = null;
  downloadOnly = false;
}
watch(
  [() => props.profile, () => props.snapshotId, () => auth.userId, () => auth.sessionRevision],
  reset,
  { deep: true, flush: "sync" },
);
onDeactivated(reset);
onScopeDispose(reset);

async function save(event: MouseEvent) {
  if (busy.value || sharing.value) return;
  const session = captureAuthSession(auth);
  if (session.userId === null) return;
  const owner = generation;
  const current = () => owner === generation && session.isCurrent();
  const preparedInThisClick = !files.value;
  const profileId = props.profile?.sajuProfileId;
  const snapshotId = props.snapshotId;
  const card = (event.currentTarget as HTMLElement).closest(".profile-list-card, .compatibility-history-card");
  width.value = Math.min(430, card?.getBoundingClientRect().width || 430);
  busy.value = preparedInThisClick;
  const operation = new AbortController();
  controller = operation;
  try {
    if (!files.value) {
      let imageName: string;
      if (snapshotId) {
        const response = await analyzeCompatibilitySnapshot(snapshotId);
        if (!current()) return;
        if (!response.success || !response.data) {
          throw new ImagePreparationError(response.error?.message || "궁합 보기에서 결과를 확인한 뒤 다시 만들어 주세요.");
        }
        const chart = response.data;
        if (chart.compatibilitySnapshotId !== snapshotId || chart.analysis.persons?.length !== 2) {
          throw new ImagePreparationError("궁합 보기에서 결과를 확인한 뒤 다시 만들어 주세요.");
        }
        const { default: component } = await import("@/components/compatibility/CompatibilityChartCaptureSheet.vue");
        if (!current()) return;
        capture.value = {
          component,
          props: {
            analysis: chart.analysis,
            personAName: chart.personA.name,
            personBName: chart.personB.name,
            subtitle: `${chart.personB.name} · 나의 ${chart.relationshipLabel}`,
            relationshipCategory: chart.relationshipCategory,
          },
        };
        imageName = `${chart.personA.name}-${chart.personB.name}-궁합`;
      } else if (profileId) {
        const [profileResponse, resultResponse] = await Promise.all([
          fetchProfileDetail(profileId), fetchSajuResult(profileId),
        ]);
        if (!current()) return;
        if (!profileResponse.success || !profileResponse.data) {
          throw new ImagePreparationError(profileResponse.error?.message || "명식 정보를 확인하지 못했어요.");
        }
        if (!resultResponse.success || !resultResponse.data) {
          throw new ImagePreparationError("명식 보기에서 계산이 끝난 뒤 다시 만들어 주세요.");
        }
        if (profileResponse.data.sajuProfileId !== profileId || resultResponse.data.sajuProfileId !== profileId) {
          throw new ImagePreparationError("명식 정보를 다시 확인해 주세요.");
        }
        const analysis = resultResponse.data.resultData as unknown as SajuAnalysisResponse;
        if (!analysis.fourPillars?.day) throw new ImagePreparationError("명식 보기에서 결과를 확인한 뒤 다시 만들어 주세요.");
        const { default: component } = await import("@/components/saju/detail/SajuChartCaptureSheet.vue");
        if (!current()) return;
        capture.value = { component, props: { profile: profileResponse.data, analysis } };
        imageName = `${profileResponse.data.name}-사주`;
      } else {
        return;
      }
      await nextTick();
      if (!current() || !sheet.value) return;
      const { createSajuChartImages } = await import("@/composables/saju/useSajuChartImage");
      if (!current() || !sheet.value) return;
      const generated = await createSajuChartImages(sheet.value, imageName, operation.signal);
      if (!current()) return;
      files.value = generated;
      capture.value = null;
    }
    if (!current() || !files.value) return;
    busy.value = false;
    sharing.value = true;
    // iOS prepares on the first tap and opens the save sheet on the next trusted tap.
    const result = downloadOnly
      ? downloadImageFiles(files.value)
      : await saveImageFiles(files.value, preparedInThisClick);
    if (!current()) return;
    downloadOnly = downloadOnly || result === "preview";
  } catch (error) {
    if (current()) void notify(error instanceof ImagePreparationError ? error.message : "이미지를 만들지 못했어요. 다시 눌러 주세요.");
  } finally {
    if (current() && controller === operation) {
      controller = null;
      capture.value = null;
      busy.value = false;
      sharing.value = false;
    }
  }
}
</script>

<style scoped>
.profile-chart-image-button {
  align-self: flex-end;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 34px;
  padding: 6px 10px;
  border: 1px solid var(--dotori-line-tan-strong);
  border-radius: 999px;
  background: var(--dotori-surface-white);
  color: var(--dotori-text-secondary);
  font-size: 12px;
  line-height: 1.4;
  white-space: nowrap;
}
.profile-chart-image-button.is-ready {
  background: var(--dotori-brand-brown);
  border-color: var(--dotori-brand-brown);
  color: var(--dotori-text-on-brand);
}
.profile-chart-image-button:disabled { opacity: 0.65; cursor: wait; }
.profile-chart-image-button:focus-visible { outline: 2px solid var(--dotori-brand-brown); outline-offset: 3px; }
.profile-chart-capture { position: absolute; left: -100000px; top: 0; pointer-events: none; }
</style>
