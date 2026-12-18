// ============================================================
// 명식 (Profile) 관련 타입 정의
// 백엔드 ProfileManagementResponse 레코드 필드명 기준
// ============================================================

import type { HeavenlyStemKey } from "@/types/api/webApiResponseResult/ganji/enums/heavenlyStem.enum";
import type { EarthlyBranchKey } from "@/types/api/webApiResponseResult/ganji/enums/earthlyBranch.enum";
import type { ElementKey } from "@/types/api/webApiResponseResult/ganji/enums/element.enum";
import type { TenGodGroupKey } from "@/types/api/webApiResponseResult/tenGods/enums/tenGodGroup.enum";
import type { BodyStrengthGrade } from "@/types/api/webApiResponseResult/analysis/enums/bodyStrengthGrade.enum";

// 성별: 백엔드는 대문자 Enum으로 받는다
export type Gender = "MALE" | "FEMALE";

// 역법: 양력, 음력, 윤달
export type CalendarType = "SOLAR" | "LUNAR" | "LUNAR_LEAP";

// POST /api/profiles/create 및 POST /api/profiles/{profileId}/update 요청 본문
export interface ProfileCreateRequest {
  // 유저 자유 입력. 1~50자.
  name: string;
  // "YYYY-MM-DD" 형식
  birthDate: string;
  // 0~23 정수. 모르면 -1
  birthHour: number;
  // 출생 분(0~59). 시간 모름이면 0. 분에 따라 시주가 갈리는 경계 시각이 있어 반드시 보낸다(V89).
  // (2026-08-05 실사에서 발견: 입력창은 4자리(HHmm)를 받는데 분을 버리고 있었다.)
  birthMinute: number;
  gender: Gender;
  calendarType: CalendarType;
  // 관계 프리셋 key(V162 key 체계, 예: "partner"). 관계 선택지에서 고른 항목의 key.
  // 기타(직접입력)이거나 미선택이면 null. 유효 key 는 백엔드 카탈로그가 검증한다.
  relationshipKey: string | null;
  // 기타(직접입력) 관계 라벨. 프리셋에 없는 관계를 직접 적었을 때만. 아니면 null.
  customRelationshipLabel: string | null;
  // 대표(기본 표시) 명식으로 지정할지. 본인(isSelf)으로 등록하면 대표도 함께 지정된다.
  isRepresentative: boolean;
  // 본인 명식으로 등록할지(V142, 대표와 분리). 유저당 최대 1개. 오늘의운세·소개팅 기준.
  isSelf: boolean;
}

// 명식 목록/상세 조회 응답 항목
// 백엔드 ProfileManagementResponse 레코드 필드명 그대로 사용
export interface ProfileResponse {
  // 백엔드 필드명: sajuProfileId (profileId가 아님)
  sajuProfileId: number;
  name: string;
  birthDate: string;
  birthHour: number;
  // 출생 분(0~59). 시간 모름(birthHour=-1)이면 항상 0. 수정 프리필에 쓴다.
  birthMinute: number;
  gender: Gender;
  calendarType: CalendarType;
  // 관계 프리셋 key(V162). 기타(직접입력)이거나 미선택이면 null.
  relationshipKey: string | null;
  // 기타(직접입력) 관계 라벨. 프리셋 선택/미선택이면 null.
  customRelationshipLabel: string | null;
  // 표시용 관계 라벨(서버 확정). 직접입력이면 그 텍스트, 프리셋이면 카탈로그 라벨, 미선택이면 null.
  // 화면은 key -> label 매핑을 중복 보유하지 않고 이 값을 그대로 쓴다.
  relationshipLabel: string | null;
  isRepresentative: boolean;
  // 본인 명식 여부(V142, 대표와 분리).
  isSelf: boolean;
  isHidden: boolean;
  // true이면 수정/삭제 불가 (숨김만 가능)
  hasInterpretation: boolean;
  createdAt: string;
}

// GET /api/profiles/relationship-options 응답 항목(V162 key 체계).
// 선택지의 단일 출처는 백엔드 코드 카탈로그다. 화면은 label 을 그리고 저장 시 key 를 보낸다.
export interface RelationshipOption {
  key: string;
  label: string;
}

// POST /api/saju/{profileId}/calculate 응답
/**
 * 명식 목록 카드가 쓰는 요약 값(GET /api/saju/chart-summaries).
 *
 * 서버가 저장된 요약 스냅샷에서 발라내 준다. 라벨(한글/한자)은 오지 않는다 -
 * 화면이 이미 key -> 표시 매핑을 가지고 있어서, 서버가 라벨까지 내려주면
 * 같은 매핑이 두 곳에 존재하게 된다.
 */
export interface ChartSummaryCardResponse {
  sajuProfileId: number;
  dayStemKey: HeavenlyStemKey;
  dayBranchKey: EarthlyBranchKey;
  bodyStrengthGrade: BodyStrengthGrade;
  /** 용신 오행 key. 계산기가 용신을 못 정하는 명식이면 null */
  useGodElementKey: ElementKey | null;
  /** 용신 십성 그룹 key. 계산기가 용신을 못 정하는 명식이면 null */
  useGodGroupKey: TenGodGroupKey | null;
  hourKnown: boolean;
}

export interface SajuResultResponse {
  sajuResultId: number;
  sajuProfileId: number;
  // 사주 계산 결과 전체.
  // 백엔드에서 Object로 파싱하여 JSON 객체로 반환한다.
  // saju-calculator의 SajuResult 타입을 따른다.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  resultData: Record<string, any>;
  calculatorVersion: string | null;
  createdAt: string;
}

export interface SajuCalculationRequestResponse {
  status: "PENDING" | "COMPLETED" | "HELD_REVIEW";
  result: SajuResultResponse | null;
}
