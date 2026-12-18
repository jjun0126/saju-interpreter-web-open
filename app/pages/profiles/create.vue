<template>
  <ProfileWorkspace active="/profiles/create">
    <div class="card-base card-px-4 card-py-6 space-y-6">
      <div class="space-y-1">
        <h1 v-if="isEditMode" class="text-xl font-bold text-gray-900">{{ pageTitle }}</h1>
        <p class="text-gray-500 text-sm">
          {{ pageDescription }}
        </p>
      </div>

      <div class="space-y-6">
        <!-- 이름 입력 -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">
            이름
          </label>
          <input
            v-model="name"
            placeholder="이름 입력 (본인, 여자친구, 어머니 등)"
            class="input-base"
            maxlength="50"
            :disabled="isSelfEditLocked || isInterpretationProtectedEdit"
          />
        </div>

        <!-- 생년월일 입력 -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">
            생년월일
          </label>
          <input
            v-model="birthDateInput"
            placeholder="예: 2000-01-01"
            class="input-base"
            inputmode="numeric"
            :disabled="areBirthFieldsLocked"
            @input="birthDateInput = formatBirthDateInput(birthDateInput, ($event as InputEvent).inputType)"
          />
          <p v-if="summerTimeNoticeVisible" class="text-xs text-danger-600 mt-1">
            {{ SUMMER_TIME_NOTICE_TEXT }}
          </p>
          <!-- 본인 명식 수정 시: 생년월일/성별/역법은 잠기고 출생 시각만 바꿀 수 있다. -->
          <p v-if="isSelfEditLocked && !isInterpretationProtectedEdit" class="text-xs text-gray-500 mt-1">
            내 사주는 생년월일·성별·역법을 바꿀 수 없어요. 출생 시각만 고칠 수 있어요.
          </p>
          <p v-else-if="isInterpretationProtectedEdit" class="text-xs text-gray-500 mt-1">
            구매한 풀이는 그대로 유지되며, 이 화면에서는 관계만 바꿀 수 있어요.
          </p>
        </div>

        <!-- 출생 시각 입력 -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">
            출생 시각
          </label>
          <input
            v-model="hourInput"
            placeholder="00:00~23:59 (예: 14:17)"
            class="input-base"
            inputmode="numeric"
            :disabled="unknownHour || isInterpretationProtectedEdit"
            @input="hourInput = formatBirthTimeInput(hourInput, ($event as InputEvent).inputType)"
          />
          <div class="flex items-center mt-2">
            <input
              id="unknown-hour"
              type="checkbox"
              v-model="unknownHour"
              class="accent-primary-600 mr-2"
              :disabled="isInterpretationProtectedEdit"
            />
            <label for="unknown-hour" class="text-sm text-gray-700">
              모름 (시주 생략)
            </label>
          </div>
        </div>

        <!-- 역법 선택 -->
        <div class="flex gap-6 items-center">
          <span class="text-sm text-gray-700 font-medium w-24">역법 선택</span>
          <label class="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="radio"
              value="SOLAR"
              v-model="calendarType"
              class="accent-primary-600"
              :disabled="areBirthFieldsLocked"
            />
            양력
          </label>
          <label class="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="radio"
              value="LUNAR"
              v-model="calendarType"
              class="accent-primary-600"
              :disabled="areBirthFieldsLocked"
            />
            음력
          </label>
        </div>

        <!-- 윤달 선택 (음력일 때만 표시) -->
        <div v-if="calendarType === 'LUNAR'" class="space-y-1">
          <div class="flex items-center gap-2">
            <input
              type="checkbox"
              v-model="isLeapMonth"
              class="accent-primary-600"
              :disabled="areBirthFieldsLocked"
            />
            <label class="text-sm text-gray-700">윤달입니까?</label>
          </div>
          <p v-if="leapValidationMessage" role="alert" class="text-xs text-danger-600 mt-1">{{ leapValidationMessage }}</p>
          <p class="text-xs text-gray-500 leading-relaxed">
            모르겠다면 양력 날짜를 양력으로 입력하는 것이 가장 안전합니다.
          </p>
        </div>

        <!-- 성별 선택 -->
        <div class="flex gap-6 items-center">
          <span class="text-sm text-gray-700 font-medium w-24">성별</span>
          <label class="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="radio"
              value="FEMALE"
              v-model="gender"
              class="accent-primary-600"
              :disabled="areBirthFieldsLocked"
            />
            여자
          </label>
          <label class="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="radio"
              value="MALE"
              v-model="gender"
              class="accent-primary-600"
              :disabled="areBirthFieldsLocked"
            />
            남자
          </label>
        </div>

        <!-- 관계 선택 -->
        <div v-if="!editingSelf">
          <label class="block text-sm font-medium text-gray-700 mb-2">
            관계 <span class="text-danger-600 font-normal">(필수)</span>
          </label>
          <!-- 칩(pill) 형태의 관계 선택 — 궁합·상담의 관계 선택과 동일 스타일.
               선택하면 채워지고, "기타"를 고르면 아래 직접입력이 열린다. -->
          <div class="flex flex-wrap gap-2">
            <button
              v-for="option in relationshipOptions"
              :key="option.key"
              type="button"
              class="rounded-full border px-3.5 py-1.5 text-sm transition"
              :class="relationshipSelection === option.key
                ? 'relationship-chip relationship-chip-selected'
                : 'relationship-chip'"
              @click="relationshipSelection = option.key"
            >{{ option.label }}</button>

            <!-- 기타(직접입력): 항상 마지막에 고정 제공. 선택하면 아래 텍스트 입력이 열린다. -->
            <button
              type="button"
              class="rounded-full border px-3.5 py-1.5 text-sm transition"
              :class="relationshipSelection === CUSTOM_RELATIONSHIP_VALUE
                ? 'relationship-chip relationship-chip-selected'
                : 'relationship-chip'"
              @click="relationshipSelection = CUSTOM_RELATIONSHIP_VALUE"
            >기타</button>
          </div>

          <!-- 기타 직접입력 텍스트: '기타'를 골랐고 본인 사주가 아닐 때만 노출한다. -->
          <input
            v-if="relationshipSelection === CUSTOM_RELATIONSHIP_VALUE"
            v-model="customRelationshipInput"
            placeholder="관계 직접 입력 (예: 10년지기 룸메이트)"
            class="input-base mt-2"
            maxlength="50"
          />
        </div>

        <!-- 일반 등록에서는 본인 여부를 만들지 않는다. 본인 명식은 회원가입 온보딩에서만 등록한다.
             여기서는 친구·가족 명식도 기본으로 열 수 있도록 대표 지정만 선택한다. -->
        <div class="flex items-center gap-2">
          <input
            type="checkbox"
            v-model="markChecked"
            class="accent-primary-600"
            :disabled="isEditMode"
          />
          <label class="text-sm text-gray-700">
            대표 명식으로 설정
          </label>
        </div>


        <!-- 에러 메시지 -->
        <div
          v-if="errors.length > 0"
          class="bg-danger-50 text-danger-700 text-sm p-4 rounded-md border border-danger-200 space-y-1"
        >
          <p v-for="(errorMessage, errorIndex) in errors" :key="errorIndex">
            {{ errorMessage }}
          </p>
        </div>

        <!-- API 에러 메시지 -->
        <div
          v-if="apiErrorMessage"
          class="bg-danger-50 text-danger-700 text-sm p-4 rounded-md border border-danger-200"
        >
          {{ apiErrorMessage }}
        </div>

        <!-- 등록 버튼 -->
        <div class="flex gap-3">
          <NuxtLink :to="returnToPath" class="btn-secondary block text-center">
            취소
          </NuxtLink>
          <button @click="onSubmit" :disabled="isSubmitting" class="btn-primary">
            {{ submitButtonLabel }}
          </button>
        </div>
      </div>
    </div>
  </ProfileWorkspace>
