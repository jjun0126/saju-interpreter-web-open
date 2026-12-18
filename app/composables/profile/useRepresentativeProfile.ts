import { computed } from "vue";
import { useProfile } from "@/composables/profile/useProfile";
import { useAuthStore } from "@/stores/useAuthStore";
import type { ProfileResponse } from "@/types/profile";
import { captureAuthSession, type AuthSessionOwner } from "@/utils/authSessionOwner";

// 레이아웃·홈·상품 카드가 첫 진입에서 동시에 대표 명식을 요구한다.
// loading boolean만 보고 현재값을 반환하면 첫 요청이 끝나기 전의 null이 다른 호출자에게
// 전달되어, 구매 상태 조회 같은 후속 작업이 영구히 건너뛰어진다. 같은 useState ref를 키로
// 진행 중 Promise를 공유해 요청은 한 번만 보내고 모든 호출자가 같은 완료 값을 받게 한다.
interface RepresentativeProfileLoadFlight {
  promise: Promise<ProfileResponse | null>;
  isCurrent: () => boolean;
}
const representativeProfileLoadFlights = new WeakMap<object, RepresentativeProfileLoadFlight>();
const representativeProfileLoadGenerations = new WeakMap<object, number>();

/** 헤더와 상품 진입이 함께 쓰는 현재 대표 명식 상태. */
export function useRepresentativeProfile() {
  const representativeProfile = useState<ProfileResponse | null>(
    "representative-profile",
    () => null
  );
  const loaded = useState<boolean>("representative-profile-loaded", () => false);
  const loading = useState<boolean>("representative-profile-loading", () => false);
  /** 마지막으로 서버 목록으로 대표 명식을 정한 시각(ms). 홈 복귀 강제 갱신을 짧은 시간 안에서 건너뛴다. */
  const loadedAt = useState<number>("representative-profile-loaded-at", () => 0);
  // flight·세대 표의 열쇠. useState 는 부를 때마다 새 ref(toRef)를 돌려주므로 ref 를 열쇠로 쓰면
  // 레이아웃·홈 카드처럼 따로 부른 호출자끼리 진행 중 요청을 못 찾아 각자 다시 보낸다.
  // 값으로 담긴 객체는 payload 안에서 하나라 모든 호출자가 같은 열쇠를 본다.
  const flightKey: object = useState<Record<string, never>>(
    "representative-profile-flight-key",
    () => ({})
  ).value;
  const { fetchMyProfiles } = useProfile();
  const authStore = useAuthStore();

  function loadRepresentativeProfile(force = false): Promise<ProfileResponse | null> {
    if (loaded.value && !force) return Promise.resolve(representativeProfile.value);

    const currentFlight = representativeProfileLoadFlights.get(flightKey);
    if (currentFlight?.isCurrent()) return currentFlight.promise;

    loading.value = true;
    const owner = captureAuthSession(authStore);
    const generation = representativeProfileLoadGenerations.get(flightKey) ?? 0;
    const isCurrent = () =>
      owner.isCurrent() &&
      generation === (representativeProfileLoadGenerations.get(flightKey) ?? 0);
    // Promise 등록 뒤 요청을 시작한다. 동기 예외도 finally에서 자기 flight만 정리한다.
    const flight: RepresentativeProfileLoadFlight = {
      isCurrent,
      promise: Promise.resolve().then(async () => {
        try {
          if (!isCurrent()) return null;
          const response = await fetchMyProfiles();
          if (!isCurrent()) return null;
          // 일시적인 조회 실패는 대표 명식 삭제가 아니다. 같은 세션의 마지막 유효값을
          // 유지해야 홈 복귀 시 이미 구매한 상품이 가격 표시로 되돌아가지 않는다.
          if (response.success && response.data) {
            representativeProfile.value =
              response.data.find((profile) => profile.isRepresentative && !profile.isHidden) ??
              null;
            loaded.value = true;
            loadedAt.value = Date.now();
          }
          return representativeProfile.value;
        } catch {
          return isCurrent() ? representativeProfile.value : null;
        } finally {
          // 이전 계정/clear 전 요청이 새 요청의 loading과 공유 Promise를 지우면 안 된다.
          if (representativeProfileLoadFlights.get(flightKey) === flight) {
            loading.value = false;
            representativeProfileLoadFlights.delete(flightKey);
          }
        }
      }),
    };
    representativeProfileLoadFlights.set(flightKey, flight);
    return flight.promise;
  }

  /**
   * 다른 곳(온보딩 확인)이 같은 세션에서 막 받은 명식 목록으로 대표 명식을 채운다.
   * 첫 진입에서 같은 /api/profiles/my-list 를 한 번 더 부르지 않게 하고, 홈 카드가 더 일찍 출발하게 한다.
   * 이미 불러왔거나 그사이 세션이 바뀌었으면 건드리지 않는다.
   */
  function adoptProfileList(profiles: ProfileResponse[], owner: AuthSessionOwner): void {
    if (loaded.value || !owner.isCurrent()) return;
    representativeProfile.value =
      profiles.find((profile) => profile.isRepresentative && !profile.isHidden) ?? null;
    loaded.value = true;
    loadedAt.value = Date.now();
  }

  /**
   * 홈 진입·복귀 때 다른 기기에서 바뀐 대표 명식을 잡으려고 강제로 다시 받는다.
   * 다만 방금(freshWithinMs 안) 받은 목록이 있으면 그대로 쓴다. 첫 진입에서 온보딩 확인이
   * 0.1초 전에 받은 목록을 또 받던 중복을 없앤다. 이 탭 안의 변경(명식 화면의 대표 지정)은
   * 그 화면이 loadRepresentativeProfile(true) 로 바로 갱신하므로 이 창에 걸리지 않는다.
   */
  function refreshRepresentativeProfile(freshWithinMs = 5_000): Promise<ProfileResponse | null> {
    if (loaded.value && Date.now() - loadedAt.value < freshWithinMs) {
      return Promise.resolve(representativeProfile.value);
    }
    return loadRepresentativeProfile(true);
  }

  function clearRepresentativeProfile(): void {
    representativeProfileLoadGenerations.set(
      flightKey,
      (representativeProfileLoadGenerations.get(flightKey) ?? 0) + 1
    );
    representativeProfileLoadFlights.delete(flightKey);
    representativeProfile.value = null;
    loaded.value = false;
    loadedAt.value = 0;
    loading.value = false;
  }

  return {
    representativeProfile,
    /** 이 세션에서 대표 명식을 정했는지(없음으로 정한 것도 포함). */
    representativeProfileLoaded: computed(() => loaded.value),
    loadRepresentativeProfile,
    refreshRepresentativeProfile,
    clearRepresentativeProfile,
    adoptProfileList,
  };
}
