// ============================================================
// 명식 목록 카드 공용 표시 도우미
// 화면 위치: /profiles (내 명식 목록 페이지)의 카드 컴포넌트들이
// 공유하는 표시용 타입과 텍스트 포맷 함수 모음.
// - ProfileSajuSummary: 카드 배지로 노출하는 사주 요약(일주/신강신약/용신) 표시 데이터
// - ProfileCompatibilityHistoryDisplayItem: "궁합 본 거" 카드 한 줄 표시 데이터
// - formatBirthHour / formatCalendarType: 출생 시각 / 역법 표시 텍스트
// 여기에는 표시(문구/타입)만 두고, API 호출이나 상태는 페이지가 소유한다.
// ============================================================

import type { CalendarType, ChartSummaryCardResponse, Gender } from "@/types/profile";
import type { ElementKey } from "@/types/api/webApiResponseResult/ganji/enums/element.enum";
import type { BodyStrengthGrade } from "@/types/api/webApiResponseResult/analysis/enums/bodyStrengthGrade.enum";
import type { HeavenlyStemKey, EarthlyBranchKey } from "@/types/core/sajuPillars";
import { getHeavenlyStemHanjaDisplay, getEarthlyBranchHanjaDisplay } from "@/utils/sajuDisplayHelpers";
import { getElementKoreanWithHanja, getTenGodGroupKorean } from "@/composables/interpretation/useSajuLabelLookup";
import { bodyStrengthGaugeStepLabelMap } from "@/data/dotori/dotoriBodyStrengthCopy";
import { heavenlyStems } from "@/utils/core/pillars/heavenlyStems";
import { earthlyBranches } from "@/utils/core/pillars/earthlyBranches";

// 프로필별 사주 요약(일주 / 신강신약 / 용신) 표시 데이터.
// 페이지에서 사주 계산 결과를 추려 만들고, 카드는 그대로 뿌리기만 한다.
// 도토리 리스킨(2026-07-18): Tailwind 색상 클래스 필드(bodyStrengthColorClass/useGodColorClass)를 없애고
// 등급 key / 일주 key 를 그대로 내려, 카드가 도토리 토큰(--dotori-*) 스코프 CSS 로 색과 그림을 정하게 했다.
export interface ProfileSajuSummary {
  dayPillarHanja: string; // 일주 한자(일간 + 일지), 예: 乙亥
  dayStemKey: HeavenlyStemKey; // 일간 천간 key. 도토리 일주 캐릭터(천간 물상 스프라이트) 선택용
  dayBranchKey: EarthlyBranchKey; // 일지 지지 key. 도토리 일주 캐릭터(띠 동물 스프라이트) 선택용
  bodyStrengthGrade: BodyStrengthGrade; // 신강신약 등급 key(극약~극왕 6단계). 배지 톤(약=수/강=화) 분기용
  bodyStrengthGradeLabel: string; // 신강신약 등급 라벨(dotoriBodyStrengthCopy 단일 원천: 극약~극왕)
  useGodElementLabel: string | null; // 용신 오행(한글 + 한자). 용신을 정하지 못한 명식은 null
  useGodElementKey: ElementKey | null; // 용신 오행 키. 용신을 정하지 못한 명식은 null
  useGodGroupLabel: string | null; // 용신 십성 그룹. 용신을 정하지 못한 명식은 null
}

/** 서버의 key 기반 요약을 내 명식·구매 목록이 함께 쓰는 카드 표시값으로 바꾼다. */
export function profileSajuSummaryFromCard(card: ChartSummaryCardResponse): ProfileSajuSummary {
  return {
    dayPillarHanja:
      getHeavenlyStemHanjaDisplay(card.dayStemKey) +
      getEarthlyBranchHanjaDisplay(card.dayBranchKey),
    dayStemKey: card.dayStemKey,
    dayBranchKey: card.dayBranchKey,
    bodyStrengthGrade: card.bodyStrengthGrade,
    bodyStrengthGradeLabel: bodyStrengthGaugeStepLabelMap[card.bodyStrengthGrade],
    useGodElementLabel: card.useGodElementKey === null
      ? null
      : getElementKoreanWithHanja(card.useGodElementKey),
    useGodElementKey: card.useGodElementKey,
    useGodGroupLabel: card.useGodGroupKey === null
      ? null
      : getTenGodGroupKorean(card.useGodGroupKey),
  };
}

/** 일주의 천간·지지 글자가 각각 자기 오행색을 쓰게 하는 공용 카드 색상. */
export function dayPillarElementColorsFor(summary: ProfileSajuSummary | null): string[] {
  if (!summary) return [];
  return [
    `var(--dotori-element-${heavenlyStems[summary.dayStemKey].element.key})`,
    `var(--dotori-element-${earthlyBranches[summary.dayBranchKey].element.key})`,
  ];
}

