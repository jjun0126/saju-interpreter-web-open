<template>
  <!-- 명식 카드 1장(도토리 톤). 일주 캐릭터 - 기본 정보 - 명식 액션만 표시한다.
       구매 결과는 이 카드가 아니라 내 서재에서만 표시한다. -->
  <div
    class="profile-list-card"
    :class="{ 'dotori-card': !embedded, 'profile-list-card-embedded': embedded, 'profile-purchase-target': highlightPurchaseTarget && profile.isRepresentative }"
  >
    <span v-if="highlightPurchaseTarget && profile.isRepresentative" class="purchase-target-badge">
      현재 선택한 사람
    </span>
    <div class="profile-card-main-row">
    <!-- 일주 캐릭터 자리: 요약(일주 key) 도착 전에도 같은 폭을 예약해 도착 순간 레이아웃이 밀리지 않게 한다.
         캐릭터명(예: "촛불 쬐는 소")은 공간을 아끼려 글자로는 안 그리고 aria-label/title 로만 노출한다.

         일주 한글 표기 추가(2026-07-18):
         종전에는 스프라이트만 있고 일주 값은 오른쪽 칩에 한자(丁丑)로만 있었다. 그림만으로는
         어떤 일주인지 바로 안 읽히고, 한자는 도토리 원국 카드에서 이미 걷어낸 표기라 톤도 어긋났다.
         그래서 스프라이트 바로 아래에 한글 독음(정축)을 붙이고 오른쪽 한자 칩은 없앴다.
         검색 하이라이트도 여기로 옮겼다(검색 인덱스는 한자·한글 둘 다 유지되므로 어느 쪽으로 쳐도 걸린다). -->
    <div class="day-pillar-character-slot shrink-0" :class="{ 'representative-character-slot': compactHeader && profile.isRepresentative && !highlightPurchaseTarget }">
      <span v-if="compactHeader && profile.isRepresentative && !highlightPurchaseTarget"
        class="representative-badge text-xs font-bold px-2 py-0.5 rounded-full">대표</span>
      <template v-if="sajuSummary">
        <div
          role="img"
          :aria-label="`일주 캐릭터 ${dayPillarCharacterName}`"
          :title="dayPillarCharacterName"
        >
          <DotoriDayPillarCharacter
            :day-stem-key="sajuSummary.dayStemKey"
            :day-branch-key="sajuSummary.dayBranchKey"
            :size="24"
            :show-pillar-labels="false"
          />
        </div>
        <!-- 각 그림 아래에 계(수)·유(금)처럼 표시한다. 기존 24/27px 칸 폭을 유지하고
             검색 강조는 일주 글자에만 적용해 오행 표기를 가리지 않는다. -->
        <span
          class="day-pillar-korean-row"
          role="text"
          :aria-label="`일주 ${dayPillarKoreanName} ${sajuSummary.dayPillarHanja}, ${dayPillarElementLabels.join(', ')}`"
        >
          <span
            v-for="(character, index) in dayPillarKoreanCharacters"
            :key="index"
            class="day-pillar-korean-character"
            :class="index === 0 ? 'korean-character-stem-column' : 'korean-character-branch-column'"
            :style="{ color: dayPillarElementColors[index] }"
            aria-hidden="true"
          >
            <mark v-if="character.matched" class="search-highlight-mark">{{ character.text }}</mark>
            <template v-else>{{ character.text }}</template>
            <span>({{ dayPillarElementLabels[index] }})</span>
          </span>
        </span>
      </template>
      <template v-else>
        <span class="day-pillar-character-placeholder" aria-hidden="true"></span>
        <!-- 한글 표기 자리도 함께 예약해야 요약 도착 시 카드 높이가 안 튄다. -->
        <span class="day-pillar-korean-placeholder" aria-hidden="true"></span>
      </template>
    </div>

    <div class="flex-1 min-w-0 space-y-1">
      <ProfileNameLine :profile="profile" :highlight-query="highlightQuery" :compact="compactHeader" :show-representative-badge="!highlightPurchaseTarget" />

      <ProfileBirthInformation :profile="profile" :show-birth-info-chips="showBirthInfoChips" />

      <!-- 사주 요약: 일주 / 신강신약 / 용신 칩(계산된 프로필만, 준비되는 대로 점진 표시).
           도토리 리스킨(2026-07-18):
             - 일주: 간지 값만(라벨 제거 유지). 왼쪽 캐릭터 스프라이트와 세트.
             - 신강신약: 라벨은 dotoriBodyStrengthCopy 6단계(극약~극왕) 단일 원천.
               약 계열은 수(水) 톤, 강 계열은 화(火) 톤 글자색(배경은 웜 틴트 + 탄 라인).
             - 용신: "용신" 라벨 + 오행 픽셀 스프라이트(이모지 전면 제거) + 십성 그룹.
           라벨 글자를 뺀 칩은 화면 낭독기용 라벨(aria-label)로 항목명을 보강한다. -->
      <!-- 칩 줄 높이 고정(2026-07-11 로딩 잭 개선): 요약은 점진 로드라 도착 순간 카드가 세로로
           불어나며 목록 전체가 "틱" 밀렸다. 컨테이너를 항상 렌더하고 min-h 로 자리를 예약해
           요약이 나중에 와도 카드 높이가 변하지 않게 한다. -->
      <div
        class="flex items-center gap-1.5 flex-wrap pt-1 min-h-[26px]"
      >
        <!-- 요약 로딩 표시: 칩 안에서 원형 스피너가 돌다가, 요약이 오면 실제 칩으로 바뀐다(2026-07-11). -->
        <template v-if="!sajuSummary && summaryStatus === 'loading'">
          <span
            class="summary-loading-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs"
            role="status"
            aria-label="명식 계산 중"
          >
            <span
              class="loading-spinner-ring h-3 w-3 rounded-full border-2 animate-spin"
              aria-hidden="true"
            ></span>
            명식 계산 중
          </span>
        </template>
        <span
          v-else-if="!sajuSummary && (selectionMode || displayOnly)"
          class="summary-unavailable-chip inline-flex items-center rounded-full px-2.5 py-0.5 text-xs"
        >
          요약 준비 중
        </span>
        <button
          v-else-if="!sajuSummary"
          type="button"
          class="summary-unavailable-chip inline-flex items-center rounded-full px-2.5 py-0.5 text-xs"
          @click="emit('retrySummary', profile.sajuProfileId)"
        >
          요약 준비 중 · 다시 시도
        </button>
        <template v-if="sajuSummary">
        <!-- 일주 한자 칩은 제거(2026-07-18). 같은 값을 왼쪽 스프라이트 아래에 한글로 표시하므로
             중복이고, 한자 표기는 도토리 원국 카드에서 이미 걷어낸 방침이다. -->
        <!-- 신강신약: 라벨 없이 등급 값만(극약~극왕). 톤 클래스는 공용 헬퍼가 약/강 계열로 접는다. -->
        <span
          class="summary-chip inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs"
          :class="bodyStrengthToneClassName"
          :aria-label="`신강신약 ${sajuSummary.bodyStrengthGradeLabel}`"
        >
          <span class="font-bold">
            <template v-for="(part, index) in bodyStrengthParts" :key="index">
              <mark v-if="part.matched" class="search-highlight-mark">{{ part.text }}</mark>
              <template v-else>{{ part.text }}</template>
            </template>
          </span>
        </span>
        <!-- 필요한 기운: 항목 라벨 + 오행 픽셀 스프라이트(나무/불꽃/산/바위/빗방울) + 십성 그룹.
             그림만으로 의미가 사라지지 않도록 화면 낭독기용 라벨(aria-label)에 오행 한글·한자를 명시한다.
             라벨은 손님이 모르는 술어("용신") 대신 "필요"를 쓴다. 칩 두 개가 한 줄에 서는
             자리라 두 글자를 넘기면 줄이 접히고, 줄이 접히면 위에서 예약해 둔 칩 줄 높이
             (min-h-[26px])를 넘겨 목록 전체가 세로로 밀린다. 온전한 말("필요한 기운")은
             화면 낭독기용 라벨에 담는다. -->
        <span
          v-if="sajuSummary.useGodElementKey && sajuSummary.useGodElementLabel && sajuSummary.useGodGroupLabel"
          class="summary-chip inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs"
          :aria-label="`필요한 기운 ${sajuSummary.useGodElementLabel} ${sajuSummary.useGodGroupLabel}`"
        >
          <span class="chip-quiet-label">필요</span>
          <DotoriPixelSprite
            v-if="useGodElementSpriteName"
            :sprite="useGodElementSpriteName"
            :size="15"
          />
          <span class="chip-support-text">{{ sajuSummary.useGodGroupLabel }}</span>
        </span>
        </template>
      </div>
    </div>

    <!-- 액션(2026-07-05 개편): 모바일에서 버튼 4개가 세로로 깨지던 문제 -> [명식 보기] + [•••] 두 개로 축소.
         나머지 동작(수정/대표로 설정/숨기기/삭제)은 ••• 팝업 메뉴로 이동. -->
    <div v-if="selectionMode" class="profile-card-actions shrink-0">
      <ProfileRepresentativeAction
        :state="selectionState"
        :disabled="selectionDisabled"
        @select="emit('setRepresentative', profile.sajuProfileId)"
      />
    </div>
    <div v-else-if="!displayOnly" class="profile-card-actions shrink-0">
      <div class="flex items-center gap-2">
        <NuxtLink
          :to="profilePath(profile.sajuProfileId)"
          class="brand-pill-button text-sm font-bold px-4 py-2 rounded-full transition whitespace-nowrap"
        >
          명식 보기
        </NuxtLink>

        <div class="relative">
          <button
            type="button"
            class="more-menu-button text-sm px-2.5 py-2 rounded-full transition leading-none"
            aria-label="더보기 메뉴"
            @click="isMenuOpen = !isMenuOpen"
          >
            •••
          </button>

        <!-- 바깥 클릭 시 닫기용 투명 오버레이(메뉴보다 아래 z). -->
          <div v-if="isMenuOpen" class="fixed inset-0 z-40" @click="isMenuOpen = false"></div>

        <!-- 팝업 메뉴: 버튼 아래 우측 정렬. 사유 문구가 들어갈 수 있어 폭을 넉넉히 잡는다. -->
          <div
            v-if="isMenuOpen"
            class="popup-menu absolute right-0 top-full mt-1 z-50 w-48 rounded-xl py-1"
          >
          <!-- 구매 통변이 있는 타인 명식은 관계를, 본인 명식은 출생 시각을 수정할 수 있다. -->
          <button
            type="button"
            class="popup-menu-item w-full text-left px-4 py-2 text-sm transition"
            @click="handleMenuAction('edit')"
          >
            {{ profile.hasInterpretation && !profile.isSelf ? "관계 수정" : "수정" }}
          </button>
          <button
            v-if="!profile.isRepresentative"
            type="button"
            class="popup-menu-item w-full text-left px-4 py-2 text-sm transition"
            @click="handleMenuAction('toggleHidden')"
          >
            숨기기
          </button>
          <!--
            삭제: 통변이 있으면 거부되므로 수정과 동일하게 비활성 처리한다.
            비활성 시에도 위험 색(화 오행 톤)을 옅게 유지해 "삭제 자리"임을 알 수 있게 한다.
          -->
          <button
            v-if="!profile.isRepresentative"
            type="button"
            :disabled="profile.hasInterpretation || profile.isSelf"
            class="popup-menu-item popup-menu-item-destructive w-full text-left px-4 py-2 text-sm transition"
            @click="handleMenuAction('delete')"
          >
            삭제
          </button>
          <!--
            사유 안내: 통변이 있어 수정·삭제가 잠긴 경우에만 노출한다.
            모바일은 hover 툴팁이 동작하지 않으므로 항상 보이는 텍스트로 이유를 알리고,
            대신 가능한 동작(숨기기)을 함께 안내한다.
          -->
          <p
            v-if="profile.hasInterpretation"
            class="popup-menu-reason mt-1 px-4 pt-2 pb-1 text-xs leading-relaxed"
          >
            {{ profile.isRepresentative
              ? "대표 명식은 구매 기준으로 유지돼 삭제하거나 숨길 수 없어요. 수정 가능한 정보만 바꿀 수 있어요."
              : profile.isSelf
                ? "내 사주는 출생 시각만 수정할 수 있어요."
                : "구매한 풀이가 있어 이름·출생정보 수정과 삭제는 할 수 없어요. 관계 수정과 숨기기는 가능합니다." }}
          </p>
          <!-- 본인(대표) 명식은 삭제할 수 없다(백엔드 PROFILE_006). 생년월일 정정은 관리자 경로.
               수정은 열려 있으나 출생 시각만 바뀐다(생년월일/성별/역법은 잠김, PROFILE_005). -->
          <p
            v-else-if="profile.isSelf"
            class="popup-menu-reason mt-1 px-4 pt-2 pb-1 text-xs leading-relaxed"
          >
            본인 명식은 삭제할 수 없어요. 생년월일·성별·역법 정정이 필요하면 고객센터로 문의해주세요. (수정에서 출생 시각은 바꿀 수 있어요.)
          </p>
          </div>
        </div>
      </div>
      <slot name="extra-actions" />
    </div>
    </div>
  </div>
