// ============================================================
// 명식 목록(pages/profiles/index.vue)의 순수 표시 변환
//
// - profileSearchableTexts: 검색바가 비교할 글자 모음(이름 + 사주 요약)
// - compatibilityHistoryDisplayItem: 궁합 열람 이력 1건 -> 카드 표시 항목
// ============================================================
import type { CompatibilityViewHistoryItem } from "@/composables/compatibility/useCompatibilityViewHistory";
import { RELATIONSHIP_TYPE_LABELS } from "@/data/compatibility/relationshipTypeOptions";
import type { ProfileResponse } from "@/types/profile";
import {
  formatProfileBirthLine,
  ganjiHanjaToKorean,
  type ProfileCompatibilityHistoryDisplayItem,
  type ProfileSajuSummary,
} from "@/utils/profile/profileCardDisplayHelpers";

/**
 * 명식 1건의 검색 대상 텍스트를 모은다(이름 + 사주 요약. 요약 미계산이면 이름만).
 * 검색 대상: 이름 + 일주 한자/한글, 신강신약 라벨, 용신 오행·십성.
 * 예: "이" -> 이상준/이유진, "을해"·"乙亥" -> 일주 을해, "화" -> 용신 화(火), "신강" -> 신강 등급.
 */
export function profileSearchableTexts(
  profile: ProfileResponse,
  summary: ProfileSajuSummary | undefined,
): string[] {
  const texts: string[] = [profile.name];
  if (summary) {
    texts.push(
      summary.dayPillarHanja,
      ganjiHanjaToKorean(summary.dayPillarHanja),
      summary.bodyStrengthGradeLabel,
    );
    if (summary.useGodElementLabel) texts.push(summary.useGodElementLabel);
    if (summary.useGodGroupLabel) texts.push(summary.useGodGroupLabel);
  }
  return texts;
}

/**
 * 서버 궁합 열람 이력 1건을 카드 표시용 항목으로 바꾼다(이름, 관계 라벨, 조회 시각 문구).
 * 관계 라벨은 직접 적은 라벨 > 관계 종류 라벨 > "기타"(custom) > 관계 종류 값 순으로 고른다.
 */
export function compatibilityHistoryDisplayItem(
  history: CompatibilityViewHistoryItem,
): ProfileCompatibilityHistoryDisplayItem {
  const label = history.relationshipLabel
    || (RELATIONSHIP_TYPE_LABELS[history.relationshipType as keyof typeof RELATIONSHIP_TYPE_LABELS]
      ?? (history.relationshipType === "custom" ? "기타" : history.relationshipType));
  return {
    ...history,
    selfName: history.personA.name,
    counterpartName: history.personB.name,
    selfBirthText: formatProfileBirthLine(history.personA),
    counterpartBirthText: formatProfileBirthLine(history.personB),
    relationshipLabel: label,
    viewedAtText: new Intl.DateTimeFormat("ko-KR", {
      month: "long", day: "numeric", hour: "2-digit", minute: "2-digit",
      timeZone: "Asia/Seoul",
    }).format(new Date(history.updatedAt)),
  };
}
