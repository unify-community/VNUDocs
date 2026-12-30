"use client";

import { useEffect } from "react";
import { toVietnamDay } from "@/lib/day-series";
import { isMockMode } from "@/lib/session/mock-mode";
import { useSession } from "@/lib/session/session-provider";

const KEY = "vnudocs:visit";

/** Báo máy chủ một lần mỗi ngày, và một lần nữa khi khách vừa đăng nhập. */
export function VisitCounter() {
  const { isReady, hasFailed, status } = useSession();
  const kind = status === "guest" ? "guest" : "member";
  useEffect(() => {
    if (isMockMode || !isReady || hasFailed) return;
    const day = toVietnamDay(Date.now());
    let id: string = crypto.randomUUID();
    try {
      const [savedDay, savedId, savedKind] = (
        window.localStorage.getItem(KEY) ?? ""
      ).split("|");
      if (savedDay === day && savedId) {
        if (savedKind === "member" || savedKind === kind) return;
        id = savedId;
      }
    } catch {
      // Không đọc được thì không biết đã đếm chưa, nên thôi không đếm.
      return;
    }
    void fetch("/api/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
      keepalive: true,
    })
      .then(({ ok }) => {
        if (ok) window.localStorage.setItem(KEY, [day, id, kind].join("|"));
      })
      // Đếm hụt một lượt thì người dùng không cần biết.
      .catch(() => undefined);
  }, [isReady, hasFailed, kind]);
  return null;
}
