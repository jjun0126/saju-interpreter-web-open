<template>
  <header class="purchased-reading-header">
    <span class="purchased-reading-eyebrow">{{ productName || section.displayName }}</span>
    <h2>{{ sanitizeGeneratedReadingTitle(section.generatedTitle, productName || section.displayName) || productName || section.displayName }}</h2>
  </header>
  <slot name="status" />
  <template v-if="!regenerating || section.content">
    <ReadingMaterialsDisclosure :materials="materials ?? section.materialNames ?? []" :label="materialsLabel" />
    <article class="purchased-reading-content">
      <ReadingChapterAccordion
        :content="section.content"
        :expand-all="expandAll"
        :product-name="productName || section.displayName"
        :recover-legacy-category="recoverLegacyCategory"
        :chapter-material-chips="chapterMaterialChips ?? section.chapterMaterialChips"
        :planned-chapter-count="section.plannedChapterCount"
        :visual-data="visualData"
        :compatibility-visual-data="compatibilityVisualData ?? undefined"
        :focus-year="section.readingFocusYear"
      />
    </article>
  </template>
</template>
<script setup lang="ts">
import ReadingChapterAccordion from "@/components/interpretation/ReadingChapterAccordion.vue";
import ReadingMaterialsDisclosure from "@/components/interpretation/ReadingMaterialsDisclosure.vue";
import { sanitizeGeneratedReadingTitle } from "@/utils/interpretation/readingTitleDisplay";
import type { ChapterMaterialChips, ChapterVisualData, CompatibilityChapterVisualData, InterpretationSection } from "@/types/interpretation";
withDefaults(defineProps<{
  section: Pick<InterpretationSection, "displayName" | "generatedTitle" | "content" | "materialNames" | "chapterMaterialChips" | "plannedChapterCount" | "readingFocusYear">;
  productName?: string | null;
  materials?: string[];
  materialsLabel?: string;
  chapterMaterialChips?: ChapterMaterialChips[];
  visualData?: ChapterVisualData;
  compatibilityVisualData?: CompatibilityChapterVisualData | null;
  recoverLegacyCategory?: boolean;
  regenerating?: boolean;
  expandAll?: boolean;
}>(), { materialsLabel: "풀이에 사용한 사주 정보", recoverLegacyCategory: true });
</script>
<style scoped>
.purchased-reading-header{padding:0 4px 10px;border-bottom:1px solid #e2cfaa}
.purchased-reading-eyebrow{display:inline-flex;align-items:center;padding:3px 10px;border:1px solid #e2cfaa;border-radius:999px;background:#fffefa;color:#7a5410;font-size:11.5px;font-weight:800}
.purchased-reading-header h2{margin-top:6px;color:var(--dotori-text-primary,#3d2f20);font-size:19px;font-weight:800;line-height:1.45;word-break:keep-all}
.purchased-reading-content{margin-top:9px;color:var(--dotori-text-primary,#3d2f20);font-size:14.5px;line-height:1.85;word-break:keep-all}
</style>