</template>

<script setup lang="ts">
import ProfileWorkspace from "~/components/profile/ProfileWorkspace.vue";
// ============================================================
// 명식 등록 페이지
// saju-calculator의 SajuInputForm.vue와 동일한 입력 구성.
// 차이점: 프론트에서 직접 계산하지 않고 백엔드 API로 등록만 한다.
// ============================================================

import { useIljuSignupDraft } from "@/composables/profile/useIljuSignupDraft";
import { useLeapMonthValidation } from "@/composables/profile/useLeapMonthValidation";
import { ref, computed, onMounted, watch } from "vue";
import { useRouter } from "vue-router";
import { useProfile } from "@/composables/profile/useProfile";
import {
  BIRTH_TIME_ERROR_TEXT,
  SUMMER_TIME_NOTICE_TEXT,
  isKoreanSummerTimeBirthDate,
  formatBirthDateInput, formatBirthTimeInput, normalizeProfileInputDigits,
  formatBirthDateToIso, extractBirthHour, extractBirthMinute,
} from "@/utils/profile/profileFormHelpers";
import type { Gender, CalendarType, RelationshipOption } from "@/types/profile";

definePageMeta({ middleware: "auth" });

const router = useRouter();
const { createProfile, updateProfile, fetchMyProfiles, fetchRelationshipOptions } = useProfile();