</template>
<script setup lang="ts">
// ============================================================
// 명식 카드 (프레젠테이션 전용)
// 화면 위치: /profiles (내 명식 목록 페이지)의 메인 목록에서
// 숨기지 않은 명식 1건을 나타내는 카드.
// 데이터는 전부 props 로 받고, 버튼 클릭은 emit 으로만 올린다.
// API 호출 / 상태 소유는 페이지(pages/profiles/index.vue)가 담당한다.
// 도토리 리스킨(2026-07-18): 이모지/원색 제거, 일주 캐릭터 스프라이트와
// 오행 픽셀 스프라이트 도입, 색은 전역 --dotori-* 토큰만 사용.
// ============================================================
// NuxtLink 는 Nuxt 가 제공하는 컴포넌트라 "#components" 별칭으로 명시적으로 가져온다.
import { computed, ref } from "vue";
import { NuxtLink } from "#components";
import type { ProfileResponse } from "@/types/profile";
import type {
  BodyStrengthToneClassName,
  ProfileSajuSummary,
} from "@/utils/profile/profileCardDisplayHelpers";
import {
  dayPillarElementColorsFor,
  ganjiHanjaToKorean,
  getBodyStrengthToneClassName,
  splitByQuery,
} from "@/utils/profile/profileCardDisplayHelpers";
import DotoriDayPillarCharacter from "@/components/saju/DotoriDayPillarCharacter.vue";
import { stemElementLabel, branchElementLabel } from "@/utils/core/pillars/pillarElementPresentation";
import DotoriPixelSprite from "@/components/ui/DotoriPixelSprite.vue";
import {
  elementSpriteNameMap,
  type DotoriSpriteName,
} from "@/data/dotori/dotoriPixelSpriteCatalog";
import { buildDayPillarCharacterName } from "@/utils/dotori/dotoriDayPillarCharacter";
import ProfileNameLine from "@/components/profile/ProfileNameLine.vue";
import ProfileBirthInformation from "@/components/profile/ProfileBirthInformation.vue";
import ProfileRepresentativeAction from "@/components/profile/ProfileRepresentativeAction.vue";

