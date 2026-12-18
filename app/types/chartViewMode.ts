// ============================================================
// 차트 보기 모드 중립 타입
//
// 원국 / 대운 적용 / 세운 적용 중 어떤 모드로 차트를 그릴지 결정.
// SajuNatalPanel 의 chartViewMode prop 과 SajuResultView 의 chartViewMode 상태가
// 동일 값을 사용하므로 별도 파일에 분리해 순환 의존을 피한다.
//
// natal:         원국 4 기둥만
// tenYearCycle:  원국 + 대운 5 번째 기둥
// yearCycle:     원국 + 대운 + 세운 6 번째 기둥
//
// 기존에는 components/results/SajuAnalysis.vue(saju-calculator) 에서 export 하던 타입이었다.
// SajuAnalysis.vue 는 dead 가 되어 삭제되었으므로 여기로 이전.
// ============================================================

export type ChartViewMode = "natal" | "tenYearCycle" | "yearCycle";
