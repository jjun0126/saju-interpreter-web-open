<template>
  <div class="dotori-snapshot-view">
    <template v-if="captureSection !== 'details'">
      <ProfileHeader
        v-if="profile"
        class="dotori-mobile-card-width"
        :profile="profile"
        :day-pillar-character-name="dayPillarCharacterName"
        :day-pillar-label="dayPillarLabel"
        :day-stem-key="analysis.fourPillars.day.heavenly.key"
        :day-branch-key="analysis.fourPillars.day.earthly.key"
      />

      <DotoriBasicInfoCard
        v-if="profile"
        class="dotori-mobile-card-width"
        :basic-information="analysis.basicInformation"
      />

      <DotoriNatalChartCard
        class="dotori-mobile-card-width"
        :pillar-cards="displayPillarCards"
        :display-mode="displayMode"
        :chart-view-mode="chartViewMode"
        show-interaction-tabs
        :show-view-tabs="!captureMode"
        :active-tab="activeChartTab"
        :natal-interactions="analysis.natalInteractions"
        :cycle-interaction-snapshot="appliedCycleSnapshot"
        :has-ten-year-cycle-data="hasTenYearCycle"
        :ten-year-cycle-stem-key="appliedTenYearStemKey"
        :ten-year-cycle-branch-key="appliedTenYearBranchKey"
        :ten-year-cycle-heavenly-ten-god-key="appliedTenYearHeavenlyTenGodKey"
        :ten-year-cycle-earthly-ten-god-key="appliedTenYearEarthlyTenGodKey"
        :year-cycle-stem-key="appliedYearCycleStemKey"
        :year-cycle-branch-key="appliedYearCycleBranchKey"
        :year-cycle-heavenly-ten-god-key="appliedYearCycleHeavenlyTenGodKey"
        :year-cycle-earthly-ten-god-key="appliedYearCycleEarthlyTenGodKey"
        @select-natal-view="selectNatalTab"
        @select-natal-interactions-view="selectNatalInteractionsTab"
        @apply-ten-year-cycle-view="selectTenYearTab"
        @apply-year-cycle-view="selectYearTab"
      />

      <slot name="afterNatal" />

      <DotoriCycleSnapshotSelector
        v-if="!hideNatalCards"
        class="dotori-mobile-card-width"
        :cycle-analysis="analysis.cycleAnalysis"
        :bands="sortedTenYearCycleBands"
        :years="currentYearCycleItems"
        :selected-band-index="selectedTenYearCycleIndex"
        :selected-year="selectedYearCycleYear"
        :selected-band-title="yearCycleSectionTitle"
        :display-mode="displayMode"
        :direction-text="directionText"
        :read-only="publicPreview"
        @select-ten-year="selectTenYearCycle"
        @select-year="selectYearCycle"
      />

      <DotoriStrengthStrip
        v-if="!hideNatalCards && analysis.bodyStrength?.grade && analysis.useGod"
        class="dotori-mobile-card-width"
        :body-strength="analysis.bodyStrength"
        :use-god="analysis.useGod"
        :chart-traits="analysis.chartTraits"
      />

    </template>

    <template v-if="captureSection !== 'chart'">
      <ManseryeokElementFlowCard
        v-if="!hideNatalCards && tenGodGroupNodes.length === 5"
        class="dotori-mobile-card-width"
        :group-nodes="tenGodGroupNodes"
      />
      <ManseryeokBodyStrengthCard
        v-if="!hideNatalCards && bodyStrengthGuideCopy"
        class="dotori-mobile-card-width"
        :grade="analysis.bodyStrength.grade"
        :guide-copy="bodyStrengthGuideCopy"
        :root-badges="rootBadges"
      />
      <!-- 조후 카드는 상세 캡처 영역에서 신강신약 카드 바로 아래에 배치한다.
           원국 카드 숨김 설정과 자료 유무를 함께 확인해 제목만 남는 빈 카드를 방지한다. -->
      <section
        v-if="!hideNatalCards && climateGauge"
        class="natal-climate-card dotori-mobile-card-width"
      >
        <h2 class="natal-climate-title">조후</h2>
        <ReadingClimateGauge class="natal-climate-gauge" :data="climateGauge" :show-summary="false" :show-caption="false" />
      </section>
      <ManseryeokUseGodCard
        v-if="!hideNatalCards && useGodSeedCards.length > 0"
        class="dotori-mobile-card-width"
        :seed-cards="useGodSeedCards"
      />

      <slot :visual-data="visualData" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { buildClimateGaugeData } from "@/utils/interpretation/buildClimateGaugeData";
