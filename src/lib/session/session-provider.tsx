"use client";

import type { ReactNode } from "react";
import { AccountSession } from "./account-session";

export { useSession, type Session } from "./session-context";

let Provider = AccountSession;
// Import trong nhánh điều kiện thì được bỏ hẳn khỏi bản production.
if (
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_MOCK_SESSION === "true"
) {
  Provider = (await import("./mock-session")).MockSession;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  return <Provider>{children}</Provider>;
}
