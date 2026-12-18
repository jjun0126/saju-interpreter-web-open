<!-- ============================================================
  사주 원국 카드 (도토리 리디자인, 목업1+2 통합판 2026-07-18)

  통합 배경:
  - 화면 통합 결정으로 원국 카드가 만세력 목업(여덟 알의 도토리)의 셀 스타일
    (픽셀 스프라이트 + 한글 이름 + 별칭 + 십신 칩)을 쓰고,
    상세 목업(app-redesign)의 보기 모드 탭(원국/대운 적용/세운 적용)을 유지한다.
  - 컬럼 순서: 시주-일주-월주-연주, 적용 시 그 오른쪽에 대운, 세운 순서로 붙는다
    (구 화면의 "왼쪽에 최신 기둥" 관례 폐기 — 2026-07-18 사용자 지정 순서).

  데이터:
  - 원국 4주 셀 데이터(pillarCards)는 useDotoriAnalysisCardData 가 만들어 내려준다.
  - 대운/세운 기둥은 적용 key(useCycleSelection)에서 이 컴포넌트가 만든다.

  프레젠테이션 전용:
  - 탭 클릭 의도만 이벤트로 올린다(적용/해제 상태머신은 부모 소유 — useCycleSelection).
  ============================================================ -->
<template>
  <div class="natal-chart-card">
    <div class="natal-chart-header">
      <span class="natal-chart-title">사주 원국</span>
      <div v-if="showViewTabs !== false && showInteractionTabs" class="chart-tab-group" aria-label="명식 보기 종류">
        <button
          type="button"
          class="chart-tab-button"
          :class="{ 'tab-active': activeTab === 'natal' }"
          @click="emit('selectNatalView')"
        >
          원국
        </button>
        <button
          type="button"
          class="chart-tab-button"
          :class="{ 'tab-active': activeTab === 'natalInteractions' }"
          @click="emit('selectNatalInteractionsView')"
        >
          합충형파해
        </button>
        <button
          type="button"
          class="chart-tab-button"
          :class="{ 'tab-active': activeTab === 'tenYearCycle' }"
          :disabled="!hasTenYearCycleData"
          @click="emit('applyTenYearCycleView')"
        >
          대운
        </button>
        <button
          type="button"
          class="chart-tab-button"
          :class="{ 'tab-active': activeTab === 'yearCycle' }"
          :disabled="!hasTenYearCycleData"
          @click="emit('applyYearCycleView')"
        >
          세운
        </button>
      </div>
      <!-- 실험실의 공개 경량 명식은 합충형파해를 보유하지 않으므로 기존 3탭을 유지한다. -->
      <div v-else-if="showViewTabs !== false && hasTenYearCycleData" class="chart-tab-group">
        <button type="button" class="chart-tab-button" :class="{ 'tab-active': chartViewMode === 'natal' }" @click="emit('selectNatalView')">원국</button>
        <button type="button" class="chart-tab-button" :class="{ 'tab-active': chartViewMode === 'tenYearCycle' }" @click="emit('applyTenYearCycleView')">대운 적용</button>
        <button type="button" class="chart-tab-button" :class="{ 'tab-active': chartViewMode === 'yearCycle' }" @click="emit('applyYearCycleView')">세운 적용</button>
      </div>
    </div>

    <div
      class="interaction-board"
      :class="{ 'has-interaction-lines': hasVisibleInteractionLines }"
      :style="activeConnectionAreaStyle"
    >
      <CycleInteractionLineOverlay
        v-if="showCycleInteractions"
        :display-mode="displayMode ?? 'korean'"
        :connector-layer-step-pixels="CONNECTOR_LAYER_STEP_PX"
        :cycle-heavenly-line-items="cycleHeavenlyLineItems"
        :cycle-earthly-line-items="cycleEarthlyLineItems"
        :cycle-heavenly-layer-count="cycleHeavenlyLayerCount"
        :cycle-earthly-layer-count="cycleEarthlyLayerCount"
      />

      <NatalInteractionLineOverlay
        v-if="showNatalInteractions"
        :display-mode="displayMode ?? 'korean'"
        :connector-layer-step-pixels="CONNECTOR_LAYER_STEP_PX"
        :heavenly-stem-combination-line-items="heavenlyStemCombinationLineItems"
        :heavenly-stem-clash-line-items="heavenlyStemClashLineItems"
        :earthly-branch-combination-line-items="earthlyBranchCombinationLineItems"
        :direction-combination-line-items="directionCombinationLineItems"
        :six-combination-line-items="sixCombinationLineItems"
        :earthly-branch-clash-line-items="earthlyBranchClashLineItems"
        :earthly-branch-breaking-line-items="earthlyBranchBreakingLineItems"
        :earthly-branch-harm-line-items="earthlyBranchHarmLineItems"
        :earthly-branch-resentment-line-items="earthlyBranchResentmentLineItems"
        :earthly-branch-penalty-line-items="earthlyBranchPenaltyLineItems"
        :heavenly-stem-combination-layer-count="heavenlyStemCombinationLayerCount"
        :heavenly-stem-clash-layer-count="heavenlyStemClashLayerCount"
        :earthly-branch-three-layer-count="earthlyBranchThreeLayerCount"
        :direction-combination-layer-count="directionCombinationLayerCount"
        :six-combination-layer-count="sixCombinationLayerCount"
        :earthly-branch-clash-layer-count="earthlyBranchClashLayerCount"
        :earthly-branch-breaking-layer-count="earthlyBranchBreakingLayerCount"
        :earthly-branch-harm-layer-count="earthlyBranchHarmLayerCount"
        :earthly-branch-resentment-layer-count="earthlyBranchResentmentLayerCount"
        :earthly-branch-penalty-layer-count="earthlyBranchPenaltyLayerCount"
        :top-offset-pixels="topPx"
        :bottom-offset-pixels="bottomPx"
      />

      <div
        class="pillars-grid"
        :style="{ gridTemplateColumns: `repeat(${displayColumns.length}, minmax(0, 1fr))` }"
      >
        <div
          v-for="column in displayColumns"
          :key="column.positionLabel"
          class="pillar-card-column"
          :class="{ 'cycle-column': column.isCycleColumn }"
        >
          <span class="pillar-position-label">{{ column.positionLabel }}</span>

          <DotoriGlyphIconCell
            :sprite-name="column.stemSpriteName"
            :label="column.stemLabel"
            :label-color="column.stemElementColor"
            :element-label="column.stemElementLabel"
            :nature-text="column.stemNature"
            :sprite-pixel-size="spritePixelSize"
            :emphasized="column.isDayMaster"
            :badge-text="column.isDayMaster ? '나' : null"
          />

          <DotoriGlyphIconCell
            :sprite-name="column.branchSpriteName"
            :label="column.branchLabel"
            :label-color="column.branchElementColor"
            :element-label="column.branchElementLabel"
            :nature-text="column.branchAnimal"
            :sprite-pixel-size="spritePixelSize"
          />

          <span class="ten-god-chip">{{ column.tenGodChipText }}</span>
          <HiddenStemStrip :stems="column.hiddenStems" :branch-key="column.branchKey" :display-mode="displayMode" />
        </div>
      </div>
    </div>

    <InteractionLineRuleLegend v-if="showInteractionTabs && hasVisibleInteractionLines" />

    <p v-if="(showNatalInteractions || showCycleInteractions) && !hasVisibleInteractionLines" class="interaction-empty">
      이 명식에서는 현재 선택한 범위에 표시할 합충형파해가 없어요.
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import HiddenStemStrip from "@/components/saju/natal/HiddenStemStrip.vue";
import type { ChartViewMode } from "@/types/chartViewMode";
import type { HeavenlyStemKey, EarthlyBranchKey } from "@/types/core/sajuPillars";
import type { DotoriPillarCardData } from "@/composables/saju/useDotoriAnalysisCardData";
import type { NatalInteractions } from "@/types/api/webApiResponseResult/interaction/natalInteractions.type";
import type {
    TenYearInteractionSnapshot,
    YearInteractionSnapshot,
} from "@/types/api/webApiResponseResult/cycleAnalysis/cycleAnalysis.type";

