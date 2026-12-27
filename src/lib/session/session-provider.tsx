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
import { useAccountSetup, type SetupStep } from "./account-setup";
import { DevRoleSwitcher } from "./dev-role-switcher";
import { mockRoleStore } from "./mock-role-store";

export type SessionStatus = "guest" | "active" | "locked";

export interface Session {
  status: SessionStatus;
  /** false ở lần render đầu, khi chưa biết người xem là ai. */
  isReady: boolean;
  /** null khi là khách. */
  user: User | null;
  isAdmin: boolean;
  /** null khi không còn việc gì phải làm ở /onboarding. */
  setupStep: SetupStep | null;
  hasWithdrawnConsent: boolean;
  /** Tài khoản đã bị xóa rồi tạo lại, nên không còn dữ liệu cũ. */
  isRecreated: boolean;
  /** null khi chưa có đăng nhập. */
  signIn: (() => void) | null;
  signOut: () => void;
}

const guestSession: Session = {
  status: "guest",
  isReady: true,
  user: null,
  isAdmin: false,
  setupStep: null,
  hasWithdrawnConsent: false,
  isRecreated: false,
  signIn: null,
  signOut: () => undefined,
};
const pendingSession: Session = { ...guestSession, isReady: false };
const SessionContext = createContext<Session | null>(null);

const signIn = () => mockRoleStore.set("student");
const signOut = () => mockRoleStore.set("guest");

function MockSessionProvider({ children }: { children: ReactNode }) {
  const role = mockRoleStore.useValue();
  const { user, setupStep, hasWithdrawnConsent, isRecreated } = useAccountSetup(
    getMockSessionUser(role),
    role === "student",
  );
  const session = useMemo<Session>(() => {
    if (user === null) return { ...guestSession, signIn };
    const isLocked = isUserLocked(user, MOCK_NOW);
    return {
      status: isLocked ? "locked" : "active",
      isReady: true,
      user,
      isAdmin: user.role === "admin" && !isLocked,
      setupStep,
      hasWithdrawnConsent,
      isRecreated,
      signIn: null,
      signOut,
    };
  }, [user, setupStep, hasWithdrawnConsent, isRecreated]);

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
  return isHydrated ? session : pendingSession;
}
