<!-- ============================================================
  BaseAccordion.vue

  공통 접기 / 펴기 래퍼.

  사용처
  - 사주 결과 페이지의 분석 패널 (신강신약 / 용신 / 오행 분포 등) 래핑.
  - 상세를 감춰 두고 사용자가 원할 때만 펼쳐 보게 하는 UX 를 통일 적용.

  설계 결정
  - 헤더는 button 요소로 구성해 키보드 접근성 확보.
  - 펼침 / 접힘 상태는 외부 v-model 지원 + 자체 상태 둘 다 가능하도록.
  - 내용은 slot 으로 받아 재사용성 확보.
  - 상태 전환은 CSS transition 대신 v-show 로 단순 처리 (애니메이션은 별도 이슈로 미룸).
  - 헤더에 "섹션 제목" 을 노출하므로, 래핑되는 패널은 자체 섹션 제목을 제거하는 것을 권장.

  왜 단순 v-show 를 쓰는가
  - v-if 를 쓰면 펼칠 때마다 내부 DOM / 차트 / 막대가 재렌더된다.
  - 분석 패널은 한 번 계산된 정적 데이터를 표시하므로 마운트 유지가 메모리 관점에서 더 효율적.
  - 애니메이션 확장이 필요할 때는 transition 을 별도 레이어로 추가한다.
  ============================================================ -->
<script setup lang="ts">
import { ref, computed, watch, useSlots, inject, provide } from "vue";

// ============================================================
// Props / emits
//
// title: 헤더에 표시할 섹션 제목 문자열. (간단 케이스용)
//        복잡한 헤더가 필요하면 #title slot 을 사용한다 (예: pill, 아이콘, 다중 라벨).
//        slot 이 제공되면 title prop 은 무시된다.
// subtitle: 헤더 우측에 작은 글씨로 표시할 보조 텍스트 (옵션, 요약값 등).
// defaultOpen: 외부에서 상태를 제어하지 않을 때의 초기 펼침 여부. 기본 false (접힘).
// modelValue: v-model 로 외부 제어 시 사용.
// ============================================================
const props = withDefaults(
    defineProps<{
        title?: string;
        subtitle?: string;
        defaultOpen?: boolean;
        modelValue?: boolean;
    }>(),
    {
        title: "",
        subtitle: "",
        defaultOpen: false,
        modelValue: undefined,
    }
);

const emit = defineEmits<{
    (eventName: "update:modelValue", nextOpenState: boolean): void;
}>();

// 헤더 slot 이 제공되었는지 여부.
// 제공되면 title prop 무시하고 slot 을 사용한다.
const slots = useSlots();
const hasTitleSlot = computed<boolean>(() => Boolean(slots.title));

// ============================================================
// 중첩 깊이(provide / inject)
//
// 아코디언이 다른 아코디언 본문 안에 들어가면(중첩) "박스 속 박스"로 좌측으로
// 파고드는 인상을 준다. 이를 없애기 위해 각 아코디언은 자신의 깊이를 주입받아,
// - 최상위(depth 0): 기존처럼 테두리 + 라운드 + 그림자가 있는 박스로 렌더한다.
// - 중첩(depth > 0): 박스를 없애고 형제 사이 구분선(위쪽 테두리)만 남겨 평평하게 렌더한다.
// 자식 아코디언에는 depth + 1 을 다시 내려, 아무리 깊어도 중첩이면 전부 평평해진다.
// provide / inject 라 중간에 다른 컴포넌트가 끼어 있어도 깊이가 이어진다.
// ============================================================
const ACCORDION_NESTING_DEPTH_INJECTION_KEY = "baseAccordionNestingDepth";
const nestingDepth = inject<number>(ACCORDION_NESTING_DEPTH_INJECTION_KEY, 0);
provide(ACCORDION_NESTING_DEPTH_INJECTION_KEY, nestingDepth + 1);
// 중첩 여부(depth > 0). 박스 제거 / 구분선 렌더 분기에 쓴다.
const isNested = computed<boolean>(() => nestingDepth > 0);

// ============================================================
// 내부 상태 관리
//
// modelValue 가 undefined 인 경우 (외부 제어 안 함) 자체 ref 로 관리.
// 제공되는 경우 modelValue 를 그대로 따른다.
// ============================================================
const internalOpenState = ref<boolean>(props.defaultOpen);

// 외부에서 modelValue 가 바뀌면 내부 상태도 동기화
watch(
    () => props.modelValue,
    (nextModelValue) => {
        if (nextModelValue === undefined) return;
        internalOpenState.value = nextModelValue;
    },
    { immediate: true }
);

const isOpen = computed<boolean>(() => {
    if (props.modelValue !== undefined) return props.modelValue;
    return internalOpenState.value;
});

function handleToggle(): void {
    const nextState = !isOpen.value;
    internalOpenState.value = nextState;
    emit("update:modelValue", nextState);
}
</script>

<template>
    <!-- 최상위 아코디언은 박스(테두리/라운드/그림자), 중첩 아코디언은 박스 없이
         형제 사이 위쪽 구분선만 두어 평평하게 렌더한다(첫 항목은 구분선 생략).
         2026-07-11 모바일 앱형 개편: 박스를 더 둥글게(rounded-2xl) + 따뜻한 테두리 톤으로. -->
    <div
        class="bg-white"
        :class="isNested
            ? 'border-t border-gray-100 first:border-t-0'
            : 'rounded-2xl border border-[#f0e6d4] shadow-sm overflow-hidden'"
    >
        <!-- ============================================================
          헤더 (클릭 영역 + 상태 아이콘)
          - button 으로 구성해 키보드 Enter / Space 로도 토글 가능.
          - aria-expanded 로 접근성 힌트 제공.
          ============================================================ -->
        <button
            type="button"
            class="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-gray-50 transition-colors"
            :aria-expanded="isOpen"
            @click="handleToggle"
        >
            <!-- 제목 영역 -->
            <div class="flex items-center gap-3 min-w-0 flex-1">
                <!-- 펼침 / 접힘 화살표 (CSS rotate 로 상태 표현) -->
                <span
                    class="inline-block transition-transform duration-200 text-gray-400 text-xs flex-shrink-0"
                    :class="{ 'rotate-90': isOpen }"
                >
                    ▶
                </span>

                <!--
                  제목 표시:
                  - #title slot 이 제공된 경우: slot 컨텐츠 그대로 (예: pill, 아이콘 묶음).
                  - 없으면: title prop 문자열을 단순 텍스트로 표시.
                -->
                <!-- 제목 색을 깊이로 구분한다(2026-07-17):
                     최상위(대제목) = 도토리 브라운 + 굵게, 중첩(소제목) = 차분한 회색.
                     계층이 색으로도 읽혀 트리 구조가 한눈에 들어온다. -->
                <slot v-if="hasTitleSlot" name="title" />
                <span
                    v-else
                    class="text-sm truncate"
                    :class="isNested
                        ? 'font-semibold text-gray-600'
                        : 'font-bold text-[#8a5a2b]'"
                >
                    {{ title }}
                </span>
            </div>

            <!-- 우측 보조 텍스트 (옵션) -->
            <span v-if="subtitle" class="text-xs text-gray-500 ml-3 truncate">
                {{ subtitle }}
            </span>
        </button>

        <!-- ============================================================
          본문 영역
          - v-show 로 DOM 유지.
          - 내부 패딩을 여기서 주지 않고 slot 에 맡긴다 (패널마다 padding 요구가 다름).
          ============================================================ -->
        <div v-show="isOpen" class="border-t border-gray-100">
            <slot />
        </div>
    </div>
</template>
