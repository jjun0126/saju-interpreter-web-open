import { computed, onScopeDispose, ref, watch } from "vue";
import { useApi } from "@/composables/useApi";

/** 회원가입과 명식 등록에서 같은 계산기의 날짜 판정을 사용한다. 출생 입력은 저장하지 않는다. */
export function useLeapMonthValidation(birthDate: () => string, selected: () => boolean) {
  const { authenticatedFetch } = useApi();
  const message = ref("");
  const checking = ref(false);
  const key = computed(() => {
    const digits = birthDate().replace(/\D/g, "");
    return selected() && /^\d{8}$/.test(digits) ? digits : "";
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  let controller: AbortController | undefined;
  let checkedKey = "";
  let valid = false;
  let generation = 0;
  let flight: Promise<boolean> | undefined;

  async function check(): Promise<boolean> {
    if (timer) clearTimeout(timer);
    const input = key.value;
    if (!input) return !selected();
    if (checkedKey === input) return valid;
    if (flight) return flight;
    const owner = generation;
    const requestController = new AbortController();
    controller = requestController;
    checking.value = true;
    flight = (async () => {
      try {
        const response = await authenticatedFetch<unknown>("/api/ilju", {
          method: "POST",
          signal: requestController.signal,
          body: {
            birthDate: `${input.slice(0, 4)}-${input.slice(4, 6)}-${input.slice(6)}`,
            birthHour: -1,
            birthMinute: 0,
            gender: "FEMALE",
            calendarType: "LUNAR_LEAP",
          },
        });
        if (owner !== generation) return false;
        valid = response.success;
        // 통신 오류는 다음 제출에서 다시 확인한다. 확정된 날짜 판정만 재사용한다.
        checkedKey = response.success || response.error?.code === "SAJU_008" ? input : "";
        message.value = response.success
          ? ""
          : response.error?.code === "SAJU_008"
            ? "입력한 날짜에는 윤달이 없습니다. 음력 평달인지 생년월일을 다시 확인해주세요."
            : "윤달 여부를 확인하지 못했어요. 잠시 후 다시 시도해주세요.";
        return valid;
      } catch {
        if (owner === generation)
          message.value = "윤달 여부를 확인하지 못했어요. 잠시 후 다시 시도해주세요.";
        return false;
      } finally {
        if (owner === generation) {
          checking.value = false;
          flight = undefined;
        }
      }
    })();
    return flight;
  }

  watch(
    key,
    () => {
      generation++;
      if (timer) clearTimeout(timer);
      controller?.abort();
      flight = undefined;
      checkedKey = "";
      valid = false;
      message.value = "";
      checking.value = false;
      if (key.value)
        timer = setTimeout(() => {
          void check();
        }, 300);
    },
    { immediate: true, flush: "sync" }
  );
  onScopeDispose(() => {
    generation++;
    if (timer) clearTimeout(timer);
    controller?.abort();
  });
  return { message, checking, check };
}
