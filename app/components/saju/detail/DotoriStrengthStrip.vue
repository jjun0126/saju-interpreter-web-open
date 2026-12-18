<!-- ============================================================
  신강신약 요약 스트립 (도토리 리디자인, 사주 상세 페이지)

  목업 근거: dotori-saju-app-redesign-mockup 의 strength-strip 섹션.
  가로 스크롤 칩 4개:
  1) 신강신약 등급 ("신강신약 극약" — 등급 라벨은 dotoriBodyStrengthCopy 의
     6단계 단일 원천(극약~극왕)을 쓴다. 목업 표기 "극신약"은 구 표기라 따르지 않는다)
  2) 필요한 것: 용신(rank1) 오행 태그 + 십신군 이름
     토 용신이고 계산기가 조토/습토 한쪽을 권하면 "· 따뜻·건조한 토"처럼 형태를 덧붙인다
     (utils/saju/earthClimateFormLabel 단일 원천).
  3) 희신(rank2) 오행 태그 + "{십신군}이 거들어요"
  4) 득령 · 득지 · 득세 성취 표시

  화면 통합(2026-07-18) 이후: 만세력 진입 링크 역할은 제거하고(만세력 내용이
  상세 화면에 인라인됨) 원국 카드 바로 아래의 순수 요약 표시로만 쓴다.

  프레젠테이션 전용: 계산 응답 조각만 받아 그린다. emit 없음.
  ============================================================ -->