import { getNatalPillar } from "@/utils/saju/natalPillars";
import { computed, ref, watch } from "vue";
import type { DisplayMode } from "@/types/displayMode";
import { getGanjiDisplayText, resolveLocaleFromDisplayMode } from "@/utils/sajuDisplayHelpers";
import type { ProfileResponse } from "@/types/profile";
import type { SajuAnalysisResponse } from "@/types/api/webApiResponseResult/sajuResponse.type";
import type { LifeFlowGrade } from "@/types/api/webApiResponseResult/lifeFlow/lifeFlow.type";
import type {
  ChapterVisualData,
  ElementNeedGapItem,
  ElementStrengthBalanceItem,
  LuckGradeBandItem,
  YearLuckGradeItem,
} from "@/types/interpretation";
import type { DotoriChartTab } from "@/types/dotoriChartTab";
import { heavenlyStems } from "@/utils/core/pillars/heavenlyStems";
import { earthlyBranches } from "@/utils/core/pillars/earthlyBranches";
import { buildDayPillarCharacterName } from "@/utils/dotori/dotoriDayPillarCharacter";
import { useCycleSelection } from "@/composables/saju/useCycleSelection";
import { FORTUNE_GRADES } from "@/utils/saju/cycleFortuneGradeDisplay";
import { findCurrentTenYearCycle } from "@/utils/saju/cycleDisplayOrder";
import { useDotoriAnalysisCardData } from "@/composables/saju/useDotoriAnalysisCardData";
import { datingDayPillarCards } from "@/utils/dating/datingChartDisclosure";
import ProfileHeader from "@/components/saju/ProfileHeader.vue";
import DotoriBasicInfoCard from "@/components/saju/detail/DotoriBasicInfoCard.vue";
import DotoriNatalChartCard from "@/components/saju/detail/DotoriNatalChartCard.vue";
import DotoriCycleSnapshotSelector from "@/components/saju/detail/DotoriCycleSnapshotSelector.vue";
import DotoriStrengthStrip from "@/components/saju/detail/DotoriStrengthStrip.vue";
import ReadingClimateGauge from "@/components/interpretation/ReadingClimateGauge.vue";
import ManseryeokElementFlowCard from "@/components/saju/manseryeok/ManseryeokElementFlowCard.vue";
import ManseryeokBodyStrengthCard from "@/components/saju/manseryeok/ManseryeokBodyStrengthCard.vue";
import ManseryeokUseGodCard from "@/components/saju/manseryeok/ManseryeokUseGodCard.vue";

type SnapshotProfile = Pick<
  ProfileResponse,
  "name" | "birthDate" | "birthHour" | "birthMinute" | "gender" | "calendarType"
>;

const props = withDefaults(defineProps<{
  profile?: SnapshotProfile;
  analysis: SajuAnalysisResponse;
  hideNatalCards?: boolean;
  dayPillarOnly?: boolean;
  captureMode?: boolean;
  captureSection?: "chart" | "details";
  publicPreview?: boolean;
  displayMode?: DisplayMode;
}>(), {
  hideNatalCards: false,
  displayMode: "korean",
});

const analysisRef = computed(() => props.analysis);
const activeChartTab = ref<DotoriChartTab>(props.publicPreview || props.captureMode ? "natalInteractions" : "natal");

const dayPillarCharacterName = computed(() => buildDayPillarCharacterName(
  props.analysis.fourPillars.day.heavenly.key,
  props.analysis.fourPillars.day.earthly.key,
));
const dayPillarLabel = computed(() => {
  const day = props.analysis.fourPillars.day;
  return `${getGanjiDisplayText(`${day.heavenly.key}${day.earthly.key}`, props.displayMode, resolveLocaleFromDisplayMode(props.displayMode))}일주`;
});

const {
  hasTenYearCycle,
  sortedTenYearCycleBands,
  selectedTenYearCycleIndex,
  directionText,
  yearCycleSectionTitle,
  currentYearCycleItems,
  selectedYearCycleYear,
  chartViewMode,
  appliedTenYearStemKey,
  appliedTenYearBranchKey,
  appliedTenYearHeavenlyTenGodKey,
  appliedTenYearEarthlyTenGodKey,
  appliedYearCycleStemKey,
  appliedYearCycleBranchKey,
  appliedYearCycleHeavenlyTenGodKey,
  appliedYearCycleEarthlyTenGodKey,
  appliedCycleSnapshot,
  initializeSelection,
  handleSelectTenYearCycle,
  handleSelectYearCycle,
  handleApplyTenYearCycleView,
  handleApplyYearCycleView,
  handleClearApplied,
} = useCycleSelection({ parsedAnalysis: () => analysisRef.value });

