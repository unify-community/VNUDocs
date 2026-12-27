"use client";

import {
  createContext,
  use,
  useMemo,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { getMockSessionUser } from "@/lib/data/mock/session-users";
import { MOCK_NOW } from "@/lib/data/mock/now";
import { isUserLocked } from "@/lib/scoring";
import type { User } from "@/lib/types";
import { useAccountSetup, type SetupStep } from "./account-setup";
import { applyLock, useLockChanges } from "./account-locks";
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
  const locks = useLockChanges();
  const account = getMockSessionUser(role);
  const { user, setupStep, hasWithdrawnConsent, isRecreated } = useAccountSetup(
    account === null ? null : applyLock(account, locks),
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

async function signOutAccount() {
  try {
    const { authClient } = await import("@/lib/client-api");
    const { error } = await authClient.signOut();
    if (error) throw error;
    window.location.replace("/");
  } catch {
    window.alert("Chưa đăng xuất được. Vui lòng thử lại.");
  }
}

/** Người đã đăng nhập, null khi là khách hoặc chưa làm xong hồ sơ. */
async function loadAccount(signal: AbortSignal): Promise<User | null> {
  const response = await fetch("/api/account", { cache: "no-store", signal });
  if (!response.ok) return null;
  const { ready, ...user }: User & { ready: boolean } = await response.json();
  return ready ? user : null;
}

function AccountSession({ children }: { children: ReactNode }) {
  // Chưa biết người xem là ai thì chưa phải khách, nếu không các trang cần tài
  // khoản sẽ chuyển người đã đăng nhập về /login.
  const [session, setSession] = useState<Session>(pendingSession);
  useEffect(() => {
    const controller = new AbortController();
    loadAccount(controller.signal)
      .catch(() => null)
      .then((user) => {
        if (controller.signal.aborted) return;
        if (user === null) {
          setSession(guestSession);
          return;
        }
        const isLocked = isUserLocked(user, new Date().toISOString());
        setSession({
          ...guestSession,
          user,
          status: isLocked ? "locked" : "active",
          isAdmin: user.role === "admin" && !isLocked,
          signOut: () => void signOutAccount(),
        });
      });
    return () => controller.abort();
  }, []);
  return <SessionContext value={session}>{children}</SessionContext>;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  if (
    process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_MOCK_SESSION === "true"
  ) {
    return <MockSessionProvider>{children}</MockSessionProvider>;
  }
  return <AccountSession>{children}</AccountSession>;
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