// 수정 모드(2026-07-05): 내 명식 카드의 "수정"으로 진입하면 ?edit={profileId} 가 붙는다.
// 기존 값을 폼에 채우고, 제출 시 생성 대신 수정 API 를 부른다. 구매한 1인 통변이 있는
// 명식은 계산 입력과 이름을 잠그고 관계만 수정한다(서버도 같은 규칙으로 최종 방어).
const editProfileId = (() => {
  const raw = Number(useRoute().query.edit);
  return Number.isInteger(raw) && raw > 0 ? raw : null;
})();
const isEditMode = editProfileId !== null;

// 등록/수정이 끝난 뒤 돌아갈 곳(?returnTo=). 대표 명식 교체 화면의 "새 명식 추가"로 들어온 손님은
// 명식 리스트가 아니라 그 교체 화면으로 돌아가야 한다(2026-08-25 운영자 지정).
// 열린 리다이렉트를 막기 위해 앱 안 상대 경로("/"로 시작, "//"는 제외)만 받고 나머지는 명식 리스트로 둔다.
const returnToPath = (() => {
  const raw = useRoute().query.returnTo;
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
    return "/profiles";
  }
  return value;
})();

const name = ref("");
const birthDateInput = ref("");
const birthDateDigits = computed(() => normalizeProfileInputDigits(birthDateInput.value));
const summerTimeNoticeVisible = computed(() => isKoreanSummerTimeBirthDate(birthDateDigits.value));
const hourInput = ref("");
const hourDigits = computed(() => normalizeProfileInputDigits(hourInput.value));
const unknownHour = ref(false);
const calendarType = ref<CalendarType>("SOLAR");
const isLeapMonth = ref(false);
const { message: leapValidationMessage, check: checkLeapMonth } = useLeapMonthValidation(
  () => birthDateInput.value, () => !isEditMode && calendarType.value === "LUNAR" && isLeapMonth.value);
const gender = ref<Gender>("FEMALE");
const iljuDraft = useIljuSignupDraft({ name, birthDate: birthDateInput, hour: hourInput, unknownHour,
  calendar: calendarType, leap: isLeapMonth, gender });
// 대표 지정 체크박스 상태. 본인 등록은 회원가입 온보딩에서만 수행한다.
const markChecked = ref(false);
// 수정 모드에서 편집 중인 명식이 본인 명식인지(프리필 시 설정).
const editingSelf = ref(false);
// 구매 통변이 있는 명식인지. 관계 수정은 허용하지만 기존 풀이 정합성 때문에
// 이름·생년월일·시간·성별·역법은 잠근다.
const editingHasInterpretation = ref(false);

// 본인 명식(is_self) 수정 시에는 생년월일/성별/역법을 잠근다(백엔드 PROFILE_005 와 동일 정책).
// 출생 시각(시/분)만 수정할 수 있다. 최초 등록에서는 자유 입력이라 잠그지 않는다.
// 본인 정보 정정이 필요하면 관리자 경로를 쓴다.
const isSelfEditLocked = computed(() => isEditMode && editingSelf.value);
const isInterpretationProtectedEdit = computed(() =>
  isEditMode && editingHasInterpretation.value && !editingSelf.value
);
const areBirthFieldsLocked = computed(() =>
  isSelfEditLocked.value || isInterpretationProtectedEdit.value
);
const pageTitle = computed(() => {
  if (isInterpretationProtectedEdit.value) return "관계 수정";
  return isEditMode ? "명식 수정" : "명식 등록";
});
const pageDescription = computed(() =>
  isSelfEditLocked.value
    ? "출생 시각을 수정하세요."
    : isInterpretationProtectedEdit.value
    ? "구매한 풀이는 유지하고 이 명식과의 관계 표시만 바꿉니다."
    : "생년월일을 입력하고 명식을 등록하세요."
);
const submitButtonLabel = computed(() => {
  if (isSubmitting.value) {
    return isInterpretationProtectedEdit.value ? "관계 수정 중..." : (isEditMode ? "수정 중..." : "등록 중...");
  }
  return isInterpretationProtectedEdit.value ? "관계 수정" : (isEditMode ? "명식 수정" : "명식 등록");
});

