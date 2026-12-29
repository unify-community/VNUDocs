"use client";
import { ApiError } from "./api-error";

interface Widget {
  render(target: HTMLElement, options: Record<string, unknown>): string;
  remove(id: string): void;
}
let loading: Promise<Widget> | undefined;
function loadWidget() {
  if (!loading)
    loading = new Promise<Widget>((resolve, reject) => {
      const script = document.createElement("script");
      const timer = setTimeout(fail, 12000);
      function fail() {
        clearTimeout(timer);
        script.remove();
        loading = undefined;
        reject(new ApiError(503, "HUMAN_UNAVAILABLE"));
      }
      script.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.onload = () => {
        const widget = (window as Window & { turnstile?: Widget }).turnstile;
        if (!widget) return fail();
        clearTimeout(timer);
        resolve(widget);
      };
      script.onerror = fail;
      document.head.append(script);
    });
  return loading;
}
export async function humanToken(action: string, signal?: AbortSignal) {
  const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  if (!sitekey) throw new ApiError(503, "HUMAN_UNAVAILABLE");
  const widget = await loadWidget();
  signal?.throwIfAborted();
  const modal = document.createElement("dialog");
  modal.className = "turnstile-dialog";
  const target = document.createElement("section");
  target.className = "turnstile-widget";
  const cancel = document.createElement("button");
  cancel.className = "turnstile-cancel";
  cancel.type = "button";
  cancel.textContent = "Hủy xác minh";
  modal.setAttribute("aria-label", "Xác minh người dùng");
  modal.append(target, cancel);
  document.body.append(modal);
  let id: string | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const abort = () => modal.close();
  try {
    modal.showModal();
    return await new Promise<string>((resolve, reject) => {
      const fail = () => reject(new ApiError(403, "HUMAN_INVALID"));
      modal.onclose = fail;
      cancel.onclick = abort;
      signal?.addEventListener("abort", abort, { once: true });
      timer = setTimeout(fail, 120000);
      id = widget.render(target, {
        sitekey,
        action,
        callback: resolve,
        "error-callback": fail,
        "expired-callback": fail,
        "timeout-callback": fail,
        retry: "never",
      });
    });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
    modal.onclose = null;
    modal.close();
    if (id) widget.remove(id);
    modal.remove();
  }
}