const { profilePath } = useSajuServiceRoutes();

const props = withDefaults(
  defineProps<{
    // 카드에 표시할 명식 1건
    profile: ProfileResponse;
    // 사주 요약(일주/신강신약/용신). 아직 미계산이거나 조회 실패면 null 로 내려와 칩이 숨겨진다.
    sajuSummary: ProfileSajuSummary | null;
    // null 요약을 실제 로딩과 준비 지연/실패로 구분한다. 무한 스피너를 막기 위한 화면 상태다.
    summaryStatus?: "loading" | "ready" | "unavailable";
    // 이름 검색어(부분 일치). 이름 안의 일치 글자를 하이라이트한다. 빈 문자열이면 하이라이트 없음.
    highlightQuery?: string;
    // 대표 명식 선택 화면에서는 같은 카드 정보만 유지하고 상세/수정/숨김 등 액션은 제거한다.
    selectionMode?: boolean;
    selectionState?: "available" | "current" | "switching";
    // 대표 교체 요청이 진행 중일 때 다른 카드 버튼도 함께 잠근다.
    selectionDisabled?: boolean;
    // 구매 목록처럼 이미 바깥 행/패널이 있는 곳에서는 사람 정보만 같은 모양으로 재사용한다.
    // 카드 프레임을 또 넣지 않아 중첩 테두리가 생기지 않는다.
    embedded?: boolean;
    // 사람 정보만 보여 주는 읽기 전용 모드. 명식 보기/더보기 액션을 그리지 않는다.
    displayOnly?: boolean;
    showBirthInfoChips?: boolean;
    compactHeader?: boolean;
    // 명식 리스트와 선택 화면에서 홈 구매 대상의 배경과 안내 배지를 강조한다.
    highlightPurchaseTarget?: boolean;
  }>(),
  {
    highlightQuery: "",
    summaryStatus: "loading",
    selectionMode: false,
    selectionState: "available",
    selectionDisabled: false,
    embedded: false,
    displayOnly: false,
    showBirthInfoChips: false,
    compactHeader: false,
    highlightPurchaseTarget: false,
  }
);