import { heavenlyStems } from "@/utils/core/pillars/heavenlyStems";
import { earthlyBranches } from "@/utils/core/pillars/earthlyBranches";
import type { DisplayMode } from "@/types/displayMode";
import { getCatalogDisplayText, getTenGodDisplayText, resolveLocaleFromDisplayMode } from "@/utils/sajuDisplayHelpers";
import {
    stemNatureAliasMap,
    branchZodiacAnimalMap,
} from "@/data/dotori/dotoriNatureCatalog";
import {
    stemSpriteNameMap,
    branchSpriteNameMap,
    type DotoriSpriteName,
} from "@/data/dotori/dotoriPixelSpriteCatalog";
import DotoriGlyphIconCell from "@/components/ui/DotoriGlyphIconCell.vue";
import NatalInteractionLineOverlay from "@/components/saju/natal/NatalInteractionLineOverlay.vue";
import CycleInteractionLineOverlay from "@/components/saju/natal/CycleInteractionLineOverlay.vue";
import InteractionLineRuleLegend from "@/components/saju/natal/InteractionLineRuleLegend.vue";
import { useNatalInteractionLines } from "@/composables/saju/useNatalInteractionLines";
import { useCycleInteractionLines } from "@/composables/saju/useCycleInteractionLines";
import { CONNECTOR_LAYER_STEP_PX } from "@/utils/interactionLineLayout";
import type { DotoriChartTab } from "@/types/dotoriChartTab";

