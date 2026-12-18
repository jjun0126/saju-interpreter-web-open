<!-- ============================================================
  명식 정보 헤더 컴포넌트 (도토리 리디자인 프로필 카드)

  목업 근거: dotori-saju-app-redesign-mockup 의 profile-card 섹션.
  - 허니 톤 카드에 "{이름}의 사주" 제목,
  - 일주 캐릭터 라인(캐릭터명 주황 강조 + 일주 라벨),
  - 명식 목록과 같은 생년월일 / 출생시 / 성별 / 역법 한 줄(가운데 정렬).

  픽셀 스프라이트(2026-07-18): 일주 천간 물상 + 지지 동물 22종 세트
  (dotoriPixelSpriteCatalog)가 준비되어 목업의 profile-card-sprites 행을 살렸다.
  일주 key 가 오기 전(계산 응답 전)에는 스프라이트 행을 숨긴다.

  공유 버튼은 헤더에서 빼고 결과 페이지 우하단 플로팅(FAB)으로 옮겼다(2026-07-10).
  캐릭터명 조합은 부모(페이지)가 계산 응답으로 만들어 props 로 내려준다
  (이 컴포넌트는 표시 전용 유지). 값이 없으면 라인 자체를 숨긴다.
  ============================================================ -->
<script setup lang="ts">
import type { ProfileResponse } from "@/types/profile";
import type { HeavenlyStemKey, EarthlyBranchKey } from "@/types/core/sajuPillars";
import { formatProfileBirthLine } from "@/utils/profile/profileCardDisplayHelpers";
import DotoriDayPillarCharacter from "@/components/saju/DotoriDayPillarCharacter.vue";

const props = defineProps<{
    // 명식 상세 정보 (백엔드 ProfileManagementResponse)
    profile: Pick<ProfileResponse, "name" | "birthDate" | "birthHour" | "birthMinute" | "gender" | "calendarType">;
    // 일주 도토리 캐릭터명 (예: "촛불 쬐는 소"). 계산 응답 도착 전에는 null.
    dayPillarCharacterName?: string | null;
    // 일주 라벨 (예: "정축일주"). 계산 응답 도착 전에는 null.
    dayPillarLabel?: string | null;
    // 일주 천간/지지 key. 스프라이트 선택용(계산 응답 도착 전에는 null).
    dayStemKey?: HeavenlyStemKey | null;
    dayBranchKey?: EarthlyBranchKey | null;
}>();
</script>

<template>
  <div class="profile-card">
    <!-- 일주 캐릭터(공통 컴포넌트): 천간 물상 + 지지 동물. 이름 줄은 아래 캐릭터 라인이 담당. -->
    <div v-if="props.dayStemKey && props.dayBranchKey" class="profile-card-sprites">
      <DotoriDayPillarCharacter
        :day-stem-key="props.dayStemKey"
        :day-branch-key="props.dayBranchKey"
        :size="34"
      />
    </div>
    <h1 class="profile-card-title">{{ props.profile.name }}의 사주</h1>

    <!-- 일주 캐릭터 라인: 캐릭터명(주황 강조) + 일주 라벨. 계산 전이면 표시하지 않는다. -->
    <p v-if="props.dayPillarCharacterName" class="profile-card-day-pillar">
      <span class="day-pillar-name">{{ props.dayPillarCharacterName }}</span>
      <span v-if="props.dayPillarLabel"> · {{ props.dayPillarLabel }}</span>
    </p>

    <p class="profile-birth-line">{{ formatProfileBirthLine(props.profile) }}</p>
  </div>
</template>

<style scoped>
/* 목업 profile-card 스타일. 전역 도토리 토큰(tailwind.css :root)을 사용한다. */
.profile-card {
  background: var(--dotori-surface-honey);
  border: 1.5px solid var(--dotori-line-tan-strong);
  border-radius: 6px;
  padding: 18px 16px 16px;
  text-align: center;
}
/* 일주 스프라이트 행: 물상 + 동물을 나란히, 바닥선 정렬(목업 profile-card-sprites). */
.profile-card-sprites {
  display: flex;
  justify-content: center;
  align-items: flex-end;
  gap: 8px;
  margin-bottom: 6px;
}
.profile-card-title {
  font-size: 19px;
  font-weight: 800;
  color: var(--dotori-text-primary);
}
.profile-card-day-pillar {
  font-size: 12.5px;
  color: var(--dotori-text-secondary);
  margin: 2px 0 12px;
}
.profile-card-day-pillar .day-pillar-name {
  color: var(--dotori-accent-orange);
  font-weight: 800;
}
/* 캐릭터 라인이 없을 때(계산 전)도 칩과 제목 사이 간격을 유지한다. */
.profile-card-title + .profile-birth-line {
  margin-top: 12px;
}
.profile-birth-line {
  margin: 10px 0 0;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--dotori-text-secondary);
}
</style>