// 기타(직접입력) 칩의 내부 선택값. 프리셋 key 와 겹치지 않는 고정 sentinel.
const CUSTOM_RELATIONSHIP_VALUE = "__custom__";
// 관계 선택 상태(V162 key 체계).
// - relationshipOptions: 서버(코드 카탈로그)에서 받은 [{key, label}] 목록. 화면이 여기에 "기타(직접입력)"를 덧붙인다.
// - relationshipSelection: 현재 고른 값. 프리셋 key | CUSTOM_RELATIONSHIP_VALUE(기타) | ""(미선택).
// - customRelationshipInput: 기타를 골랐을 때 손님이 직접 적는 관계 라벨.
const relationshipOptions = ref<RelationshipOption[]>([]);
const relationshipSelection = ref<string>("");
const customRelationshipInput = ref<string>("");

const errors = ref<string[]>([]);
const apiErrorMessage = ref<string | null>(null);
const isSubmitting = ref(false);

watch(unknownHour, (checked) => {
  if (!checked) return;
  hourInput.value = "";
  errors.value = errors.value.filter((message) => message !== BIRTH_TIME_ERROR_TEXT);
});

// 수정 모드 프리필: 목록에서 대상 명식을 찾아 폼에 싣는다(전용 상세 API 없음 — 목록 조회 재사용).
onMounted(async () => {
  // 관계 선택지는 백엔드 코드 카탈로그 기반이라 서버에서 받아 그린다(등록/수정 공통).
  const [optionsResponse, response] = await Promise.all([fetchRelationshipOptions(), fetchMyProfiles()]);
  if (optionsResponse.success && optionsResponse.data) {
    relationshipOptions.value = optionsResponse.data;
  }

  // 본인 명식 존재 여부 + (수정 모드면) 편집 대상 프리필을 위해 내 명식 목록을 받는다.
  const myProfiles = response.success && response.data ? response.data : [];
  if (!isEditMode) {
    await iljuDraft.restore();
    return;
  }
  const target = myProfiles.find((profile) => profile.sajuProfileId === editProfileId);
  if (!target) {
    apiErrorMessage.value = "수정할 명식을 찾지 못했습니다. 목록에서 다시 시도해주세요.";
    return;
  }
  name.value = target.name;
  birthDateInput.value = formatBirthDateInput(target.birthDate);
  unknownHour.value = target.birthHour === -1;
  // 시(HH)와 분(mm)을 모두 복원한다. 분을 "00"으로 덮으면 수정 저장 때마다 분이 지워진다
  // (2026-08-05 실사에서 발견된 분 유실 버그의 수정).
  hourInput.value = target.birthHour === -1
    ? ""
    : formatBirthTimeInput(`${String(target.birthHour).padStart(2, "0")}${String(target.birthMinute ?? 0).padStart(2, "0")}`);
  // LUNAR_LEAP 은 폼에서 "음력 + 윤달 체크"로 표현된다(resolveCalendarType 의 역변환).
  isLeapMonth.value = target.calendarType === "LUNAR_LEAP";
  calendarType.value = target.calendarType === "LUNAR_LEAP" ? "LUNAR" : target.calendarType;
  gender.value = target.gender;
  editingSelf.value = target.isSelf;
  editingHasInterpretation.value = target.hasInterpretation;
  // 수정 모드 체크박스는 대상의 본인/대표 상태를 표시만 한다(수정으로 값은 바뀌지 않음, 비활성).
  markChecked.value = target.isSelf || target.isRepresentative;

  // 관계 프리필: 기타(직접입력)면 기타 칩 + 텍스트를 복원하고, 프리셋이면 해당 key 칩을 선택한다.
  if (target.customRelationshipLabel) {
    relationshipSelection.value = CUSTOM_RELATIONSHIP_VALUE;
    customRelationshipInput.value = target.customRelationshipLabel;
  } else if (target.relationshipKey) {
    // 카탈로그에서 이미 빠진 과거 key 라도 선택 상태로 보이도록 목록에 보강한다
    // (라벨은 서버가 확정해 내려준 relationshipLabel 을 쓴다).
    const isKnownOption = relationshipOptions.value.some(
      (option) => option.key === target.relationshipKey
    );
    if (!isKnownOption) {
      relationshipOptions.value = [
        ...relationshipOptions.value,
        { key: target.relationshipKey, label: target.relationshipLabel ?? target.relationshipKey },
      ];
    }
    relationshipSelection.value = target.relationshipKey;
  }
});

