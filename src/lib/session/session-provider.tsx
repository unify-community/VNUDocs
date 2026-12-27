"use client";

import {
  createContext,
  use,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { getMockSessionUser } from "@/lib/data/mock/session-users";
import { MOCK_NOW } from "@/lib/data/mock/now";
import { isUserLocked } from "@/lib/scoring";
import type { User } from "@/lib/types";
import { DevRoleSwitcher } from "./dev-role-switcher";
import {
  getMockRole,
  getServerMockRole,
  setMockRole,
  subscribeMockRole,
} from "./mock-role-store";

export type SessionStatus = "guest" | "active" | "locked";

export interface Session {
  status: SessionStatus;
  /** null khi là khách. */
  user: User | null;
  isAdmin: boolean;
  signOut: () => void;
}

const guestSession: Session = {
  status: "guest",
  user: null,
  isAdmin: false,
  signOut: () => undefined,
};
const SessionContext = createContext<Session | null>(null);

function MockSessionProvider({ children }: { children: ReactNode }) {
  const role = useSyncExternalStore(
    subscribeMockRole,
    getMockRole,
    getServerMockRole,
  );
  const session = useMemo<Session>(() => {
    const user = getMockSessionUser(role);
    if (user === null) return guestSession;
    const isLocked = isUserLocked(user, MOCK_NOW);
    return {
      status: isLocked ? "locked" : "active",
      user,
      isAdmin: user.role === "admin" && !isLocked,
      signOut: () => setMockRole("guest"),
    };
  }, [role]);

  return (
    <SessionContext value={session}>
      {children}
      <DevRoleSwitcher role={role} />
    </SessionContext>
  );
}

/** Phiên mẫu chỉ có khi phát triển. Bản production luôn là khách tới khi có auth. */
export function SessionProvider({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === "development") {
    return <MockSessionProvider>{children}</MockSessionProvider>;
  }
  return <SessionContext value={guestSession}>{children}</SessionContext>;
}

const subscribeNothing = () => () => undefined;

/**
 * HTML từ server luôn là của khách. Phần nằm trong Suspense hydrate muộn hơn
 * phần còn lại, có khi sau lúc phiên đã đổi, nên lần render đầu cũng phải là
 * khách thì mới khớp với HTML.
 */
export function useSession(): Session {
  const session = use(SessionContext);
  const isHydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  if (session === null) {
    throw new Error("useSession phải được dùng bên trong SessionProvider");
  }
  return isHydrated ? session : guestSession;
}