function selectNatalTab(): void {
  activeChartTab.value = "natal";
  handleClearApplied();
}
function selectNatalInteractionsTab(): void {
  activeChartTab.value = "natalInteractions";
  handleClearApplied();
}
function selectTenYearTab(): void {
  activeChartTab.value = "tenYearCycle";
  handleApplyTenYearCycleView();
}
function selectYearTab(): void {
  activeChartTab.value = "yearCycle";
  handleApplyYearCycleView();
}
function selectTenYearCycle(bandIndex: number): void {
  if (props.publicPreview) return;
  handleSelectTenYearCycle(bandIndex);
}
function selectYearCycle(year: number): void {
  if (props.publicPreview) return;
  handleSelectYearCycle(year);
}

watch(analysisRef, () => {
  activeChartTab.value = props.publicPreview || props.captureMode ? "natalInteractions" : "natal";
  initializeSelection();
}, { immediate: true });

const {
  pillarCards,
  tenGodGroupNodes,
  bodyStrengthGuideCopy,
  rootBadges,
  useGodSeedCards,
} = useDotoriAnalysisCardData({
  analysisResponse: () => analysisRef.value,
  displayMode: () => props.displayMode,
});
const displayPillarCards = computed(() => props.dayPillarOnly
  ? datingDayPillarCards(props.analysis.fourPillars.day.heavenly.key, props.analysis.fourPillars.day.earthly.key, props.displayMode)
  : pillarCards.value);

const themeGradeDisplay = (grade: LifeFlowGrade | undefined): {
  label: "좋음" | "보통" | "주의";
  level: 1 | 2 | 3;
} | null => {
  if (!grade) return null;
  if (grade === "exceptionallyAuspicious" || grade === "highlyAuspicious" || grade === "auspicious") {
    return { label: "좋음", level: 3 };
  }
  if (grade === "neutral") return { label: "보통", level: 2 };
  return { label: "주의", level: 1 };
};
const ELEMENT_LABELS: Record<string, string> = {
  wood: "나무", fire: "불", earth: "흙", metal: "쇠", water: "물",
};

const luckGradeBands = computed<LuckGradeBandItem[]>(() => {
  const snapshots = props.analysis.cycleAnalysis?.tenYearCycleSnapshots ?? {};
  const currentBandIndex = findCurrentTenYearCycle(props.analysis.tenYearCycle?.bands ?? [], new Date().getFullYear())?.index ?? null;
  return (props.analysis.tenYearCycle?.bands ?? []).flatMap((band) => {
    const grade = FORTUNE_GRADES[snapshots[String(band.index)]?.fortuneGrade?.grade ?? ""];
    return grade ? [{
      bandIndex: band.index,
      startAt: band.startAt,
      endAt: band.endAt,
      startYear: band.startYear,
      endYear: band.endYear,
      startAge: band.startAge,
      endAge: band.endAge,
      gradeLabel: grade.label,
      gradeLevel: grade.level,
      isCurrentBand: band.index === currentBandIndex,
      heavenlyStemKey: band.heavenlyStemKey,
      earthlyBranchKey: band.earthlyBranchKey,
    }] : [];
  });
});

const yearLuckGrades = computed<YearLuckGradeItem[]>(() => {
  const currentYear = new Date().getFullYear();
  const snapshots = props.analysis.cycleAnalysis?.yearSnapshots ?? {};
  const items: YearLuckGradeItem[] = [];
  const relationshipByYear = new Map(
    (props.analysis.lifeFlow?.relationship?.years ?? []).map((item) => [item.year, item]),
  );
  const wealthByYear = new Map(
    (props.analysis.lifeFlow?.wealth?.years ?? []).map((item) => [item.year, item]),
  );
  for (let offset = -1; offset <= 4; offset += 1) {
    const year = currentYear + offset;
    const snapshot = snapshots[String(year)];
    const grade = FORTUNE_GRADES[snapshot?.fortuneGrade?.grade ?? ""];
    if (snapshot && grade) {
      const relationshipGrade = themeGradeDisplay(relationshipByYear.get(year)?.qualityGrade);
      const wealthGrade = themeGradeDisplay(wealthByYear.get(year)?.qualityGrade);
      items.push({
        year,
        gradeLabel: grade.label,
        gradeLevel: grade.level,
        isCurrentYear: year === currentYear,
        heavenlyStemKey: snapshot.heavenlyStemKey,
        earthlyBranchKey: snapshot.earthlyBranchKey,
        relationshipGradeLabel: relationshipGrade?.label,
        relationshipGradeLevel: relationshipGrade?.level,
        wealthGradeLabel: wealthGrade?.label,
        wealthGradeLevel: wealthGrade?.level,
      });
    }
  }
  return items;
});