// "궁합 본 거" / "숨긴 궁합" 카드 한 줄 표시용 데이터.
// 페이지에서 조회 이력 + 명식 목록을 조합해 만들어 내려준다.
export interface ProfileCompatibilityHistoryDisplayItem {
  compatibilityViewHistoryId: number;
  compatibilitySnapshotId: number;
  personAProfileId: number;
  personBProfileId: number;
  relationshipType: string;
  isHidden: boolean;
  selfName: string; // 본인 쪽 명식 이름. 삭제된 명식이면 "(삭제된 명식)"
  counterpartName: string; // 상대 쪽 명식 이름. 삭제된 명식이면 "(삭제된 명식)"
  selfBirthText: string;
  counterpartBirthText: string;
  relationshipLabel: string;
  viewedAtText: string; // KST 기준 조회일 표시 텍스트
}

// 출생 시각 표시 포맷
export function formatBirthHour(hour: number): string {
  if (hour === -1) return "(시 모름)";
  return `${String(hour).padStart(2, "0")}시`;
}

/** 명식 카드에서 쓰는 분 단위 출생 시각. */
export function formatBirthTime(hour: number, minute: number): string {
  if (hour === -1) return "(시 모름)";
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

// 역법 표시 포맷
export function formatCalendarType(type: CalendarType): string {
  switch (type) {
    case "SOLAR":
      return "양력";
    case "LUNAR":
      return "음력";
    case "LUNAR_LEAP":
      return "윤달";
    default:
      return type;
  }
}

/**
 * 명식 카드와 구매 서재가 함께 쓰는 출생 정보 한 줄.
 * 이름이나 상품명과 섞지 않고 `1987-01-26 02:11 남 양력` 순서로 고정한다.
 */
export function formatProfileBirthLine(profile: {
  birthDate: string;
  birthHour: number;
  birthMinute: number;
  gender: Gender;
  calendarType: CalendarType;
}): string {
  return [
    profile.birthDate,
    formatBirthTime(profile.birthHour, profile.birthMinute),
    profile.gender === "MALE" ? "남" : "여",
    formatCalendarType(profile.calendarType),
  ].join(" ");
}

// ============================================================
// 신강신약 배지 톤(2026-07-18 도토리 리스킨): 등급을 약/강 두 계열로 접어
// 카드 scoped CSS 클래스 이름으로 바꾼다. 색 값 자체는 카드 쪽 CSS 가
// --dotori-element-water(약 계열) / --dotori-element-fire(강 계열) 토큰으로 정의한다.
// ============================================================

// 카드 scoped CSS 와 짝을 이루는 클래스 이름 유니언(오타 방지용 강타입).
export type BodyStrengthToneClassName = "strength-tone-weak" | "strength-tone-strong";

// 약 계열(극약/태약/신약) = 수(水) 톤, 강 계열(신강/태왕/극왕) = 화(火) 톤.
export function getBodyStrengthToneClassName(grade: BodyStrengthGrade): BodyStrengthToneClassName {
  const weakFamilyGrades: readonly BodyStrengthGrade[] = ["extremeWeak", "weak", "mildWeak"];
  return weakFamilyGrades.includes(grade) ? "strength-tone-weak" : "strength-tone-strong";
}

// ============================================================
// 명식 검색 지원(2026-07-05): 검색어 하이라이트 조각 분해 + 간지 한자->한글 변환.
// ============================================================

// 텍스트를 [일반, 매칭, 일반...] 조각으로 나눈다. "이상준" + "상" -> [이][상*][준].
// 같은 글자가 여러 번 나오면 전부 매칭 조각이 된다. 카드의 이름/배지 하이라이트 공용.
export interface HighlightPart {
  text: string;
  matched: boolean;
}

export function splitByQuery(text: string, query: string): HighlightPart[] {
  const trimmedQuery = query.trim();
  if (trimmedQuery === "" || !text.includes(trimmedQuery)) {
    return [{ text, matched: false }];
  }
  const parts: HighlightPart[] = [];
  let remaining = text;
  while (remaining.length > 0) {
    const matchIndex = remaining.indexOf(trimmedQuery);
    if (matchIndex < 0) {
      parts.push({ text: remaining, matched: false });
      break;
    }
    if (matchIndex > 0) {
      parts.push({ text: remaining.slice(0, matchIndex), matched: false });
    }
    parts.push({ text: trimmedQuery, matched: true });
    remaining = remaining.slice(matchIndex + trimmedQuery.length);
  }
  return parts;
}

// 간지 한자 -> 한글 독음(천간 10 + 지지 12). 일주 "乙亥" -> "을해" 검색 지원용.
const GANJI_KOREAN_BY_HANJA: Record<string, string> = {
  甲: "갑",
  乙: "을",
  丙: "병",
  丁: "정",
  戊: "무",
  己: "기",
  庚: "경",
  辛: "신",
  壬: "임",
  癸: "계",
  子: "자",
  丑: "축",
  寅: "인",
  卯: "묘",
  辰: "진",
  巳: "사",
  午: "오",
  未: "미",
  申: "신",
  酉: "유",
  戌: "술",
  亥: "해",
};

// 간지 한자 문자열을 한글 독음으로 변환한다("乙亥" -> "을해"). 매핑에 없는 글자는 그대로 둔다.
export function ganjiHanjaToKorean(hanja: string): string {
  return [...hanja].map((character) => GANJI_KOREAN_BY_HANJA[character] ?? character).join("");
}
