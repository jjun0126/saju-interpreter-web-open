<template>
  <ReadingSurface>
    <div v-if="isLoading" class="space-y-3" role="status" aria-label="구매한 풀이 불러오는 중">
      <div class="h-6 w-2/3 rounded bg-amber-100 animate-pulse"></div>
      <div class="h-40 rounded bg-white/70 animate-pulse"></div>
    </div>

    <div v-else-if="errorMessage" class="purchased-reading-error">{{ errorMessage }}</div>

    <template v-else-if="reading">
      <!-- 상품명은 눈썹(작은 배지), AI 훅 제목을 큰 제목으로 올린다(2026-08-23 리디자인).
           구매 직후에도 이 화면으로 진입하므로 "내 서재에서 선택한" 같은 경로 종속 문구는 쓰지 않는다. -->
      <ReadingResultBody :key="`${profileId}:${resultId}`" :section="reading" :product-name="productName" :visual-data="visualData" :regenerating="reading.regenerating">
        <template #status>
      <div v-if="reading.regenerating" class="reading-regeneration" role="status" aria-live="polite">
        <PixelSquirrelWriting :width="150" />
        <p class="reading-regeneration-title">다람쥐가 열심히 쓰는 중이람쥐</p>
        <div class="reading-regeneration-track"><div class="reading-regeneration-fill"></div></div>
        <p class="reading-regeneration-message">앗, 잘못 적은 게 있어서 다시 적고 있다람쥐</p>
        <p class="reading-regeneration-notice">다 쓰면 푸시 알림으로 알려드릴게요.</p>
      </div>

        </template>
      </ReadingResultBody>
      <template v-if="!reading.regenerating">
      <!-- 상품 옵션이 켜진 통변만 노출한다. 통변 전문/계산 원본 전달은 서버가 결과 ID로
           소유권을 다시 확인해 처리하므로 본문이나 원본 JSON을 브라우저 라우트에 싣지 않는다. -->
      <ReadingChatFollowup v-if="followupStatus?.enabled" v-bind="followupStatus" :busy="isStartingFollowup" :error="followupError" @open="openInterpretationChat" />
      </template>
    </template>
  </ReadingSurface>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useAuthStore } from "@/stores/useAuthStore";
import ReadingChatFollowup from "@/components/interpretation/ReadingChatFollowup.vue";
import ReadingSurface from "@/components/interpretation/ReadingSurface.vue";
import ReadingResultBody from "@/components/interpretation/ReadingResultBody.vue";
import PixelSquirrelWriting from "@/components/ui/PixelSquirrelWriting.vue";
import { useInterpretation } from "@/composables/interpretation/useInterpretation";
import {
  useInterpretationChatFollowup,
  type InterpretationChatFollowupStatus,
} from "@/composables/chat/useInterpretationChatFollowup";
import type { ChapterVisualData, InterpretationSection } from "@/types/interpretation";

const props = defineProps<{
  profileId: number;
  resultId: number;
  snapshotReading: InterpretationSection;
  // 챕터 그림 데이터 묶음(2026-08-23). 원국 스냅샷을 들고 있는 페이지가 만들어 내려준다.
  visualData?: ChapterVisualData;
}>();

const emit = defineEmits<{ refresh: [] }>();

const { fetchPurchasedProducts, fetchResultRegenerationStatus } = useInterpretation();
const { fetchFollowupStatus, startOrResumeFollowup } = useInterpretationChatFollowup();
const isLoading = ref(true);
const errorMessage = ref<string | null>(null);
const reading = ref<InterpretationSection | null>(null);
const productName = ref<string | null>(null);
const followupStatus = ref<InterpretationChatFollowupStatus | null>(null);
const isStartingFollowup = ref(false);
const followupError = ref<string | null>(null);
const auth = useAuthStore();
let regenerationPollTimer: ReturnType<typeof setTimeout> | null = null;
let readingLoadSequence = 0;
let followupCommandSequence = 0;
let disposed = false;

interface ReadingOwner {
  userId: number | null;
  sessionRevision: number;
  profileId: number;
  resultId: number;
  sequence: number;
}

function ownsReading(owner: ReadingOwner): boolean {
  return !disposed
    && owner.userId === auth.userId && owner.sessionRevision === auth.sessionRevision
    && owner.sequence === readingLoadSequence
    && owner.profileId === props.profileId
    && owner.resultId === props.resultId;
}

function stopRegenerationPolling(): void {
  if (regenerationPollTimer) {
    clearTimeout(regenerationPollTimer);
    regenerationPollTimer = null;
  }
}

function scheduleRegenerationPoll(owner: ReadingOwner): void {
  stopRegenerationPolling();
  if (!import.meta.client || !reading.value?.regenerating || !ownsReading(owner)) return;
  regenerationPollTimer = setTimeout(async () => {
    regenerationPollTimer = null;
    if (!ownsReading(owner)) return;
    const response = await fetchResultRegenerationStatus(owner.resultId);
    if (!ownsReading(owner)) return;
    if (!response.success || !response.data) {
      // 일시적인 네트워크 실패는 화면을 오류로 바꾸지 않고, 재작성 중일 때만 다시 확인한다.
      scheduleRegenerationPoll(owner);
      return;
    }
    if (response.data.regenerating) {
      scheduleRegenerationPoll(owner);
      return;
    }
    emit("refresh");
  }, 5000);
}

