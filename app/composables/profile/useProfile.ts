// 공개용 소스 발췌본입니다. 생략 범위는 docs/publication-scope.md를 참고하세요.
// ============================================================
// 명식(Profile) 관련 composable
// 명식 CRUD + 사주 계산 요청
// ============================================================

import { useApi } from "@/composables/useApi";
import type { ApiResponse } from "@/types/api";
import type {
  ChartSummaryCardResponse,
  ProfileCreateRequest,
  ProfileResponse,
  RelationshipOption,
  SajuCalculationRequestResponse,
  SajuResultResponse,
} from "@/types/profile";

export function useProfile() {
  const { authenticatedFetch } = useApi();

  // ============================================================
  // 명식 등록
  // ============================================================
  async function createProfile(
    request: ProfileCreateRequest
  ): Promise<ApiResponse<ProfileResponse>> {
    return await authenticatedFetch<ProfileResponse>("/api/profiles/create", {
      method: "POST",
      body: request,
    });
  }

  // ============================================================
  // 내 명식 목록 조회
  // 페이지네이션 없음. 유저당 명식 수가 적으므로 전체 반환.
  // is_deleted=true인 명식은 포함되지 않는다.
  // ============================================================
  async function fetchMyProfiles(): Promise<ApiResponse<ProfileResponse[]>> {
    return await authenticatedFetch<ProfileResponse[]>("/api/profiles/my-list");
  }

  // ============================================================
  // 관계 선택지 조회 (백엔드 코드 카탈로그 기반, V162 key 체계)
  // [{key, label}] 목록을 받아 label 을 그리고 저장 시 key 를 보낸다.
  // 프리셋 추가는 백엔드 카탈로그 수정 + 배포로 이뤄지며 프론트는 목록을 그대로 그린다.
  // 기타(직접입력)는 화면이 항상 별도로 덧붙이므로 이 목록에는 포함되지 않는다.
  // ============================================================
  async function fetchRelationshipOptions(): Promise<ApiResponse<RelationshipOption[]>> {
    return await authenticatedFetch<RelationshipOption[]>("/api/profiles/relationship-options");
  }

  // ============================================================
  // 명식 상세 조회
  // ============================================================
  async function fetchProfileDetail(profileId: number): Promise<ApiResponse<ProfileResponse>> {
    return await authenticatedFetch<ProfileResponse>(`/api/profiles/${profileId}/detail`);
  }

  // ============================================================
  // 명식 수정
  // hasInterpretation=true인 명식은 관계만 수정 가능하다. 이름·출생 입력 변경은 PROFILE_003.
  // 구매 통변이 없는 명식의 계산 입력 수정만 기존 사주 결과(saju_results)를 삭제한다.
  // ============================================================
  async function updateProfile(
    profileId: number,
    request: ProfileCreateRequest
  ): Promise<ApiResponse<ProfileResponse>> {
    return await authenticatedFetch<ProfileResponse>(`/api/profiles/${profileId}/update`, {
      method: "POST",
      body: request,
    });
  }

  // ============================================================
  // 명식 삭제 (Soft Delete)
  // hasInterpretation=true인 명식은 삭제 불가 (PROFILE_003 에러).
  // ============================================================
  async function deleteProfile(profileId: number): Promise<ApiResponse<null>> {
    return await authenticatedFetch<null>(`/api/profiles/${profileId}/delete`, { method: "POST" });
  }
  // 공개용 발췌: 테스트 데이터 정리 기능 생략.


  // ============================================================
  // 대표 명식 설정
  // 기존 대표 명식이 있으면 해제 후 새로 설정.
  // ============================================================
  async function setRepresentative(profileId: number): Promise<ApiResponse<ProfileResponse>> {
    return await authenticatedFetch<ProfileResponse>(
      `/api/profiles/${profileId}/set-representative`,
      { method: "POST" }
    );
  }

  // ============================================================
  // 숨김 토글
  // ============================================================
  async function toggleHidden(profileId: number): Promise<ApiResponse<ProfileResponse>> {
    return await authenticatedFetch<ProfileResponse>(`/api/profiles/${profileId}/toggle-hidden`, {
      method: "POST",
    });
  }

  // ============================================================
  // 사주 계산 요청
  // 명식의 생년월일시로 사주 원국을 계산한다.
  // 백엔드가 saju-calculator를 HTTP로 호출한다.
  // 이미 계산 결과가 있으면 캐시 반환.
  // ============================================================
  async function calculateSaju(profileId: number): Promise<ApiResponse<SajuResultResponse>> {
    const accepted = await authenticatedFetch<SajuCalculationRequestResponse>(
      `/api/saju/${profileId}/calculate`,
      { method: "POST" }
    );
    if (!accepted.success || !accepted.data) {
      return { success: false, data: null, error: accepted.error };
    }
    if (accepted.data.status === "COMPLETED" && accepted.data.result) {
      return { success: true, data: accepted.data.result, error: null };
    }
    if (accepted.data.status === "HELD_REVIEW") {
      return {
        success: false,
        data: null,
        error: { code: "SAJU_HELD_REVIEW", message: "자동 재시도를 멈추고 운영 확인 중입니다." },
      };
    }
    return {
      success: false,
      data: null,
      error: { code: "SAJU_CALCULATION_PENDING", message: "계산 중이에요. 완료되면 푸시로 알려드려요." },
    };
  }

  /** 완료 푸시 또는 사용자의 결과 확인 버튼에서만 한 번 호출한다. */
  async function fetchSajuCalculationStatus(
    profileId: number
  ): Promise<ApiResponse<SajuCalculationRequestResponse>> {
    return await authenticatedFetch<SajuCalculationRequestResponse>(
      `/api/saju/${profileId}/calculation-status`
    );
  }

  // ============================================================
  // 명식 요약 카드 값 일괄 조회 (목록 화면 전용)
  //
  // 내 활성 명식 전건의 일주 / 신강신약 / 용신을 한 번에 받는다.
  //
  // 왜 있는가: 예전에는 목록 화면이 명식마다 calculateSaju 를 병렬 호출했다. 그 응답은
  // 원국 전체(명식당 약 2.58MB)라, 명식 100건이면 목록에 들어갈 때마다 약 258MB 를 받아
  // 카드에 쓰는 100바이트 미만을 꺼내 썼다. 게다가 백엔드 캐시가 꺼져 있어 매번 다시 계산했다.
  // 이 API 는 저장된 요약 스냅샷만 읽어 같은 화면을 요청 1회, 응답 수 KB 로 끝낸다.
  //
  // 명식 상세 화면은 원국 전체가 필요하므로 계속 calculateSaju 를 쓴다.
  // ============================================================
  async function fetchChartSummaries(): Promise<ApiResponse<ChartSummaryCardResponse[]>> {
    return await authenticatedFetch<ChartSummaryCardResponse[]>("/api/saju/chart-summaries");
  }

  // ============================================================
  // 사주 계산 결과 조회 (이미 계산된 결과만)
  // 아직 계산하지 않은 명식이면 INTERP_008 에러.
  // ============================================================
  async function fetchSajuResult(profileId: number): Promise<ApiResponse<SajuResultResponse>> {
    return await authenticatedFetch<SajuResultResponse>(`/api/saju/${profileId}/result`);
  }

  return {
    createProfile,
    fetchMyProfiles,
    fetchRelationshipOptions,
    fetchProfileDetail,
    updateProfile,
    deleteProfile,
    setRepresentative,
    toggleHidden,
    calculateSaju,
    fetchSajuCalculationStatus,
    fetchChartSummaries,
    fetchSajuResult,
  };
}
