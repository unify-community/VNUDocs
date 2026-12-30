import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const isPlainClick = (event: MouseEvent) =>
  event.button === 0 &&
  !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

const navigationRequest = "vnudocs:request-navigation";

/** Tìm nhanh điều hướng bằng code nên không đi qua sự kiện bấm liên kết. */
export function useGuardedPush() {
  const router = useRouter();
  return (href: string) => {
    const request = new CustomEvent(navigationRequest, {
      cancelable: true,
      detail: new URL(href, window.location.href),
    });
    if (document.dispatchEvent(request)) router.push(href);
  };
}

/**
 * Hỏi lại khi rời trang lúc đang nhập dở: đóng hay tải lại tab, bấm liên kết
 * trong web, và nút quay lại.
 */
export function useLeaveGuard(isDirty: boolean) {
  const router = useRouter();
  const [leave, setLeave] = useState<(() => void) | null>(null);

  useEffect(() => {
    if (!isDirty) return;

    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();

    const guardNavigation = (event: Event, url: URL) => {
      const isSamePage =
        url.pathname === window.location.pathname &&
        url.search === window.location.search;
      // Liên kết ra ngoài web đã có hộp hỏi của trình duyệt.
      if (url.origin !== window.location.origin || isSamePage) return;
      event.preventDefault();
      event.stopPropagation();
      setLeave(() => () => router.push(url.pathname + url.search + url.hash));
    };

    const onNavigation = (event: Event) => {
      if (event instanceof CustomEvent && event.detail instanceof URL)
        guardNavigation(event, event.detail);
    };

    const onClick = (event: MouseEvent) => {
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>("a[href]")
          : null;
      if (link === null || link.target === "_blank" || !isPlainClick(event)) {
        return;
      }
      guardNavigation(event, new URL(link.href));
    };

    // Thêm một mục trùng vào lịch sử, để nút quay lại chỉ lùi tới bản trùng đó.
    const holdPage = () =>
      window.history.pushState(null, "", window.location.href);
    let isLeaving = false;
    const onPopState = () => {
      if (isLeaving) return;
      holdPage();
      setLeave(() => () => {
        isLeaving = true;
        window.history.go(-2);
      });
    };

    holdPage();
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("popstate", onPopState);
    document.addEventListener(navigationRequest, onNavigation);
    // Chạy trước liên kết của Next.
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("popstate", onPopState);
      document.removeEventListener(navigationRequest, onNavigation);
      document.removeEventListener("click", onClick, true);
    };
  }, [isDirty, router]);

  return {
    isAsking: leave !== null,
    stay: () => setLeave(null),
    leave: () => {
      setLeave(null);
      leave?.();
    },
  };
}