const props = defineProps<{
    // 원국 4주 셀 데이터(useDotoriAnalysisCardData 산출).
    pillarCards: DotoriPillarCardData[];
    displayMode?: DisplayMode;
    // 현재 보기 모드(natal / tenYearCycle / yearCycle). 부모(useCycleSelection)가 소유.
    chartViewMode: ChartViewMode;
    // 대운 데이터 존재 여부(없으면 탭 자체를 숨긴다).
    hasTenYearCycleData: boolean;
    // 전체 개인 스냅샷 화면에서만 4탭과 연결선을 활성화한다.
    showInteractionTabs?: boolean;
    showViewTabs?: boolean;
    activeTab?: DotoriChartTab;
    natalInteractions?: NatalInteractions;
    cycleInteractionSnapshot?: TenYearInteractionSnapshot | YearInteractionSnapshot;
    // 적용 중인 대운 기둥 key (tenYearCycle/yearCycle 모드에서 유효).
    tenYearCycleStemKey?: string;
    tenYearCycleBranchKey?: string;
    tenYearCycleHeavenlyTenGodKey?: string;
    tenYearCycleEarthlyTenGodKey?: string;
    // 적용 중인 세운 기둥 key (yearCycle 모드에서 유효).
    yearCycleStemKey?: string;
    yearCycleBranchKey?: string;
    yearCycleHeavenlyTenGodKey?: string;
    yearCycleEarthlyTenGodKey?: string;
}>();

const emit = defineEmits<{
    // 원국 탭 클릭(적용 해제).
    (eventName: "selectNatalView"): void;
    // 원국 글자 간 합충형파해 탭 클릭.
    (eventName: "selectNatalInteractionsView"): void;
    // 대운 적용 탭 클릭.
    (eventName: "applyTenYearCycleView"): void;
    // 세운 적용 탭 클릭.
    (eventName: "applyYearCycleView"): void;
}>();

// 일간 자리도 선택한 언어로 표시하되, 십성 판정과 기둥 순서는 바꾸지 않는다.
const dayMasterLabel = computed(() => ({ korean: "일간", hanja: "日干", english: "Day Master", japanese: "日主" })[props.displayMode ?? "korean"]);

const pillarIndexMap = { hour: 0, day: 1, month: 2, year: 3 } as const;
const activePillarIndexMap = computed<Record<string, number>>(() => ({
    ...pillarIndexMap,
    tenYearCycle: 4,
    yearCycle: 5,
}));

const showNatalInteractions = computed<boolean>(() =>
    props.showInteractionTabs === true
    && props.activeTab === "natalInteractions"
    && props.natalInteractions !== undefined);
