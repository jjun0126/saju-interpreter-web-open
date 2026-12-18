import { ref, type Ref } from "vue";
import { useApi } from "@/composables/useApi";
import type { IljuBirthInput } from "@/utils/profile/iljuSignupDraft";
import type { CalendarType, Gender } from "@/types/profile";

type BirthFields = {
  name: Ref<string>;
  birthDate: Ref<string>;
  hour: Ref<string>;
  unknownHour: Ref<boolean>;
  calendar: Ref<CalendarType>;
  leap: Ref<boolean>;
  gender: Ref<Gender>;
};

export function useIljuSignupDraft(fields: BirthFields) {
  const route = useRoute();
  const router = useRouter();
  const { authenticatedFetch } = useApi();
  const token =
    typeof route.query.iljuDraft === "string" && /^[A-Za-z0-9_-]{43}$/.test(route.query.iljuDraft)
      ? route.query.iljuDraft
      : null;
  const pending = ref(Boolean(token));
  const inputSignature = () =>
    Object.values(fields)
      .map((field) => field.value)
      .join("|");
  async function restore(): Promise<boolean> {
    if (!token) return false;
    const before = inputSignature();
    const response = await authenticatedFetch<IljuBirthInput>(`/api/ilju/signup-drafts/${token}`);
    if (!response.success || !response.data || inputSignature() !== before) return false;
    const input = response.data;
    fields.name.value = input.name;
    fields.birthDate.value = input.birthDate;
    fields.hour.value =
      input.birthHour === -1
        ? ""
        : `${String(input.birthHour).padStart(2, "0")}:${String(input.birthMinute).padStart(2, "0")}`;
    fields.unknownHour.value = input.birthHour === -1;
    fields.calendar.value = input.calendarType === "LUNAR_LEAP" ? "LUNAR" : input.calendarType;
    fields.leap.value = input.calendarType === "LUNAR_LEAP";
    fields.gender.value = input.gender;
    return true;
  }
  async function clear(registeredProfileId?: number): Promise<void> {
    pending.value = false;
    if (route.query.iljuDraft === token) {
      const query = { ...route.query };
      delete query.iljuDraft;
      if (
        registeredProfileId &&
        Number.isSafeInteger(registeredProfileId) &&
        registeredProfileId > 0
      ) {
        query.redirect = `/saju/${registeredProfileId}`;
      }
      await router.replace({ path: route.path, query });
    }
    if (token) await authenticatedFetch(`/api/ilju/signup-drafts/${token}`, { method: "DELETE" });
  }
  return { restore, clear, pending };
}