async function loadReading(): Promise<void> {
  const owner: ReadingOwner = {
    userId: auth.userId, sessionRevision: auth.sessionRevision,
    profileId: props.profileId,
    resultId: props.resultId,
    sequence: ++readingLoadSequence,
  };
  followupCommandSequence += 1;
  isStartingFollowup.value = false;
  productName.value = null;
  isLoading.value = true;
  stopRegenerationPolling();
  errorMessage.value = null;
  reading.value = null;
  followupStatus.value = null;
  followupError.value = null;

  const [productsResponse, followupResponse] = await Promise.all([
    fetchPurchasedProducts(),
    fetchFollowupStatus(owner.resultId),
  ]);
  if (!ownsReading(owner)) return;
  reading.value = props.snapshotReading;
  if (reading.value.interpretationResultId !== owner.resultId) {
    errorMessage.value = "구매한 풀이를 불러오지 못했습니다.";
    isLoading.value = false;
    return;
  }
  if (productsResponse.success && productsResponse.data) {
    productName.value = productsResponse.data.find(
      (product) => product.sajuProfileId === owner.profileId
        && product.interpretationResultId === owner.resultId,
    )?.productName ?? null;
  }
  if (followupResponse.success && followupResponse.data) {
    followupStatus.value = followupResponse.data;
  }
  isLoading.value = false;
  scheduleRegenerationPoll(owner);
}

async function openInterpretationChat(): Promise<void> {
  if (isStartingFollowup.value) return;
  const session = [auth.userId, auth.sessionRevision];
  const resultId = props.resultId;
  const profileId = props.profileId;
  const sequence = ++followupCommandSequence;
  isStartingFollowup.value = true;
  followupError.value = null;
  const response = await startOrResumeFollowup(resultId);
  if (disposed || session[0] !== auth.userId || session[1] !== auth.sessionRevision
    || sequence !== followupCommandSequence
    || resultId !== props.resultId || profileId !== props.profileId) return;
  isStartingFollowup.value = false;
  if (!response.success || !response.data) {
    followupError.value = response.error?.message ?? "수다방을 열지 못했습니다.";
    return;
  }
  await navigateTo({ path: "/chat", query: { sessionId: String(response.data.chatSessionId) } });
}

onMounted(loadReading);
watch(() => [props.profileId, props.resultId, props.snapshotReading], loadReading, { flush: "sync" });
watch(() => [auth.userId, auth.sessionRevision], () => {
  readingLoadSequence += 1;
  followupCommandSequence += 1;
  reading.value = null;
  productName.value = null;
  followupStatus.value = null;
  isStartingFollowup.value = false;
  stopRegenerationPolling();
}, { flush: "sync" });
onBeforeUnmount(() => {
  disposed = true;
  readingLoadSequence += 1;
  followupCommandSequence += 1;
  stopRegenerationPolling();
});
</script>

<style scoped>
/* 2026-08-23 리디자인: 세리프 폰트 + 두꺼운 갈색 테두리 + 그라데이션(레트로 톤)을 걷어내고
   나머지 화면과 같은 도토리 디자인 언어(흰 카드 + 탄 라인 + 시스템 폰트)로 맞췄다.

   2026-08-23 크림 톤 통일: 이 카드 바로 아래에 붙는 챕터 아코디언이 파스텔 노랑
   테마(카드 외곽선 #e8c887, 칩 배경 #fffdf2 / 글씨 #7a5410)라, 흰 바탕 + 탄 라인이던
   열람 헤더가 위아래로 따로 노는 두 장의 종이처럼 보였다. 헤더를 크림(#fdf8ec)으로
   깔고 테두리·칩 색을 아코디언과 같은 값으로 맞춰 한 덩어리로 읽히게 한다.
   노랑 계열 hex 는 이 테마 전용이라 아코디언과 마찬가지로 토큰 대신 hex 로 둔다
   (두 파일의 값이 반드시 같아야 하므로 한쪽만 바꾸지 말 것).
   크기·여백·모서리는 그대로 두고 색만 바꾼다. */

.purchased-reading-materials {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 9px 4px 0;
}
.reading-regeneration {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 22px 12px 18px;
  text-align: center;
}
.reading-regeneration-title,
.reading-regeneration-message,
.reading-regeneration-notice {
  margin: 0;
  word-break: keep-all;
}
.reading-regeneration-title {
  color: var(--dotori-text-primary, #3d2f20);
  font-size: 15px;
  font-weight: 800;
}
.reading-regeneration-track {
  width: min(240px, 76%);
  height: 6px;
  margin: 12px 0;
  overflow: hidden;
  border-radius: 999px;
  background: #f0dfbd;
}
.reading-regeneration-fill {
  width: 42%;
  height: 100%;
  border-radius: inherit;
  background: #d98936;
  animation: regeneration-writing 1.5s ease-in-out infinite alternate;
}
.reading-regeneration-message {
  color: #7a5410;
  font-size: 13px;
  font-weight: 700;
}
.reading-regeneration-notice {
  margin-top: 6px;
  color: var(--dotori-text-secondary, #6f5b45);
  font-size: 12px;
}
@keyframes regeneration-writing {
  from { transform: translateX(-85%); }
  to { transform: translateX(140%); }
}
/* 재료 칩도 장별 칩(reading-chapter-chip)과 같은 크림·노랑 조합으로 맞춘다.
   같은 성격의 요소가 화면 위아래에서 다른 색을 쓰면 다른 의미로 읽히기 때문이다. */
.purchased-reading-materials span {
  padding: 3px 10px;
  border: 1px solid #e2cfaa;
  border-radius: 999px;
  background: #fffefa;
  color: #7a5410;
  font-size: 11.5px;
  font-weight: 700;
}
.purchased-reading-error {
  color: #b42318;
  font-size: 13px;
}
</style>
