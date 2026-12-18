// ============================================================
// 알림 공통 행위 모음(벨 드롭다운 + 과거 페이지 공유).
// 목록 상태(개수/한도/로딩)는 호출 측이 각자 보유하고, 여기서는 종류 무관 공통 행위만 제공한다:
// - navigateToSource: referenceType별 출처 화면 이동(렌더는 공통, 이동만 분기)
// - readAndNavigate: 클릭 시 읽음 처리 + 이동(삭제하지 않음)
// - removeNotification: X 삭제(하드) + 미확인 배지 갱신
// - formatRelativeTime: 생성 시각 상대 표기
// ============================================================

import { useRouter } from "vue-router";
import { useNotificationState } from "@/composables/notifications/useNotificationState";
import { useCompatibilityViewHistory } from "@/composables/compatibility/useCompatibilityViewHistory";
import { useCompatibility } from "@/composables/compatibility/useCompatibility";
import type { NotificationItem } from "@/types/notification";
import { appendServicePath } from "@dotori/service-route-catalog";
import { navigateDocumentWithScreenTransition } from "@dotori/screen-transition";

export function useNotificationCenter() {
  const router = useRouter();
  const { $trackEvent } = useNuxtApp();
  // 읽음 처리/배지 갱신은 전역 알림 상태를 공유한다(배지와 목록이 어긋나지 않게).
  const { markRead, deleteNotification, captureSession, ownsSession } = useNotificationState();
  const runtimeConfig = useRuntimeConfig();
  const { fetchInterpretationReference } = useCompatibilityViewHistory();
  const { fetchCalculationReference } = useCompatibility();
  const serviceRoutes = useServiceRouteCatalog();
  const { profilePath } = useSajuServiceRoutes();

  function openServiceUrl(url: string): void {
    if (import.meta.client) navigateDocumentWithScreenTransition(url);
  }

  function navigateToTarget(target: string): void {
    if (String(runtimeConfig.public.productMode || "saju").toLowerCase() !== "saju") {
      openServiceUrl(
        target.startsWith("/")
          ? appendServicePath(serviceRoutes.saju.webUrl, target.slice(1))
          : target
      );
    } else if (target.startsWith("/")) {
      void router.push(target);
    } else {
      openServiceUrl(target);
    }
  }

  // referenceType별 출처 이동. 렌더는 타입 무관 공통이고, 이동만 종류별로 나눈다.
  async function navigateToSource(item: NotificationItem): Promise<void> {
    const owner = captureSession();
    if (!ownsSession(owner)) return;
    if (
      item.targetUrl?.startsWith("/") &&
      !item.targetUrl.startsWith("//") &&
      !/[\\\r\n]/.test(item.targetUrl)
    ) {
      navigateToTarget(item.targetUrl);
      return;
    }
    // 이전 알림: 저장된 직접 링크가 없으면 원본 참조로 이동.
    if (item.referenceType === "SAJU_PROFILE" && item.referenceId != null) {
      navigateToTarget(profilePath(item.referenceId));
      return;
    }
    if (item.referenceType === "SAJU_CALCULATION" && item.referenceId != null) {
      navigateToTarget(profilePath(item.referenceId));
      return;
    }
    if (item.referenceType === "COMPATIBILITY_CALCULATION" && item.referenceId != null) {
      const response = await fetchCalculationReference(item.referenceId);
      if (!ownsSession(owner)) return;
      if (response.data) {
        navigateToTarget(
          `/compatibility/result?a=${response.data.personAProfileId}` +
            `&b=${response.data.personBProfileId}` +
            `&rel=${encodeURIComponent(response.data.relationshipType)}`
        );
      } else {
        navigateToTarget("/compatibility");
      }
      return;
    }
    if (item.referenceType === "BIRTH_MATCH_ORDER" && item.referenceId != null) {
      navigateToTarget(`/birth-match/${item.referenceId}`);
      return;
    }
    // 궁합 통변: 통변 id -> a/b/관계 복원 후 결과 화면으로 직접 이동(복원 실패 시 명식 목록 폴백).
    if (item.referenceType === "COMPATIBILITY_INTERPRETATION" && item.referenceId != null) {
      const reference = await fetchInterpretationReference(item.referenceId);
      if (!ownsSession(owner)) return;
      if (reference) {
        // readingResult 를 함께 넘겨 그 풀이가 바로 펼쳐지게 한다(2026-08-25, 사주 알림과 같은 규칙).
        navigateToTarget(
          `/compatibility/result?a=${reference.personAProfileId}` +
            `&b=${reference.personBProfileId}&rel=${reference.relationshipType}` +
            `&snapshot=${reference.compatibilitySnapshotId}&readingResult=${item.referenceId}`
        );
      } else {
        navigateToTarget("/profiles");
      }
      return;
    }
    // VOC 문의 답변(INQUIRY_ANSWERED, referenceType="VOC_INQUIRY"): 문의 내역에서 해당 문의를 열도록
    // id 를 실어 이동한다. 이 분기가 없어서 "문의 답변이 도착했어요" 알림이 /profiles 로 새던 버그를 고친다.
    if (item.referenceType === "VOC_INQUIRY" && item.referenceId != null) {
      navigateToTarget(`/support/history?id=${item.referenceId}`);
      return;
    }
    // 도토리 데이트. 참조 종류를 둘로 나눈 이유가 있다.
    // 아직 안 열린 제안(도착, 차례 넘어감)을 쪽지 화면으로 보내면 "아직 열리지 않았어"부터
    // 만나게 되는데, 정작 눌러야 할 수락 버튼은 목록에 있다. 그 화면에서 그냥 나가 버린다.
    if (item.referenceType === "LABORATORY_MATCHMAKING_THREAD" && item.referenceId != null) {
      openServiceUrl(appendServicePath(serviceRoutes.date.webUrl, `batch/${item.referenceId}`));
      return;
    }
    if (
      item.referenceType === "LABORATORY_MATCHMAKING_PROPOSAL" ||
      item.referenceType === "DATE_ENROLLMENT_COMPLETE" ||
      item.referenceType === "DATE_IDENTITY_COMPLETE"
    ) {
      openServiceUrl(serviceRoutes.date.webUrl);
      return;
    }
    if (item.referenceType === "DATE_SELF_INTEREST" && item.referenceId != null) {
      openServiceUrl(appendServicePath(serviceRoutes.date.webUrl, `interest/${item.referenceId}`));
      return;
    }
    if (item.referenceType === "DATE_SELF_CHAT" && item.referenceId != null) {
      openServiceUrl(
        appendServicePath(serviceRoutes.date.webUrl, `interest/${item.referenceId}/chat`)
      );
      return;
    }
    if (item.referenceType === "DATE_CONVERSATION" && item.referenceId != null) {
      openServiceUrl(
        appendServicePath(serviceRoutes.date.webUrl, `conversation/${item.referenceId}`)
      );
      return;
    }
    if (
      item.referenceType === "DATE_SELF_COMPATIBILITY" ||
      item.referenceType === "DATE_BATCH_COMPATIBILITY"
    ) {
      openServiceUrl(
        appendServicePath(serviceRoutes.date.webUrl, "interest") +
          `?compatibility=${item.referenceId}&source=${item.referenceType === "DATE_BATCH_COMPATIBILITY" ? "BATCH" : "SELF"}`
      );
      return;
    }
    if (item.referenceType === "COMMUNITY_POST" && item.referenceId != null) {
      openServiceUrl(appendServicePath(serviceRoutes.village.webUrl, `posts/${item.referenceId}`));
      return;
    }
    if (item.referenceType === "COMMUNITY_COMMENT" && item.referenceId != null) {
      openServiceUrl(
        appendServicePath(serviceRoutes.village.webUrl, `comments/${item.referenceId}`)
      );
      return;
    }
    if (
      item.referenceType === "VILLAGE_REWARD" ||
      item.referenceType === "COMMUNITY_REWARD" ||
      item.referenceType === "COMMUNITY_LEAF" ||
      item.referenceType === "SHARE_REWARD_CLAIM"
    ) {
      openServiceUrl(appendServicePath(serviceRoutes.village.webUrl, "rewards"));
      return;
    }
    // INTERPRETATION_REQUEST(구버전, profileId 미포함) 및 그 외 -> 명식 목록 폴백.
    navigateToTarget("/profiles");
  }

  // 클릭: 읽음 처리(배지 갱신 + 항목 로컬 갱신) 후 이동. 삭제하지 않는다(과거 목록에 남도록).
  async function readAndNavigate(item: NotificationItem): Promise<void> {
    const owner = captureSession();
    if (!ownsSession(owner)) return;
    // 알림이 실제로 사람을 다시 데려오는지 보는 유일한 지점이다. 지금 알림은 앱을 열어 둔
    // 사용자가 실제로 알림을 눌러 돌아오는 비율을 재는 지점이다.
    // 알림 본문은 넣지 않는다. 제목에 이름이 들어가는 종류가 있다.
    $trackEvent("notification_click", {
      type: item.type,
      referenceType: item.referenceType ?? "none",
      wasUnread: !item.read,
    });

    if (!item.read) {
      if (await markRead(item.notificationId)) item.read = true;
    }
    if (ownsSession(owner)) await navigateToSource(item);
  }

  // 삭제(X): 서버 하드 삭제 후 미확인 배지 갱신. 성공 여부 반환(목록에서의 제거는 호출 측 담당).
  async function removeNotification(item: NotificationItem): Promise<boolean> {
    return await deleteNotification(item.notificationId);
  }

  // 생성 시각을 상대 표기로 보여준다(방금 전 / N분 전 / N시간 전 / N일 전).
  function formatRelativeTime(isoString: string): string {
    const createdMillis = new Date(isoString).getTime();
    const diffSeconds = Math.floor((Date.now() - createdMillis) / 1000);
    if (diffSeconds < 60) {
      return "방금 전";
    }
    const diffMinutes = Math.floor(diffSeconds / 60);
    if (diffMinutes < 60) {
      return diffMinutes + "분 전";
    }
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) {
      return diffHours + "시간 전";
    }
    const diffDays = Math.floor(diffHours / 24);
    return diffDays + "일 전";
  }

  return { navigateToSource, readAndNavigate, removeNotification, formatRelativeTime };
}
