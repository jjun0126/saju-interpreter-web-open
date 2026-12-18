// ============================================================
// 홈 진입 카드 구성 조회 composable
//
// 홈 타일(사주/궁합/소개팅/수다방/실험실, 사주를 나눈 다람쥐/스승)의 노출/순서/라벨은
// DB(home_menu_entry, V129)가 원본이고, 프론트 코드에 내장된 기본 타일 정의는 fallback 이다.
// - API 성공: 운영자가 어드민에서 켠 타일이 순서대로 온다(배포 없이 홈 구성 변경).
// - 홈 화면은 성공한 빈 목록과 실패(null)를 구분한다. 조회 중에는 임시 메뉴를 내보내지 않는다.
// - 기존 상품 진입 소비자는 fetchHomeMenu의 빈 배열 실패 계약을 유지한다.
//
// 타일의 라우트·로그인 분기는 이 데이터가 아니라 HomeEntryCardGrid 의 코드 정의가 menuKey 로
// 보유한다. 그림만은 예외로, 어드민에 등록된 이미지가 있으면(imageUrl) 그 이미지가 코드의
// 도트 씬을 대신한다(V144). 등록이 없으면 지금까지와 똑같이 도트 씬으로 그린다.
// ============================================================

import { useApi } from "@/composables/useApi";
import { resolveCoreApiUrl } from "@/utils/coreApiUrl";

export interface HomeMenuItem {
  // 타일 식별 key. HomeEntryCardGrid 의 코드 정의와 매칭된다.
  menuKey: string;
  // 노출 순서(작을수록 앞). 백엔드가 이미 정렬해 보내지만 타입에 명시해 둔다.
  sortOrder: number;
  // 라벨 덮어쓰기. null 이면 그리드의 기본 라벨을 쓴다.
  labelOverride: string | null;
  // 캡션 덮어쓰기. null 이면 그리드의 기본 캡션을 쓴다.
  captionOverride: string | null;
  // 사주 타일이 가리킬 통변 상품 id. 비-사주 타일은 null.
  targetProductId: number | null;
  // 목적지 타입(sajuReading / compatibility / matchmaking / village / chat / lab). 프론트가 이걸로 라우팅한다.
  templateType: string | null;
  // 로그인 필요 여부 오버라이드. null 이면 목적지별 코드 기본값을 쓴다(어드민 제어, V141).
  requiresLoginOverride: boolean | null;
  // 어드민에 등록된 타일 그림의 절대 URL. null 이면 코드의 도트 씬으로 그린다(V144).
  // 백엔드는 상대 경로로 주고, 이 composable 이 API base 를 붙여 절대 URL 로 바꾼다.
  imageUrl: string | null;
  // 그림 렌더 방식. pixelated = 도트 그림(경계 보존), smooth = 일반 일러스트(보간).
  imageRenderMode: string | null;
  // 연결된 공개 상품의 최종 판매가(타일 판매가가 있으면 그 값, 없으면 상품 기본가).
  // 홈 카드는 이 값을 그대로 표시하고, 결제도 이 타일 id 기준으로 같은 값이 검증된다.
  productPriceCash: number | null;
  productPricePoint: number | null;
  // 상품 기본가(정가). 최종가보다 크면 할인 표시에 쓴다(V240).
  basePriceCash: number | null;
  basePricePoint: number | null;
  // 결제 시 판매 출처 검증용 타일 id. 주문 요청(homeMenuEntryId)에 그대로 실어 보낸다(V240).
  homeMenuEntryId: number | null;
  // 숨김과 별개인 실시간 이용 상태. TEMPORARILY_PAUSED여도 타일은 홈에 남는다.
  availability: "AVAILABLE" | "TEMPORARILY_PAUSED";
  availabilityMessage: string | null;
  estimatedWaitMinutes: number | null;
}

interface HomeMenuResponseBody {
  items: HomeMenuItem[];
}

export function useHomeMenu() {
  const { publicFetch, coreApiBaseUrl } = useApi();

  /**
   * 타일 그림의 상대 경로를 절대 URL 로 바꾼다.
   *
   * 백엔드가 상대 경로를 주는 이유는 도메인을 응답에 박지 않기 위해서다(환경별로 다르다).
   * 변환을 컴포넌트가 아니라 여기서 하는 이유는, 그리드가 API base 를 알 필요가 없도록
   * 하기 위해서다 - 그리드는 "그릴 URL" 만 받는다.
   */
  function toAbsoluteImageUrl(relativePath: string | null): string | null {
    if (!relativePath) {
      return null;
    }
    return relativePath.startsWith("http")
      ? relativePath
      : resolveCoreApiUrl(coreApiBaseUrl, relativePath);
  }

  /** 성공한 빈 목록([])을 조회 실패(null)와 구분한다. */
  async function fetchHomeMenuResult(): Promise<HomeMenuItem[] | null> {
    try {
      const response = await publicFetch<HomeMenuResponseBody>("/api/home-menu");
      if (response.success && response.data) {
        const items = response.data.items ?? [];
        return items.map((item) => ({
          ...item,
          imageUrl: toAbsoluteImageUrl(item.imageUrl ?? null),
        }));
      }
      return null;
    } catch {
      return null;
    }
  }

  /** 상품 진입 소비자의 기존 실패 계약은 유지한다. */
  async function fetchHomeMenu(): Promise<HomeMenuItem[]> {
    return (await fetchHomeMenuResult()) ?? [];
  }

  return {
    fetchHomeMenu,
    fetchHomeMenuResult,
  };
}