// ============================================================
// 유효성 검증
// saju-calculator SajuInputForm.vue 검증 패턴 기준
// ============================================================
function validate(): boolean {
  errors.value = [];

  if (!name.value.trim()) {
    errors.value.push("이름을 입력해주세요.");
  }

  // 8자리 숫자 기본 검증
  if (!/^\d{8}$/.test(birthDateDigits.value)) {
    errors.value.push("생년월일을 8자리 숫자로 입력해주세요. 예: 19990101");
  } else {
    // 월/일/연도 범위 검증
    const yearValue = parseInt(birthDateDigits.value.substring(0, 4), 10);
    const monthValue = parseInt(birthDateDigits.value.substring(4, 6), 10);
    const dayValue = parseInt(birthDateDigits.value.substring(6, 8), 10);

    if (monthValue < 1 || monthValue > 12) {
      errors.value.push("월은 01~12 범위여야 합니다.");
    }
    if (dayValue < 1 || dayValue > 31) {
      errors.value.push("일은 01~31 범위여야 합니다.");
    }
    if (yearValue < 1900 || yearValue > new Date().getFullYear()) {
      errors.value.push(`연도는 1900~${new Date().getFullYear()} 범위여야 합니다.`);
    }

    // 양력일 때 JavaScript Date로 실제 존재하는 날짜인지 검증
    if (errors.value.length === 0 && calendarType.value === "SOLAR") {
      const testDate = new Date(yearValue, monthValue - 1, dayValue);
      if (
        testDate.getFullYear() !== yearValue ||
        testDate.getMonth() !== monthValue - 1 ||
        testDate.getDate() !== dayValue
      ) {
        errors.value.push("존재하지 않는 날짜입니다. 다시 확인해주세요.");
      }
    }
  }

  // saju-calculator SajuInputForm.vue와 동일한 시간 검증 패턴
  if (!unknownHour.value && !/^([01]\d|2[0-3])[0-5]\d$/.test(hourDigits.value)) {
    errors.value.push(BIRTH_TIME_ERROR_TEXT);
  }

  // 관계: 필수(2026-07-09 필수화). 하나도 고르지 않았으면 등록/수정을 막는다.
  // 등록/수정 공용 폼이라 수정 시에도 적용된다(과거 관계 없는 명식은 저장 전 하나 골라야 함).
  if (!editingSelf.value && relationshipSelection.value === "") {
    errors.value.push("관계를 선택해주세요.");
  }
  // 기타(직접입력)를 골랐으면 라벨을 반드시 입력해야 한다(본인 사주는 관계 선택 자체를 안 하므로 제외).
  if (
    !editingSelf.value &&
    relationshipSelection.value === CUSTOM_RELATIONSHIP_VALUE &&
    customRelationshipInput.value.trim() === ""
  ) {
    errors.value.push("기타 관계를 직접 입력해주세요.");
  }

  return errors.value.length === 0;
}

// ============================================================
// 4자리 시각 문자열에서 시(hour) 추출. 모르면 -1.
// ============================================================
function extractHour(): number {
  return extractBirthHour(hourInput.value, unknownHour.value);
}

