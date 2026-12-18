<!-- 공개용 소스 발췌본입니다. 생략 범위는 docs/publication-scope.md를 참고하세요. -->
<template>

  <div class="dotori-card hidden-card flex items-center justify-between">
    <div class="flex items-center gap-2 flex-wrap">
      <span class="hidden-pair-names font-semibold">{{ historyItem.selfName }} - {{ historyItem.counterpartName }}</span>
      <span class="relationship-badge text-xs px-2 py-0.5 rounded-full">{{ historyItem.relationshipLabel }}</span>
    </div>
    <div class="flex items-center gap-2 shrink-0">
      <button
        @click="emit('restore', historyItem.compatibilityViewHistoryId)"
        class="restore-outline-button text-sm px-3 py-1.5 rounded-full transition"
      >
        살리기
      </button>

      <!-- 공개용 발췌: 테스트 데이터 정리 버튼 생략. -->
    </div>
  </div>
</template>

<script setup lang="ts">
// ============================================================
// 숨긴 궁합 카드 (프레젠테이션 전용)
// 화면 위치: /profiles (내 명식 목록 페이지)에서 맨 위 "살리기" 토글을
// 켰을 때 노출되는 "숨긴 궁합" 섹션의 카드 1장.
// API 호출 / 상태 소유는 페이지(pages/profiles/index.vue)가 담당한다.
// 도토리 리스킨(2026-07-18): 원색 제거, 색은 전역 --dotori-* 토큰만 사용.
// 숨김 상태임을 나타내려 카드 면만 웜 틴트로 가라앉힌다.
// ============================================================

import type { ProfileCompatibilityHistoryDisplayItem } from "@/utils/profile/profileCardDisplayHelpers";

defineProps<{
  // 카드에 표시할 숨긴 궁합 이력 1건 (페이지에서 표시용으로 가공한 데이터)
  historyItem: ProfileCompatibilityHistoryDisplayItem;
}>();

const emit = defineEmits<{
  // "살리기" 클릭 (숨김 해제 = 토글)
  (event: "restore", compatibilityViewHistoryId: number): void;
  }>();
</script>

<style scoped>
/* ============================================================
   도토리 톤 스타일. 색은 전역 토큰(tailwind.css :root 의 --dotori-*)만 쓴다.
   숨긴 명식 카드(ProfileHiddenListCard)와 같은 문법을 유지한다.
   ============================================================ */

/* 카드 틀: 16px 라운드 + 탄 라인. 숨김 상태라 면은 흰색 대신 웜 틴트로 한 톤 가라앉힌다. */
.dotori-card {
  border: 1px solid var(--dotori-line-tan);
  border-radius: 6px;
}
.hidden-card {
  background: var(--dotori-surface-warm-tint);
  padding: 14px 16px;
}

.hidden-pair-names {
  color: var(--dotori-text-secondary);
}
/* 관계 배지: 흰 칩 + 강한 탄 라인. */
.relationship-badge {
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-line-tan-strong);
  color: var(--dotori-text-muted);
}

/* 살리기: 브랜드 브라운 테두리형 보조 버튼(파랑 계열 제거). */
.restore-outline-button {
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-brand-brown);
  color: var(--dotori-brand-brown);
}
.restore-outline-button:hover {
  background: var(--dotori-surface-honey);
  color: var(--dotori-brand-brown-deep);
}

/* 완전삭제: 화(火) 오행 톤 테두리형(원색 danger 대체). */
.destructive-outline-button {
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-element-fire);
  color: var(--dotori-element-fire);
}
.destructive-outline-button:hover {
  background: var(--dotori-surface-honey);
}
</style>