// 일주 한글 독음(예: 乙亥 -> 을해). 스프라이트 아래에 표시한다.
// 2026-07-18: 종전에는 한자(乙亥)를 오른쪽 칩에 그대로 노출했는데, 도토리 원국 카드가 한자를
// 걷어낸 것과 어긋났고 그림만으로는 일주가 안 읽혔다. 표기를 한글로 통일하고 위치를 그림 아래로 옮겼다.
const dayPillarKoreanName = computed<string>(() =>
  props.sajuSummary ? ganjiHanjaToKorean(props.sajuSummary.dayPillarHanja) : "");
// 일주 한글을 글자 단위로 쪼갠 것(첫 글자 = 천간, 둘째 글자 = 지지).
// 각 글자를 자기 스프라이트 아래 칸에 세우기 위해 글자 단위가 필요하다.
//
// 하이라이트는 글자별로 따로 계산하면 안 된다 — "을해"로 검색했을 때 한 글자짜리 "을"에는
// 매칭이 안 잡혀 강조가 사라진다. 그래서 전체 문자열로 splitByQuery 를 돌린 뒤,
// 그 결과 조각의 matched 값을 글자 단위로 펼친다.
//
// 검색 인덱스(pages/profiles/index.vue 의 searchableTexts)는 한자와 한글을 둘 다 담고 있어서
// "乙亥"로 치든 "을해"로 치든 카드는 걸린다. 다만 화면에 한글만 그리므로
// 글자 강조는 한글로 검색했을 때만 붙는다.
const dayPillarKoreanCharacters = computed<{ text: string; matched: boolean }[]>(() => {
  if (!props.sajuSummary) {
    return [];
  }
  const matchedParts = splitByQuery(dayPillarKoreanName.value, props.highlightQuery);
  const characters: { text: string; matched: boolean }[] = [];
  for (const part of matchedParts) {
    for (const character of part.text) {
      characters.push({ text: character, matched: part.matched });
    }
  }
  return characters;
});
const dayPillarElementColors = computed(() => dayPillarElementColorsFor(props.sajuSummary));
const dayPillarElementLabels = computed(() => props.sajuSummary
  ? [stemElementLabel(props.sajuSummary.dayStemKey), branchElementLabel(props.sajuSummary.dayBranchKey)]
  : []);