const showCycleInteractions = computed<boolean>(() =>
    props.showInteractionTabs === true
    && (props.activeTab === "tenYearCycle" || props.activeTab === "yearCycle")
    && props.cycleInteractionSnapshot !== undefined);

const {
    heavenlyStemCombinationLineItems,
    heavenlyStemClashLineItems,
    earthlyBranchCombinationLineItems,
    directionCombinationLineItems,
    sixCombinationLineItems,
    earthlyBranchClashLineItems,
    earthlyBranchBreakingLineItems,
    earthlyBranchHarmLineItems,
    earthlyBranchResentmentLineItems,
    earthlyBranchPenaltyLineItems,
    heavenlyStemCombinationLayerCount,
    heavenlyStemClashLayerCount,
    earthlyBranchThreeLayerCount,
    directionCombinationLayerCount,
    sixCombinationLayerCount,
    earthlyBranchClashLayerCount,
    earthlyBranchBreakingLayerCount,
    earthlyBranchHarmLayerCount,
    earthlyBranchResentmentLayerCount,
    earthlyBranchPenaltyLayerCount,
    topPx,
    bottomPx,
    connectionAreaStyle,
} = useNatalInteractionLines({
    natalInteractions: () => props.natalInteractions as NatalInteractions,
    pillarIndexMap,
});

const {
    cycleHeavenlyLineItems,
    cycleEarthlyLineItems,
    cycleHeavenlyLayerCount,
    cycleEarthlyLayerCount,
    cycleConnectionAreaStyle,
} = useCycleInteractionLines({
    chartViewMode: () => props.chartViewMode,
    cycleInteractionSnapshot: () => props.cycleInteractionSnapshot,
    isCycleMode: () => showCycleInteractions.value,
    gridColCount: () => displayColumns.value.length,
    activePillarIndexMap: () => activePillarIndexMap.value,
});

const activeConnectionAreaStyle = computed(() => {
    if (showNatalInteractions.value) return connectionAreaStyle.value;
    if (showCycleInteractions.value) return cycleConnectionAreaStyle.value;
    return { paddingTop: "0px", paddingBottom: "0px" };
});

const hasVisibleInteractionLines = computed<boolean>(() => {
    if (showNatalInteractions.value) {
        return heavenlyStemCombinationLineItems.value.length
            + heavenlyStemClashLineItems.value.length
            + earthlyBranchCombinationLineItems.value.length
            + directionCombinationLineItems.value.length
            + sixCombinationLineItems.value.length
            + earthlyBranchClashLineItems.value.length
            + earthlyBranchBreakingLineItems.value.length
            + earthlyBranchHarmLineItems.value.length
            + earthlyBranchResentmentLineItems.value.length
            + earthlyBranchPenaltyLineItems.value.length > 0;
    }
    if (showCycleInteractions.value) {
        return cycleHeavenlyLineItems.value.length + cycleEarthlyLineItems.value.length > 0;
    }
    return false;
});

// ============================================================
// 표시 컬럼 조립: 시-일-월-연 + (대운) + (세운)
// ============================================================

interface DotoriNatalColumn {
    hiddenStems?: { key: string; role: string }[];
    branchKey?: string;
    positionLabel: string;
    isDayMaster: boolean;
    isCycleColumn: boolean;
    stemSpriteName: DotoriSpriteName | null;
    stemLabel: string;
    stemNature: string;
    stemElementColor: string;
    stemElementLabel: string;
    branchSpriteName: DotoriSpriteName | null;
    branchLabel: string;
    branchAnimal: string;
    branchElementColor: string;
    branchElementLabel: string;
    tenGodChipText: string;
}

