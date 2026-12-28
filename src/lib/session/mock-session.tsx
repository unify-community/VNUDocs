"use client";

import { useMemo, type ReactNode } from "react";
import { getMockSessionUser } from "@/lib/data/mock/session-users";
import { MOCK_NOW } from "@/lib/data/mock/now";
import { isUserLocked } from "@/lib/scoring";
import { acceptTerms, saveProfile, useAccountSetup } from "./account-setup";
import { applyLock, useLockChanges } from "./account-locks";
import { DevRoleSwitcher } from "./dev-role-switcher";
import { mockRoleStore } from "./mock-role-store";
import { guestSession, SessionContext, type Session } from "./session-context";

const signIn = async () => mockRoleStore.set("student");
const signOut = () => mockRoleStore.set("guest");

export function MockSession({ children }: { children: ReactNode }) {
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
      ...guestSession,
      status: isLocked ? "locked" : "active",
      user,
      isAdmin: user.role === "admin" && !isLocked,
      setupStep,
      hasWithdrawnConsent,
      isRecreated,
      signOut,
      completeSetup: async (profile) => {
        acceptTerms(user.id);
        if (profile !== null) saveProfile(user.id, profile);
      },
    };
  }, [user, setupStep, hasWithdrawnConsent, isRecreated]);

  return (
    <SessionContext value={session}>
      {children}
      <DevRoleSwitcher role={role} />
    </SessionContext>
  );
}