// 신강신약 등급 값(예: 신강)의 검색어 하이라이트 조각. 라벨 글자 "신강신약"은 뺐지만 값은 그대로 노출한다.
const bodyStrengthParts = computed(() =>
  props.sajuSummary ? splitByQuery(props.sajuSummary.bodyStrengthGradeLabel, props.highlightQuery) : []);

// 일주 캐릭터명(예: "촛불 쬐는 소"). 공용 조합기(dotoriDayPillarCharacter)로 만들고,
// 카드에서는 시각 요소 대신 화면 낭독기 라벨(aria-label)과 툴팁(title)로만 노출한다.
const dayPillarCharacterName = computed<string>(() =>
  props.sajuSummary
    ? buildDayPillarCharacterName(props.sajuSummary.dayStemKey, props.sajuSummary.dayBranchKey)
    : "");

// 신강신약 칩 톤 클래스(약 계열=수 톤 / 강 계열=화 톤). 색 값은 아래 scoped CSS 의 도토리 토큰.
const bodyStrengthToneClassName = computed<BodyStrengthToneClassName | "">(() =>
  props.sajuSummary ? getBodyStrengthToneClassName(props.sajuSummary.bodyStrengthGrade) : "");

// 용신 오행 픽셀 스프라이트 이름(나무/불꽃/산/바위/빗방울). 요약이 없으면 null(칩 자체가 렌더되지 않는다).
const useGodElementSpriteName = computed<DotoriSpriteName | null>(() =>
  props.sajuSummary?.useGodElementKey
    ? elementSpriteNameMap[props.sajuSummary.useGodElementKey]
    : null);