// 대운/세운 기둥 컬럼을 적용 key 로부터 만든다. 십신 key 가 없으면 그 부분은 비워 둔다.
function buildCycleColumn(
    positionLabel: string,
    stemKey: HeavenlyStemKey,
    branchKey: EarthlyBranchKey,
    heavenlyTenGodKey: string | undefined,
    earthlyTenGodKey: string | undefined
): DotoriNatalColumn {
    const stemCatalog = heavenlyStems[stemKey];
    const branchCatalog = earthlyBranches[branchKey];
    const displayMode = props.displayMode ?? "korean";
    const locale = resolveLocaleFromDisplayMode(displayMode);
    const heavenlyTenGodLabel = getTenGodDisplayText(heavenlyTenGodKey, displayMode, locale);
    const earthlyTenGodLabel = getTenGodDisplayText(earthlyTenGodKey, displayMode, locale);
    return {
        positionLabel,
        branchKey,
        isDayMaster: false,
        isCycleColumn: true,
        stemSpriteName: stemSpriteNameMap[stemKey],
        stemLabel: getCatalogDisplayText(stemCatalog, displayMode),
        stemNature: stemNatureAliasMap[stemKey],
        stemElementColor: `var(--dotori-element-${stemCatalog.element.key})`,
        stemElementLabel: getCatalogDisplayText(stemCatalog.element, displayMode),
        branchSpriteName: branchSpriteNameMap[branchKey],
        branchLabel: getCatalogDisplayText(branchCatalog, displayMode),
        branchAnimal: branchZodiacAnimalMap[branchKey],
        branchElementColor: `var(--dotori-element-${branchCatalog.element.key})`,
        branchElementLabel: getCatalogDisplayText(branchCatalog.element, displayMode),
        tenGodChipText: [heavenlyTenGodLabel, earthlyTenGodLabel]
            .filter((label) => label !== "")
            .join(" · "),
    };
}

const displayColumns = computed<DotoriNatalColumn[]>(() => {
    // 원국 4주(시-일-월-연). 십신 칩은 일간 자리만 "일간 · {지지십신}" 표기.
    const columns: DotoriNatalColumn[] = props.pillarCards.map((card) => ({
        positionLabel: card.positionLabel,
        hiddenStems: card.hiddenStems ?? [],
        isDayMaster: card.isDayMaster,
        isCycleColumn: false,
        stemSpriteName: card.stemSpriteName,
        stemLabel: card.stemLabel,
        stemNature: card.stemNature,
        stemElementColor: card.stemElementColor,
        stemElementLabel: card.stemElementLabel,
        branchSpriteName: card.branchSpriteName,
        branchLabel: card.branchLabel,
        branchAnimal: card.branchAnimal,
        branchElementColor: card.branchElementColor,
        branchElementLabel: card.branchElementLabel,
        tenGodChipText: card.tenGodChipTextOverride ?? (card.isDayMaster
            ? `${dayMasterLabel.value} · ${card.branchTenGodLabel}`
            : `${card.stemTenGodLabel} · ${card.branchTenGodLabel}`),
    }));

    // 적용 순서(2026-07-18 지정): ...연주 -> 대운 -> 세운 (오른쪽으로 시간이 확장).
    const viewMode = props.showInteractionTabs ? props.activeTab : props.chartViewMode;
    if (
        (viewMode === "tenYearCycle" || viewMode === "yearCycle") &&
        props.tenYearCycleStemKey &&
        props.tenYearCycleBranchKey
    ) {
        columns.push(
            buildCycleColumn(
                "대운",
                props.tenYearCycleStemKey as HeavenlyStemKey,
                props.tenYearCycleBranchKey as EarthlyBranchKey,
                props.tenYearCycleHeavenlyTenGodKey,
                props.tenYearCycleEarthlyTenGodKey
            )
        );
    }
    if (
        viewMode === "yearCycle" &&
        props.yearCycleStemKey &&
        props.yearCycleBranchKey
    ) {
        columns.push(
            buildCycleColumn(
                "세운",
                props.yearCycleStemKey as HeavenlyStemKey,
                props.yearCycleBranchKey as EarthlyBranchKey,
                props.yearCycleHeavenlyTenGodKey,
                props.yearCycleEarthlyTenGodKey
            )
        );
    }
    return columns;
});

