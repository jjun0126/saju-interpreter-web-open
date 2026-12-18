// ============================================================
// 백엔드 공통 API 응답 래퍼 타입
// 모든 백엔드 응답은 이 형식으로 감싸져 있다.
// ============================================================

// 성공 시 error는 null, 실패 시 data는 null
export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error: ApiError | null;
}

// 에러 코드 체계:
// AUTH_   : 인증 관련
// PROFILE_: 명식 관련
// SAJU_   : 사주 계산 관련
// INTERP_ : 통변 관련
// CREDIT_ : 크레딧 관련
// COMMON_ : 공통
export interface ApiError {
  code: string;
  message: string;
  diagnostic?: {
    developerMessage?: string;
  };
}