const emit = defineEmits<{
  // "대표로 설정" 클릭
  (event: "setRepresentative", sajuProfileId: number): void;
  // "숨기기" 클릭
  (event: "toggleHidden", sajuProfileId: number): void;
  // "삭제" 클릭. 통변 있는 명식은 버튼이 비활성이라 실제로는 통변 없는 명식에서만 발생한다.
  // 확인창 문구용으로 이름도 함께 올린다.
  (event: "delete", sajuProfileId: number, profileName: string): void;
  // "수정" 클릭. 타인 구매 명식은 관계만, 본인 명식은 출생 시각만 수정한다.
  (event: "edit", sajuProfileId: number): void;
  // 요약 준비 지연/실패 상태에서 사용자가 명시적으로 다시 조회한다.
  (event: "retrySummary", sajuProfileId: number): void;
}>();

// ••• 팝업 메뉴 열림 상태(카드별 독립). 바깥 클릭/항목 선택 시 닫힌다.
const isMenuOpen = ref(false);

// 메뉴 항목 실행: 메뉴를 닫고 해당 의도를 페이지로 올린다.
function handleMenuAction(
  action: "edit" | "setRepresentative" | "toggleHidden" | "delete"
): void {
  isMenuOpen.value = false;
  // 이벤트별로 나눠 부른다. emit(action, ...) 처럼 유니언 이름으로 부르면
  // defineEmits 오버로드 시그니처와 매칭되지 않아 타입 검사가 깨진다(TS2769).
  // 이벤트가 늘 때 여기 분기도 함께 늘어야 한다는 것이 드러나는 장점도 있다.
  switch (action) {
    case "delete":
      emit("delete", props.profile.sajuProfileId, props.profile.name);
      break;
    case "edit":
      emit("edit", props.profile.sajuProfileId);
      break;
    case "setRepresentative":
      emit("setRepresentative", props.profile.sajuProfileId);
      break;
    case "toggleHidden":
      emit("toggleHidden", props.profile.sajuProfileId);
      break;
  }
}
</script>

<style scoped>
/* ============================================================
   도토리 톤 스타일. 색은 전역 토큰(tailwind.css :root 의 --dotori-*)만 쓴다.
   레이아웃/간격은 템플릿의 Tailwind 유틸리티가 담당하고, 여기서는 면/선/글자색만 정의한다.
   ============================================================ */

/* 카드 틀: 흰 면 + 탄 라인 + 16px 라운드(도토리 카드 규격). */
.dotori-card {
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-line-tan);
  border-radius: 6px;
  padding: 18px 16px;
}

