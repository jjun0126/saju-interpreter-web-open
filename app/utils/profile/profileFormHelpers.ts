// ============================================================
// Directory: /app/utils/profile/profileFormHelpers.ts
// Summary: 명식 등록 폼의 순수 도우미. 입력 문자열 검증과 요청 값 변환만 한다(상태·API 없음).
//
// 왜 따로 뽑았나(2026-08-25):
// - 명식 등록 폼이 두 자리에 생겼다. 전용 화면(pages/profiles/create.vue)과, 궁합 등록·대표 명식
//   교체 화면 안에서 펼쳐지는 간이 폼(ProfileQuickCreateForm). 검증 규칙(8자리 생년월일, 4자리
//   시각, 1900년 하한 등)이 두 벌이면 한쪽만 고쳐지는 날이 온다.
// - 규칙의 원본은 saju-calculator 의 SajuInputForm.vue 검증 패턴이다.
// ============================================================

import type { CalendarType } from "@/types/profile";

// 기타(직접입력) 관계 칩의 내부 선택값. 프리셋 key 와 겹치지 않는 고정 sentinel.
export const CUSTOM_RELATIONSHIP_VALUE = "__custom__";

export interface ProfileFormInput {
  name: string;
  // 8자리 숫자 문자열(YYYYMMDD)
  birthDateInput: string;
  // 4자리 숫자 문자열(HHmm). 시간 모름이면 비어 있어도 된다.
  hourInput: string;
  unknownHour: boolean;
  calendarType: CalendarType;
  isLeapMonth: boolean;
  relationshipSelection: string;
  customRelationshipInput: string;
}

export const BIRTH_TIME_ERROR_TEXT = "출생 시각은 00:00~23:59로 입력해주세요.";
export const SUMMER_TIME_NOTICE_TEXT = "서머타임 보정이 자동으로 적용됩니다.";

/** 입력값에서 숫자만 남긴다. 화면용 구분자가 있어도 검증·요청 값은 기존 숫자 계약을 유지한다. */
export function normalizeProfileInputDigits(rawInput: string): string {
  return rawInput.replace(/[^0-9]/g, "");
}

