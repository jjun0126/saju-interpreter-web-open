<template>
  <section v-if="bands.length > 0" class="cycle-selector" aria-label="대운과 세운 선택">
    <header class="cycle-topline">
      <b>대운</b>
      <span v-if="directionText || readOnly">{{ [directionText, readOnly ? "현재 대운·올해 세운" : ""].filter(Boolean).join(" · ") }}</span>
    </header>
    <div ref="bandStrip" class="cycle-strip">
      <button
        v-for="(band, bandIndex) in bands"
        :key="band.index"
        type="button"
        class="cycle-button"
        :disabled="readOnly"
        :class="{ selected: bandIndex === selectedBandIndex }"
        :aria-pressed="bandIndex === selectedBandIndex"
        @click="emit('selectTenYear', bandIndex)"
      >
        <SajuCycleIconPillar
          :stem-key="band.heavenlyStemKey"
          :branch-key="band.earthlyBranchKey"
          compact
        />
        <strong><ColoredGanjiLabel :display-mode="displayMode" :stem-key="band.heavenlyStemKey" :branch-key="band.earthlyBranchKey" /></strong>
        <small>{{ formatTenYearCycleStartLabel(band) }}</small>
        <CycleFortuneGradeLabel :grade="cycleAnalysis?.tenYearCycleSnapshots?.[String(band.index)]?.fortuneGrade?.grade" />
      </button>
    </div>

    <header class="cycle-topline cycle-year-heading">
      <b>세운</b>
      <span>{{ selectedBandTitle }} · 2월 4일경 입춘부터</span>
    </header>
    <div ref="yearStrip" class="cycle-strip">
      <button
        v-for="yearItem in displayYears"
        :key="yearItem.year"
        type="button"
        class="cycle-button"
        :disabled="readOnly"
        :class="{ selected: yearItem.year === selectedYear }"
        :aria-pressed="yearItem.year === selectedYear"
        @click="emit('selectYear', yearItem.year)"
      >
        <SajuCycleIconPillar
          :stem-key="yearItem.heavenlyStemKey"
          :branch-key="yearItem.earthlyBranchKey"
          compact
        />
        <strong><ColoredGanjiLabel :display-mode="displayMode" :stem-key="yearItem.heavenlyStemKey" :branch-key="yearItem.earthlyBranchKey" /></strong>
        <small>{{ yearItem.year }}년</small>
        <CycleFortuneGradeLabel :grade="cycleAnalysis?.yearSnapshots?.[String(yearItem.year)]?.fortuneGrade?.grade" />
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { DisplayMode } from "@/types/displayMode";
import ColoredGanjiLabel from "@/components/saju/cycle/ColoredGanjiLabel.vue";
import CycleFortuneGradeLabel from "@/components/saju/cycle/CycleFortuneGradeLabel.vue";
import type { CycleAnalysisData } from "@/types/api/webApiResponseResult/cycleAnalysis/cycleAnalysis.type";
import { formatTenYearCycleStartLabel } from "@/utils/saju/cycleTimingDisplay";
import type { TenYearBand } from "@/types/api/webApiResponseResult/cycle/tenYearCycle.type";
import type { YearCycleItem } from "@/types/api/webApiResponseResult/cycle/yearCycle.type";
import SajuCycleIconPillar from "@/components/saju/cycle/SajuCycleIconPillar.vue";
import { orderYearCyclesRightToLeft } from "@/utils/saju/cycleDisplayOrder";
import { useCycleStripFocus } from "@/composables/saju/useCycleStripFocus";

const props = defineProps<{
  cycleAnalysis?: CycleAnalysisData;
  bands: TenYearBand[];
  years: YearCycleItem[];
  selectedBandIndex: number;
  selectedYear: number | null;
  selectedBandTitle: string;
  directionText: string;
  readOnly?: boolean;
  displayMode?: DisplayMode;
}>();

const emit = defineEmits<{
  (eventName: "selectTenYear", bandIndex: number): void;
  (eventName: "selectYear", year: number): void;
}>();

const displayYears = computed(() => orderYearCyclesRightToLeft(props.years));
const bandStrip = useCycleStripFocus(() => [props.bands, props.selectedBandIndex]);
const yearStrip = useCycleStripFocus(() => [props.years, props.selectedYear]);

</script>

<style scoped>
.cycle-selector {
  display: grid;
  min-width: 0;
  gap: 5px;
  padding: 8px;
  border: 1px solid var(--dotori-line-tan);
  border-radius: 6px;
  background: var(--dotori-surface-white);
}
.cycle-topline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.cycle-topline > span {
  color: var(--dotori-text-muted);
  font-size: 10px;
  text-align: right;
}
.cycle-topline b {
  font-size: 13px;
  font-weight: 900;
}
.cycle-year-heading {
  margin-top: 1px;
}
.cycle-strip {
  display: flex;
  max-width: 100%;
  gap: 5px;
  overflow-x: auto;
  padding-bottom: 2px;
  overscroll-behavior-inline: contain;
}
.cycle-button {
  display: flex;
  width: 80px;
  flex: none;
  flex-direction: column;
  gap: 1px;
  align-items: center;
  padding: 4px;
  border: 1px solid var(--dotori-line-tan);
  border-radius: 4px;
  background: var(--dotori-surface-warm-tint);
  color: var(--dotori-text-primary);
  font: inherit;
}
.cycle-button.selected {
  border: 2px solid var(--dotori-brand-brown);
  background: var(--dotori-background-cream);
}
.cycle-button small {
  color: var(--dotori-text-muted);
  font-size: 9px;
  line-height: 1.3;
}
.cycle-button strong {
  color: var(--dotori-text-primary);
  font-size: 13px;
  font-weight: 900;
}
</style>