.profile-list-card {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.profile-list-card.profile-purchase-target {
  background: #fce7ee;
  border-color: #e6a8bd;
}

.purchase-target-badge {
  align-self: flex-start;
  padding: 3px 9px;
  border-radius: 999px;
  background: #873650;
  color: var(--dotori-text-on-brand);
  font-size: 11px;
  font-weight: 700;
  line-height: 1.5;
}

.profile-list-card-embedded {
  padding: 2px 0;
}

.profile-card-main-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
}

/* 일주 캐릭터 자리: 스프라이트 쌍(천간 24px + 지지 27px + 간격 8px) + 그 아래 한글 일주를
   세로로 쌓는다. 폭은 항상 예약해 요약이 늦게 와도 오른쪽 본문이 밀리지 않게 한다. */
.day-pillar-character-slot {
  width: 60px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 3px;
}
.representative-character-slot { align-self: flex-start; }
.representative-character-slot > .representative-badge {
  display: inline-flex; align-items: center; min-height: 24px;
}
/* 요약 도착 전 자리 표시자: 같은 footprint 의 웜 틴트 블록(빈자리 -> 캐릭터 뿅 방지). */
.day-pillar-character-placeholder {
  display: block;
  width: 56px;
  height: 28px;
  border-radius: 4px;
  background: var(--dotori-surface-warm-tint);
  border: 1px solid var(--dotori-line-tan);
}

/* 일주 한글 독음 행: 위 스프라이트 행(DotoriDayPillarCharacter 의 .character-sprite-row)과
   폭·간격을 정확히 같게 맞춰, 각 글자가 자기 그림 바로 아래 중앙에 오게 한다.
   숫자 근거: 천간 24px + gap 8px + 지지 27px(= 24 x 1.13 반올림). size prop 을 바꾸면 여기도 함께 바꿀 것. */
.day-pillar-korean-row {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  gap: 8px;
}
/* 글자 한 칸: 대응하는 스프라이트와 같은 폭을 갖고 그 안에서 가운데 정렬된다.
   크기는 다른 요약 칩과 동일한 12px. */
.day-pillar-korean-character {
  display: inline-flex;
  justify-content: center;
  font-size: 8.5px;
  font-weight: 700;
  line-height: 1.1;
  white-space: nowrap;
}
.korean-character-stem-column {
  width: 24px;
}
.korean-character-branch-column {
  width: 27px;
}
/* 한글 표기 자리 예약(요약 도착 시 카드 높이가 튀지 않게 같은 높이를 미리 잡는다).
   폭도 스프라이트 행과 같게 잡아 자리 표시 상태에서도 레이아웃이 흔들리지 않게 한다. */
.day-pillar-korean-placeholder {
  display: block;
  width: 59px;
  height: 13px;
  border-radius: 4px;
  background: var(--dotori-surface-warm-tint);
}

/* 이름 / 출생 정보 글자색. */
.profile-name {
  color: var(--dotori-text-primary);
}
.birth-information-line {
  color: var(--dotori-text-secondary);
}

/* 검색어 하이라이트: 브라우저 기본 노란 mark 대신 허니 면 + 주황 강조(도토리 토큰). */
.search-highlight-mark {
  background: var(--dotori-surface-honey);
  color: var(--dotori-accent-orange);
  font-weight: 800;
  border-radius: 3px;
  padding: 0;
}
.day-pillar-korean-character .search-highlight-mark { color: inherit; }

/* 대표 배지: 흰 칩 + 강한 탄 라인 + 주황 강조 글자(파랑 계열 제거). */
.representative-badge {
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-line-tan-strong);
  color: var(--dotori-accent-orange);
}
/* 관계 배지: 흰 칩 + 강한 탄 라인(보라 계열 제거). */
.relationship-badge {
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-line-tan-strong);
  color: var(--dotori-text-secondary);
}

/* 사주 요약 칩 공통: 웜 틴트 면 + 탄 라인. */
.summary-chip {
  background: var(--dotori-surface-warm-tint);
  border: 1px solid var(--dotori-line-tan);
  color: var(--dotori-text-primary);
}
/* 신강신약 톤: 약 계열은 수(水), 강 계열은 화(火) 글자색. summary-chip 뒤에 둬 색을 덮어쓴다. */
.strength-tone-weak {
  color: var(--dotori-element-water);
}
.strength-tone-strong {
  color: var(--dotori-element-fire);
}
/* 칩 안의 보조 글자("필요" 라벨 / 십성 그룹). */
.chip-quiet-label {
  color: var(--dotori-text-muted);
}
.chip-support-text {
  color: var(--dotori-text-secondary);
}