/** 숫자만 받아 연·월·일 경계에 화면용 하이픈을 붙인다. */
export function formatBirthDateInput(rawInput: string, inputType?: string): string {
  const digits = normalizeProfileInputDigits(rawInput).slice(0, 8);
  // 삭제 중 끝 구분점을 다시 붙이면 Backspace로 연·월 경계를 넘어 지울 수 없다.
  if (inputType?.startsWith("delete")) {
    if (digits.length <= 4) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }
  if (digits.length < 4) return digits;
  if (digits.length < 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
}

/** 숫자만 받아 시·분 경계에 화면용 콜론을 붙인다. */
export function formatBirthTimeInput(rawInput: string, inputType?: string): string {
  const digits = normalizeProfileInputDigits(rawInput).slice(0, 4);
  if (inputType?.startsWith("delete") && digits.length <= 2) return digits;
  if (digits.length < 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

const KOREAN_SUMMER_TIME_PERIODS: ReadonlyArray<{
  year: number;
  startMonthDay: string;
  endMonthDay: string;
}> = [
  { year: 1948, startMonthDay: "0531", endMonthDay: "0912" },
  { year: 1949, startMonthDay: "0401", endMonthDay: "0923" },
  { year: 1950, startMonthDay: "0401", endMonthDay: "0923" },
  { year: 1951, startMonthDay: "0506", endMonthDay: "0908" },
  { year: 1955, startMonthDay: "0406", endMonthDay: "0921" },
  { year: 1956, startMonthDay: "0520", endMonthDay: "0929" },
  { year: 1957, startMonthDay: "0505", endMonthDay: "0921" },
  { year: 1958, startMonthDay: "0504", endMonthDay: "0921" },
  { year: 1959, startMonthDay: "0504", endMonthDay: "0919" },
  { year: 1960, startMonthDay: "0501", endMonthDay: "0917" },
  { year: 1987, startMonthDay: "0510", endMonthDay: "1011" },
  { year: 1988, startMonthDay: "0508", endMonthDay: "1009" },
];

/** 계산기가 실제 보정에 사용하는 한국 서머타임 날짜 범위와 같은 판정이다. */
export function isKoreanSummerTimeBirthDate(rawBirthDate: string): boolean {
  if (!/^\d{8}$/.test(rawBirthDate)) return false;
  const year = Number(rawBirthDate.slice(0, 4));
  const monthDay = rawBirthDate.slice(4, 8);
  const period = KOREAN_SUMMER_TIME_PERIODS.find((candidate) => candidate.year === year);
  return period != null && monthDay >= period.startMonthDay && monthDay <= period.endMonthDay;
}

/**
 * 목적:
 * 명식 등록 입력값을 검증하고 사람이 읽을 오류 문장 목록을 돌려준다. 비어 있으면 통과다.
 */
export function validateProfileFormInput(input: ProfileFormInput): string[] {
  const errors: string[] = [];

  if (!input.name.trim()) {
    errors.push("이름을 입력해주세요.");
  }

  if (!/^\d{8}$/.test(input.birthDateInput)) {
    errors.push("생년월일을 8자리 숫자로 입력해주세요. 예: 19990101");
  } else {
    const yearValue = parseInt(input.birthDateInput.substring(0, 4), 10);
    const monthValue = parseInt(input.birthDateInput.substring(4, 6), 10);
    const dayValue = parseInt(input.birthDateInput.substring(6, 8), 10);
    const currentYear = new Date().getFullYear();

    if (monthValue < 1 || monthValue > 12) {
      errors.push("월은 01~12 범위여야 합니다.");
    }
    if (dayValue < 1 || dayValue > 31) {
      errors.push("일은 01~31 범위여야 합니다.");
    }
    if (yearValue < 1900 || yearValue > currentYear) {
      errors.push(`연도는 1900~${currentYear} 범위여야 합니다.`);
    }

    // 양력일 때 실제 존재하는 날짜인지 확인한다(2월 30일 등).
    if (errors.length === 0 && input.calendarType === "SOLAR") {
      const testDate = new Date(yearValue, monthValue - 1, dayValue);
      if (
        testDate.getFullYear() !== yearValue ||
        testDate.getMonth() !== monthValue - 1 ||
        testDate.getDate() !== dayValue
      ) {
        errors.push("존재하지 않는 날짜입니다. 다시 확인해주세요.");
      }
    }
  }

  if (!input.unknownHour && !/^([01]\d|2[0-3])[0-5]\d$/.test(input.hourInput)) {
    errors.push(BIRTH_TIME_ERROR_TEXT);
  }

  // 관계는 필수(2026-07-09 필수화).
  if (input.relationshipSelection === "") {
    errors.push("관계를 선택해주세요.");
  }
  if (
    input.relationshipSelection === CUSTOM_RELATIONSHIP_VALUE &&
    input.customRelationshipInput.trim() === ""
  ) {
    errors.push("기타 관계를 직접 입력해주세요.");
  }

  return errors;
}

/** 8자리 생년월일 문자열을 "YYYY-MM-DD" 로 바꾼다. */
export function formatBirthDateToIso(rawDate: string): string {
  const digits = normalizeProfileInputDigits(rawDate);
  return `${digits.substring(0, 4)}-${digits.substring(4, 6)}-${digits.substring(6, 8)}`;
}

/** 4자리 시각 문자열에서 시를 뽑는다. 시간 모름이면 -1. */
export function extractBirthHour(hourInput: string, unknownHour: boolean): number {
  if (unknownHour) return -1;
  return parseInt(normalizeProfileInputDigits(hourInput).substring(0, 2), 10);
}

/** 4자리 시각 문자열에서 분을 뽑는다. 시간 모름이면 0. 분에 따라 시주가 갈리는 경계가 있어 반드시 보낸다. */
export function extractBirthMinute(hourInput: string, unknownHour: boolean): number {
  if (unknownHour) return 0;
  return parseInt(normalizeProfileInputDigits(hourInput).substring(2, 4), 10);
}

/** 역법 확정: 음력 + 윤달이면 LUNAR_LEAP. */
export function resolveCalendarType(
  calendarType: CalendarType,
  isLeapMonth: boolean
): CalendarType {
  if (calendarType === "LUNAR" && isLeapMonth) {
    return "LUNAR_LEAP";
  }
  return calendarType;
}

/**
 * 관계 선택을 요청 필드 두 개(프리셋 key / 직접입력 라벨)로 나눈다. 항상 한쪽은 null 이다.
 * 미선택이면 둘 다 null(백엔드가 관계 미지정을 허용한다).
 */
export function resolveRelationshipRequestFields(
  relationshipSelection: string,
  customRelationshipInput: string
): { relationshipKey: string | null; customRelationshipLabel: string | null } {
  if (relationshipSelection === CUSTOM_RELATIONSHIP_VALUE) {
    return { relationshipKey: null, customRelationshipLabel: customRelationshipInput.trim() };
  }
  if (relationshipSelection === "") {
    return { relationshipKey: null, customRelationshipLabel: null };
  }
  return { relationshipKey: relationshipSelection, customRelationshipLabel: null };
}
