import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const isPlainClick = (event: MouseEvent) =>
  event.button === 0 &&
  !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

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

    const onClick = (event: MouseEvent) => {
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>("a[href]")
          : null;
      if (link === null || link.target === "_blank" || !isPlainClick(event)) {
        return;
      }
      const url = new URL(link.href);
      const isSamePage =
        url.pathname === window.location.pathname &&
        url.search === window.location.search;
      // Liên kết ra ngoài web đã có hộp hỏi của trình duyệt.
      if (url.origin !== window.location.origin || isSamePage) return;
      event.preventDefault();
      event.stopPropagation();
      setLeave(() => () => router.push(url.pathname + url.search + url.hash));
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
    // Chạy trước liên kết của Next.
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("popstate", onPopState);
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