const climateGauge = computed(() => buildClimateGaugeData(props.analysis.distribution?.climateGroup));

const elementNeedGaps = computed<ElementNeedGapItem[]>(() => {
  const gap = props.analysis.distribution?.seasonalGap;
  if (!gap) return [];
  const order = ["wood", "fire", "earth", "metal", "water"] as const;
  let primary: string | null = null;
  let largest = 0;
  for (const key of order) {
    if ((gap[key]?.gap ?? 0) > largest) {
      largest = gap[key]?.gap ?? 0;
      primary = key;
    }
  }
  return order.flatMap((key) => gap[key] ? [{
    elementKey: key,
    elementLabel: ELEMENT_LABELS[key] ?? key,
    needStrength: gap[key].needStrength,
    actualStrength: gap[key].actualStrength,
    isPrimaryDeficit: key === primary,
  }] : []);
});

const elementStrengthBalance = computed<ElementStrengthBalanceItem[]>(() => {
  const ratio = props.analysis.distribution?.elementRatio;
  if (!ratio) return [];
  const counts: Record<string, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  for (const position of ["year", "month", "day", "hour"] as const) {
    const pillar = getNatalPillar(props.analysis.fourPillars, position);
    if (!pillar) continue;
    const stemElement = heavenlyStems[pillar.heavenly.key]?.element?.key;
    const branchElement = earthlyBranches[pillar.earthly.key]?.element?.key;
    if (stemElement in counts) counts[stemElement] += 1;
    if (branchElement in counts) counts[branchElement] += 1;
  }
  return (["wood", "fire", "earth", "metal", "water"] as const).map((key) => ({
    elementKey: key,
    elementLabel: ELEMENT_LABELS[key] ?? key,
    color: `var(--dotori-element-${key})`,
    letterCount: counts[key],
    strengthPercent: (ratio[key] ?? 0) * 100,
  }));
});

const visualData = computed<ChapterVisualData>(() => ({
  luckGradeBands: luckGradeBands.value,
  yearLuckGrades: yearLuckGrades.value,
  relationshipLifeFlowYears: props.analysis.lifeFlow?.relationship?.years ?? [],
  wealthLifeFlowYears: props.analysis.lifeFlow?.wealth?.years ?? [],
  climateGauge: climateGauge.value,
  elementNeedGaps: elementNeedGaps.value,
  elementStrengthBalance: elementStrengthBalance.value,
  tenGodFlowNodes: tenGodGroupNodes.value,
  bodyStrength: props.analysis.bodyStrength?.grade && bodyStrengthGuideCopy.value ? {
    grade: props.analysis.bodyStrength.grade,
    guideCopy: bodyStrengthGuideCopy.value,
    rootBadges: rootBadges.value,
  } : null,
  useGodSeedCards: useGodSeedCards.value,
}));
</script>

<style scoped>
.dotori-snapshot-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* 회원 명식과 공개 공유가 쓰는 모든 기본 카드는 도토리 사주 모바일 프레임을
   기준으로 고정한다. PC에서도 카드만 커지지 않아 원국·대운·세운을 같은 밀도로 읽는다. */
.dotori-mobile-card-width {
  width: min(100%, 430px);
  margin-inline: auto;
}

/* 이웃 만세력 카드의 표면·테두리·여백을 공유하고, 카드 너비에 패딩과 테두리를
   포함해 좁은 화면에서도 공통 모바일 너비 밖으로 밀려나지 않도록 한다. */
.natal-climate-card {
  box-sizing: border-box;
  min-width: 0;
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-line-tan);
  border-radius: 6px;
  padding: 16px;
}

.natal-climate-title {
  margin: 0 0 8px;
  color: var(--dotori-text-primary);
  font-size: 15px;
  font-weight: 800;
}

/* 기본 명식에서는 바깥 카드가 표면과 간격을 담당하므로 게이지의 중복 테두리와
   여백만 제거한다. 이 범위 지정으로 통변 장에서 사용하는 게이지 스타일을 보존한다. */
.natal-climate-card .natal-climate-gauge {
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
}
</style>
