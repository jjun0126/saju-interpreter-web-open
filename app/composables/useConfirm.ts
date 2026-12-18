// ============================================================
// 공통 확인(Confirm) 다이얼로그 모듈
// useConfirm().confirm("...")가 Promise<boolean>을 반환한다(확인=true, 취소=false).
// useConfirm().notify("...")는 버튼이 하나인 알림 창을 띄운다(브라우저 alert 대체).
// 상태는 모듈 싱글톤이라, 레이아웃에 ConfirmDialog를 1번만 마운트해 전역 공유한다.
//
// notify 를 둔 이유(2026-08-05):
// 이 모듈이 있는데도 실패 경로에서만 브라우저 alert 을 쓰던 화면이 있었다.
// 확인 창은 서비스 디자인인데 실패 창만 OS 기본 모양으로 뜨면, 정작 뭔가 잘못된 순간에
// 화면이 남의 것처럼 보인다. alert 은 렌더링을 막아 세우기까지 한다.
// ============================================================

import { reactive } from "vue";

export interface ConfirmOptions {
  heading?: string;
  confirmText?: string;
  cancelText?: string;
}

interface ConfirmState {
  visible: boolean;
  heading: string;
  message: string;
  confirmText: string;
  cancelText: string;
  /** 취소 버튼과 배경 클릭 취소를 없앤 알림 전용 모드. */
  notifyOnly: boolean;
}

// 모듈 싱글톤 상태
const state = reactive<ConfirmState>({
  visible: false,
  heading: "",
  message: "",
  confirmText: "확인",
  cancelText: "취소",
  notifyOnly: false,
});

// 사용자의 응답을 기다리는 promise resolver. 클라이언트 상호작용 시에만 설정된다.
let resolver: ((result: boolean) => void) | null = null;

export function useConfirm() {
  // 확인 다이얼로그를 띄우고 사용자의 선택(확인/취소)을 boolean으로 반환한다.
  function confirm(message: string, options: ConfirmOptions = {}): Promise<boolean> {
    // 이전에 대기 중인 promise가 있으면 취소로 정리한다(중복 호출 방어).
    if (resolver) {
      resolver(false);
      resolver = null;
    }

    state.heading = options.heading ?? "";
    state.message = message;
    state.confirmText = options.confirmText ?? "확인";
    state.cancelText = options.cancelText ?? "취소";
    state.notifyOnly = false;
    state.visible = true;

    return new Promise<boolean>((resolve) => {
      resolver = resolve;
    });
  }

  /**
   * 목적:
   * 버튼이 하나뿐인 알림 창을 띄운다. 브라우저 alert 을 대신한다.
   *
   * 입력:
   * - message: 보여줄 문장
   * - options.confirmText: 버튼 문구. 기본값 "확인"
   *
   * 반환:
   * - 사용자가 닫으면 resolve 되는 Promise. 값은 항상 true 다
   *
   * Notes:
   * - 선택지가 없으므로 반환값으로 분기하지 않는다. 기다릴 필요가 없으면 await 하지 않아도 된다.
   * - 알림 모드에서는 배경을 눌러도 닫히지 않는다. 실패 사유를 못 읽고 지나치면
   *   알림을 띄운 의미가 없다.
   */
  function notify(message: string, options: ConfirmOptions = {}): Promise<boolean> {
    if (resolver) {
      resolver(false);
      resolver = null;
    }

    state.heading = options.heading ?? "";
    state.message = message;
    state.confirmText = options.confirmText ?? "확인";
    state.cancelText = "";
    state.notifyOnly = true;
    state.visible = true;

    return new Promise<boolean>((resolve) => {
      resolver = resolve;
    });
  }

  // ConfirmDialog가 버튼 클릭 시 호출한다.
  function respond(result: boolean): void {
    state.visible = false;
    if (resolver) {
      resolver(result);
      resolver = null;
    }
  }

  return { state, confirm, notify, respond };
}
