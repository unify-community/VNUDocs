/** Gộp focus và visibilitychange khi quay lại cùng một tab. */
export function refreshOnReturn(refresh: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const schedule = () => {
    clearTimeout(timer);
    if (document.visibilityState !== "visible") return;
    timer = setTimeout(refresh, 150);
  };
  const onShow = (event: PageTransitionEvent) => {
    if (event.persisted) schedule();
  };
  window.addEventListener("focus", schedule);
  window.addEventListener("online", schedule);
  window.addEventListener("pageshow", onShow);
  document.addEventListener("visibilitychange", schedule);
  return () => {
    clearTimeout(timer);
    window.removeEventListener("focus", schedule);
    window.removeEventListener("online", schedule);
    window.removeEventListener("pageshow", onShow);
    document.removeEventListener("visibilitychange", schedule);
  };
}