// 스프라이트 크기: 컬럼이 늘수록 셀이 좁아지므로 단계적으로 줄인다(4열 40px / 5열 34px / 6열 30px).
const spritePixelSize = computed<number>(() => {
    const columnCount = displayColumns.value.length;
    if (columnCount <= 4) {
        return 40;
    }
    if (columnCount === 5) {
        return 34;
    }
    return 30;
});
</script>

<style scoped>
/* 카드 틀은 상세 목업(natal-chart-card), 셀은 만세력 목업(glyph-icon-card) 스타일.
   셀 스타일은 공용 컴포넌트(DotoriGlyphIconCell)로 옮겼고 여기에는 카드 틀만 남는다. */
.natal-chart-card {
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-line-tan);
  border-radius: 6px;
  padding: 16px;
}
.natal-chart-header {
  display: flex;
  align-items: center;
  margin-bottom: 14px;
}
.natal-chart-title {
  font-size: 15.5px;
  font-weight: 800;
  flex: 1;
  color: var(--dotori-text-primary);
}
.chart-tab-group {
  display: flex;
  background: var(--dotori-background-cream);
  border-radius: 6px;
  padding: 3px;
  gap: 2px;
}
.chart-tab-button {
  font-size: 12px;
  font-weight: 700;
  font-family: inherit;
  border: none;
  background: transparent;
  color: var(--dotori-text-muted);
  border-radius: 4px;
  padding: 6px 10px;
  cursor: pointer;
}
.chart-tab-button.tab-active {
  background: var(--dotori-brand-brown);
  color: var(--dotori-text-on-brand);
}
.chart-tab-button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}
.interaction-board {
  position: relative;
  /* 선과 기둥은 같은 프레임에서 이동해야 선택 전환 중 선이 카드 위로 들어가지 않는다. */
  --interaction-column-gap: 7px;
  isolation: isolate;
}
.interaction-board.has-interaction-lines {
  /* 연결 영역과 헤더·범례 사이의 간격. */
  margin-block: 20px;
}
.pillars-grid {
  display: grid;
  gap: 7px;
}
.pillar-card-column {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: 6px;
  /* 안쪽 여백을 대운·세운 칸에만 주면 그 칸의 글자 줄과 십성 칩이 원국 네 칸보다
     4px 씩 내려앉아, 나란히 놓인 여섯 칸의 가로줄이 서로 어긋나 보인다.
     배경을 칠하지 않는 원국 칸에도 같은 여백을 주어 여섯 칸이 같은 선에서
     시작하고 끝나게 한다. box-sizing 은 전역 리셋에서 border-box 라 칸 폭은
     그대로 1fr 을 나눠 갖는다. */
  padding: 4px 2px;
}
/* 대운/세운 기둥: 원국과 구분되게 크림 배경 패널로 살짝 감싼다.
   여백은 위 공통 규칙이 이미 갖고 있으므로 여기서는 면과 모서리만 얹는다. */
.pillar-card-column.cycle-column {
  background: var(--dotori-background-cream);
  border-radius: 6px;
}
.pillar-position-label {
  text-align: center;
  font-size: 11.5px;
  font-weight: 700;
  color: var(--dotori-text-muted);
  letter-spacing: 0.05em;
}
/* 글자 셀(.glyph-icon-card 계열)의 면·테두리·글자 크기는 공용 컴포넌트
   DotoriGlyphIconCell 이 소유한다(2026-08-24 분리). 여기에 다시 적으면 두 벌이 된다. */
.ten-god-chip {
  text-align: center;
  font-size: 11.5px;
  font-weight: 700;
  color: var(--dotori-text-secondary);
  background: var(--dotori-background-cream);
  border-radius: 4px;
  padding: 4px 0;
}
.pillar-card-column.cycle-column .ten-god-chip {
  background: var(--dotori-surface-white);
}
.interaction-empty {
  margin: 10px 0 0;
  text-align: center;
  color: var(--dotori-text-muted);
  font-size: 12px;
  font-weight: 700;
}

@media (max-width: 560px) {
  .natal-chart-header {
    align-items: stretch;
    flex-direction: column;
    gap: 10px;
  }
  .chart-tab-group {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
  }
  .chart-tab-button {
    padding: 7px 3px;
    white-space: nowrap;
  }
}
</style>