// ============================================================
// 4자리 시각 문자열에서 분(minute) 추출. 시간 모름이면 0.
// 분에 따라 시주가 갈리는 경계 시각이 있어 시와 함께 반드시 보낸다(V89 컬럼).
// (2026-08-05 실사에서 발견: 입력은 HHmm 4자리를 받으면서 분을 버리고 있었다.)
// ============================================================
function extractMinute(): number {
  return extractBirthMinute(hourInput.value, unknownHour.value);
}

// ============================================================
// 역법 결정: 윤달 체크 시 LUNAR_LEAP로 변환
// ============================================================
function resolveCalendarType(): CalendarType {
  if (calendarType.value === "LUNAR" && isLeapMonth.value) {
    return "LUNAR_LEAP";
  }
  return calendarType.value;
}

// ============================================================
// 폼 제출
// ============================================================
async function onSubmit(): Promise<void> {
  if (isSubmitting.value) return;
  apiErrorMessage.value = null;

  if (!validate()) return;
  isSubmitting.value = true;
  try {
    if (!(await checkLeapMonth())) return;

    // 관계 값 확정(V162 key 체계).
    // - 본인 사주면 아무 값도 보내지 않는다. 백엔드 resolveRelationship 이 입력과 무관하게
    //   self key 로 고정하므로(위조 방지) 프론트가 값을 만들 이유가 없다.
    // - 그 외에는 기타면 직접입력 라벨만, 프리셋이면 그 key 만, 미선택이면 둘 다 null 이다.
    const isCustomRelationship = relationshipSelection.value === CUSTOM_RELATIONSHIP_VALUE;

    let relationshipKeyValue: string | null;
    let customRelationshipLabelValue: string | null;
    if (isCustomRelationship) {
      relationshipKeyValue = null;
      customRelationshipLabelValue = customRelationshipInput.value.trim();
    } else if (relationshipSelection.value === "") {
      relationshipKeyValue = null;
      customRelationshipLabelValue = null;
    } else {
      relationshipKeyValue = relationshipSelection.value;
      customRelationshipLabelValue = null;
    }

    const requestBody = {
      name: name.value.trim(),
      birthDate: formatBirthDateToIso(birthDateInput.value),
      birthHour: extractHour(),
      birthMinute: extractMinute(),
      gender: gender.value,
      calendarType: resolveCalendarType(),
      relationshipKey: relationshipKeyValue,
      customRelationshipLabel: customRelationshipLabelValue,
      isRepresentative: markChecked.value,
      // 본인 명식은 회원가입 온보딩에서만 생성한다. 일반 등록은 항상 가족·친구 등 타인 명식이다.
      isSelf: false,
    };
    // 수정 모드면 수정 API, 아니면 생성 API(같은 요청 본문 형식).
    const response = isEditMode
      ? await updateProfile(editProfileId as number, requestBody)
      : await createProfile(requestBody);

    if (response.success) {
      void iljuDraft.clear();
      router.push(returnToPath);
    } else {
      apiErrorMessage.value =
        response.error?.message || (isEditMode ? "명식 수정에 실패했습니다." : "명식 등록에 실패했습니다.");
    }
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<style scoped>
/* ============================================================
   관계 선택 칩(도토리 톤, 2026-07-18)

   리스킨 이전에는 보라(violet) 유틸 클래스를 직접 물고 있던 자리다.
   채팅의 관계 선택 칩(chat-cream-chip-button)과 같은 규칙으로 맞춰
   화면을 오가도 선택형 칩의 생김새가 달라지지 않게 한다.
   - 평상시: 크림 면 + 탠 테두리 + 브라운 글자, 호버 시 허니 면.
   - 선택됨: 브랜드 브라운으로 꽉 채우고 글자를 흰색으로 뒤집는다.
   ============================================================ */
.relationship-chip {
  background: var(--dotori-background-cream);
  border-color: var(--dotori-line-tan);
  color: var(--dotori-brand-brown);
}
.relationship-chip:hover {
  background: var(--dotori-surface-honey);
}
.relationship-chip-selected {
  background: var(--dotori-brand-brown);
  border-color: var(--dotori-brand-brown);
  color: var(--dotori-text-on-brand);
}
/* 선택 상태의 호버는 채워진 면을 유지한다(평상시 호버 규칙이 덮어쓰지 않게). */
.relationship-chip-selected:hover {
  background: var(--dotori-brand-brown);
}
</style>