/* 요약 로딩 칩 + 스피너 링(회색/파랑 대신 탄 라인 + 브랜드 브라운). */
.summary-loading-chip {
  background: var(--dotori-surface-warm-tint);
  border: 1px solid var(--dotori-line-tan);
  color: var(--dotori-text-muted);
}
.summary-unavailable-chip {
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-line-tan-strong);
  color: var(--dotori-brand-brown);
}
.summary-unavailable-chip:hover {
  background: var(--dotori-surface-warm-tint);
}
.loading-spinner-ring {
  border-color: var(--dotori-line-tan);
  border-top-color: var(--dotori-brand-brown);
}

/* 주 버튼(명식 보기): 브랜드 브라운 면 + 흰 글자. */
.brand-pill-button {
  background: var(--dotori-brand-brown);
  color: var(--dotori-text-on-brand);
}
.brand-pill-button:hover {
  background: var(--dotori-brand-brown-deep);
}

.profile-card-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  align-self: flex-start;
  gap: 7px;
  padding-top: 2px;
}

/* 393px iPhone 폭을 포함한 모바일: 예전 카드의 가로 배치는 유지하되 액션의 좌우 여백을
   줄여 정보 칸을 확보한다. 날짜는 단어 단위 줄바꿈만 허용해 한 글자씩 세로로 깨지지 않는다. */
@media (max-width: 430px) {
  .dotori-card {
    padding: 14px 12px;
  }

  .profile-card-main-row {
    gap: 8px;
  }

  .birth-information-line {
    font-size: 12px;
    line-height: 1.45;
    word-break: keep-all;
  }

  .profile-card-actions :deep(.brand-pill-button) {
    padding-left: 12px;
    padding-right: 12px;
    font-size: 12px;
  }

  .more-menu-button {
    padding-left: 8px;
    padding-right: 8px;
  }
}

/* 360px 안팎의 아주 좁은 화면만 예외적으로 액션을 본문 아래로 내린다. 정보 칸을 억지로
   찌그러뜨리는 것보다 예전 카드의 읽는 순서와 밀도를 보존하는 편이 안정적이다. */
@media (max-width: 370px) {
  .profile-card-main-row {
    align-items: flex-start;
    flex-wrap: wrap;
  }

  .profile-card-actions {
    margin-left: 68px; flex-basis: calc(100% - 68px);
  }
}

/* 더보기(•••) 버튼: 흰 면 + 강한 탄 라인 테두리형. */
.more-menu-button {
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-line-tan-strong);
  color: var(--dotori-text-secondary);
}
.more-menu-button:hover {
  color: var(--dotori-text-primary);
  border-color: var(--dotori-brand-brown);
}

/* 팝업 메뉴: 흰 면 + 강한 탄 라인. 그림자는 중립 검정 저투명(팔레트 색 아님)만 최소로 쓴다. */
.popup-menu {
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-line-tan-strong);
  box-shadow: 0 8px 18px rgba(0, 0, 0, 0.08);
}
.popup-menu-item {
  color: var(--dotori-text-primary);
}
.popup-menu-item:hover:not(:disabled) {
  background: var(--dotori-surface-warm-tint);
}
.popup-menu-item:disabled {
  color: var(--dotori-text-muted);
  opacity: 0.6;
  cursor: not-allowed;
}
/* 삭제 항목: 화(火) 오행 톤으로 위험을 표시(원색 danger 대체). 비활성은 옅게. */
.popup-menu-item-destructive {
  color: var(--dotori-element-fire);
}
.popup-menu-item-destructive:disabled {
  color: var(--dotori-element-fire);
  opacity: 0.4;
}
.popup-menu-reason {
  color: var(--dotori-text-muted);
  border-top: 1px solid var(--dotori-line-tan);
}
</style>
