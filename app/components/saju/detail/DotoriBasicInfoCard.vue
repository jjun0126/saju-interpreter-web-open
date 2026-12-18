<!-- ============================================================
  기본 정보 카드 (도토리 리디자인, 사주 상세 페이지)

  목업 근거: dotori-saju-app-redesign-mockup 의 info-card 섹션.
  좌측 라벨 / 우측 값의 4행 구성: 양력 생일 / 음력 생일 / 출생 시각 / 나이.
  성별과 역법은 프로필 카드 칩에 이미 있으므로 여기서는 반복하지 않는다.

  구 컴포넌트(SajuBasicInformationSummary)를 대체한다. 구 컴포넌트는
  공유 페이지(share)의 SajuResultView 가 계속 쓰므로 삭제하지 않는다.

  프레젠테이션 전용: basicInformation prop 만 읽어 렌더링한다. emit 없음.
  ============================================================ -->
<template>
  <div class="info-card">
    <div class="info-row">
      <span class="info-row-label">양력 생일</span>
      <span class="info-row-value">{{ formattedSolarBirth }}</span>
    </div>
    <div class="info-row">
      <span class="info-row-label">음력 생일</span>
      <span class="info-row-value">{{ formattedLunarBirth }}</span>
    </div>
    <div class="info-row">
      <span class="info-row-label">출생 시각</span>
      <span class="info-row-value">{{ formattedBirthTime }}</span>
    </div>
    <div class="info-row">
      <span class="info-row-label">나이</span>
      <span class="info-row-value">{{ formattedAge }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { BasicInformation } from "@/types/api/webApiResponseResult/basic/basicInformation.type";

const props = defineProps<{
    // 계산 응답 SajuAnalysisResponse.basicInformation 원본.
    basicInformation: BasicInformation;
}>();

// "YYYYMMDD" 원본 문자열을 "YYYY-MM-DD" 로 바꾼다. 형식이 다르면 원본을 그대로 보여준다(방어).
function formatCompactDate(compactDate: string | undefined | null): string {
    if (!compactDate) {
        return "알 수 없음";
    }
    if (!/^\d{8}$/.test(compactDate)) {
        return compactDate;
    }
    return `${compactDate.slice(0, 4)}-${compactDate.slice(4, 6)}-${compactDate.slice(6, 8)}`;
}

const formattedSolarBirth = computed<string>(() =>
    formatCompactDate(props.basicInformation.solarBirth)
);

// 음력 생일 + 평달/윤달 표기. 목업 표기("1998-01-03 (평달)")를 따른다.
const formattedLunarBirth = computed<string>(() => {
    const lunarDate = formatCompactDate(props.basicInformation.lunarBirth);
    if (lunarDate === "알 수 없음") {
        return lunarDate;
    }
    const leapMonthLabel = props.basicInformation.isLeapMonth ? "윤달" : "평달";
    return `${lunarDate} (${leapMonthLabel})`;
});

// 출생 시각 "HHMM" -> "HH:MM". 시간 미상 명식은 "모름".
const formattedBirthTime = computed<string>(() => {
    const hourDate = props.basicInformation.hourDate;
    if (!hourDate) {
        return "모름";
    }
    if (!/^\d{4}$/.test(hourDate)) {
        return hourDate;
    }
    return `${hourDate.slice(0, 2)}:${hourDate.slice(2, 4)}`;
});

// "29세 (만 28세)" 형태. 값이 없으면 "-" 로 표기한다.
const formattedAge = computed<string>(() => {
    const koreanAge = props.basicInformation.age ?? "-";
    const internationalAge = props.basicInformation.internationalAge ?? "-";
    return `${koreanAge}세 (만 ${internationalAge}세)`;
});
</script>

<style scoped>
/* 목업 info-card 스타일. 전역 도토리 토큰(tailwind.css :root)을 사용한다. */
.info-card {
  background: var(--dotori-surface-white);
  border: 1px solid var(--dotori-line-tan);
  border-radius: 6px;
  padding: 14px 16px;
}
.info-row {
  display: flex;
  justify-content: space-between;
  font-size: 13.5px;
  padding: 5px 0;
}
.info-row-label {
  color: var(--dotori-text-muted);
  font-weight: 600;
}
.info-row-value {
  font-weight: 700;
  color: var(--dotori-text-primary);
}
</style>