<template>
  <div class="strength-strip">
    <!-- 1) 신강신약 등급 -->
    <span class="strength-strip-chip">
      신강신약
      <span class="chip-strong">{{ bodyStrengthGradeLabel }}</span>
    </span>

    <!-- 2) 필요한 것(용신 rank1). 랭킹이 없는 명식(BALANCED 등)은 숨긴다. -->
    <span v-if="primaryUseGodChip" class="strength-strip-chip">
      필요한 것
      <span
        class="element-mini-tag"
        :style="{ background: primaryUseGodChip.elementColor }"
      >
        {{ primaryUseGodChip.elementHanja }}
      </span>
      {{ primaryUseGodChip.groupLabel }}
      <template v-if="primaryUseGodChip.earthFormShortLabel">
        · <span class="chip-strong">{{ primaryUseGodChip.earthFormShortLabel }}</span>
      </template>
    </span>

    <!-- 3) 거드는 기운(희신 rank2) -->
    <span v-if="secondaryUseGodChip" class="strength-strip-chip">
      <span
        class="element-mini-tag"
        :style="{ background: secondaryUseGodChip.elementColor }"
      >
        {{ secondaryUseGodChip.elementHanja }}
      </span>
      {{ secondaryUseGodChip.groupLabel }}이 거들어요
      <template v-if="secondaryUseGodChip.earthFormShortLabel">
        · <span class="chip-strong">{{ secondaryUseGodChip.earthFormShortLabel }}</span>
      </template>
    </span>

    <!-- 4) 득령 · 득지 · 득세 -->
    <span v-if="rootAchievementText" class="strength-strip-chip">
      {{ rootAchievementText }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { BodyStrengthAnalysis } from "@/types/api/webApiResponseResult/analysis/bodyStrength.type";
import type { UseGodAnalysis } from "@/types/api/webApiResponseResult/analysis/useGod.type";
import type { ChartTraits } from "@/types/api/webApiResponseResult/analysis/chartTraits.type";

import { elementMap } from "@/data/core/elements/elementMap";
import { bodyStrengthGaugeStepLabelMap } from "@/data/dotori/dotoriBodyStrengthCopy";
import { tenGodGroupDotoriCopyMap } from "@/data/dotori/dotoriTenGodGroupCopy";
import { resolveEarthClimateFormLabel } from "@/utils/saju/earthClimateFormLabel";
import type { TenGodGroupKey } from "@/types/api/webApiResponseResult/tenGods/enums/tenGodGroup.enum";

const props = defineProps<{
    // 계산 응답의 신강신약.
    bodyStrength: BodyStrengthAnalysis;
    // 계산 응답의 용신(그룹 랭킹 포함).
    useGod: UseGodAnalysis;
    // 계산 응답의 원국 특성(득령/득지/득세). 구버전 응답에는 없을 수 있어 optional.
    chartTraits?: ChartTraits | null;
}>();

// 등급 라벨: 극약~극왕 6단계 단일 원천(dotoriBodyStrengthCopy).
const bodyStrengthGradeLabel = computed<string>(
    () => bodyStrengthGaugeStepLabelMap[props.bodyStrength.grade]
);

interface UseGodChipData {
    elementHanja: string;
    elementColor: string;
    groupLabel: string;
    // 토 용신일 때 조토/습토 짧은 라벨. 토가 아니거나 한쪽으로 갈리지 않으면 null.
    earthFormShortLabel: string | null;
}

// groupRanking 에서 지정 rank 의 칩 데이터를 만든다. 랭킹이 없으면 null.
function buildUseGodChip(targetRank: number): UseGodChipData | null {
    const ranking = props.useGod.groupRanking;
    if (!ranking) {
        return null;
    }
    const entry = ranking.entries.find((candidate) => candidate.rank === targetRank);
    if (!entry) {
        return null;
    }
    const element = elementMap[entry.elementKey as keyof typeof elementMap];
    if (!element) {
        return null;
    }
    // 형태 권고는 랭킹 항목이 아니라 용신 후보(primaryUseGod / secondaryUseGod)에 붙어 온다.
    // 같은 오행의 후보를 찾아 그 usableForms 로 조토/습토 라벨을 정한다.
    const matchingCandidate = [props.useGod.primaryUseGod, props.useGod.secondaryUseGod]
        .find((candidate) => candidate?.elementKey === entry.elementKey);
    const earthFormLabel = resolveEarthClimateFormLabel(entry.elementKey, matchingCandidate?.usableForms);
    return {
        elementHanja: element.hanja,
        elementColor: `var(--dotori-element-${entry.elementKey})`,
        groupLabel: tenGodGroupDotoriCopyMap[entry.groupKey as TenGodGroupKey].termName,
        earthFormShortLabel: earthFormLabel?.shortLabel ?? null,
    };
}

const primaryUseGodChip = computed<UseGodChipData | null>(() => buildUseGodChip(1));
const secondaryUseGodChip = computed<UseGodChipData | null>(() => buildUseGodChip(2));

// 득령/득지/득세 성취 텍스트. chartTraits 가 없으면 칩 자체를 숨긴다.
const rootAchievementText = computed<string | null>(() => {
    const traits = props.chartTraits;
    if (!traits) {
        return null;
    }
    // 성취 표시는 목업의 기호 표기(○/×)를 따른다. 이모지가 아닌 일반 기호 문자다.
    // 득령/득지/득세는 계약 개편으로 chartTraits 바로 아래가 아니라
    // strengthPrinciples 블록 안에 있다 (chartTraits.type.ts 참고).
    const markOf = (achieved: boolean): string => (achieved ? "○" : "×");
    const principles = traits.strengthPrinciples;
    return `득령 ${markOf(principles.hasMonthCommand)} · 득지 ${markOf(principles.hasDayCommand)} · 득세 ${markOf(principles.hasMassSupport)}`;
});
</script>

<style scoped>
/* 목업 strength-strip 스타일. */
.strength-strip {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  padding: 2px 2px 4px;
  scrollbar-width: none;
}
.strength-strip::-webkit-scrollbar {
  display: none;
}
.strength-strip-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-line-tan-strong);
  border-radius: 6px;
  padding: 6px 12px;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--dotori-text-primary);
}
.strength-strip-chip .chip-strong {
  color: var(--dotori-accent-orange);
  font-weight: 800;
}
.element-mini-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 17px;
  height: 17px;
  border-radius: 4px;
  color: var(--dotori-text-on-brand);
  font-size: 10.5px;
  font-weight: 800;
}
</style>
