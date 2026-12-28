"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { SessionExpired } from "@/components/site/session-expired";
import { getErrorMessage } from "@/lib/api-error";
import { onSessionExpired, signIn, signOut } from "@/lib/client-api";
import { guestState, toAccountState } from "./account-state";
import { resetMockStores } from "./browser-store";
import { loadAccount, submitSetup, type LoadedAccount } from "./load-account";
import { guestSession, SessionContext, type Session } from "./session-context";

type Load = "pending" | "failed" | LoadedAccount;

/** Tải lại cả trang để bỏ hết dữ liệu riêng đang giữ trong bộ nhớ. */
function openHome() {
  resetMockStores([]);
  window.location.replace("/");
}

/** Tài khoản không còn, nên dù chưa xóa được cookie thì cũng là khách. */
async function leaveAccount() {
  await signOut().catch(() => undefined);
  openHome();
}

async function signOutAccount() {
  try {
    await signOut();
  } catch (error) {
    window.alert(`Chưa đăng xuất được. ${getErrorMessage(error)}`);
    return;
  }
  openHome();
}

export function AccountSession({ children }: { children: ReactNode }) {
  // Chưa biết người xem là ai thì chưa phải khách, nếu không các trang cần tài
  // khoản sẽ chuyển người đã đăng nhập về /login.
  const [load, setLoad] = useState<Load>("pending");
  const [isExpired, setIsExpired] = useState(false);

  const refresh = useCallback(
    (signal?: AbortSignal) =>
      loadAccount(signal).then(
        (account) => {
          if (signal?.aborted) return;
          setLoad(account);
          if (account.user !== null) setIsExpired(false);
        },
        () => {
          if (signal?.aborted) return;
          // Đang có phiên mà tải lại lỗi thì giữ phiên đang có.
          setLoad((current) =>
            typeof current === "string" ? "failed" : current,
          );
        },
      ),
    [],
  );

  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);
    // Bấm Back về một trang trình duyệt còn giữ thì phiên có thể đã khác.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) void refresh();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => {
      controller.abort();
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [refresh]);

  useEffect(() => onSessionExpired(() => setIsExpired(true)), []);

  const hasFailed = load === "failed";
  useEffect(() => {
    if (!hasFailed) return;
    const retry = () => void refresh();
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [hasFailed, refresh]);

  const session = useMemo<Session>(() => {
    const isLoaded = typeof load !== "string";
    const state = isLoaded ? load : guestState;
    const { user } = state;
    return {
      ...guestSession,
      ...state,
      isReady: isLoaded,
      hasFailed,
      retry: () => {
        setLoad("pending");
        void refresh();
      },
      signIn,
      signOut: () => void signOutAccount(),
      applyAccount: (account) =>
        setLoad((current) => ({
          hasWithdrawnConsent:
            typeof current !== "string" && current.hasWithdrawnConsent,
          ...toAccountState(account, new Date().toISOString()),
        })),
      refresh: () => refresh(),
      leave: leaveAccount,
      completeSetup: async (profile) => {
        if (user !== null) setLoad(await submitSetup(user, profile));
      },
    };
  }, [load, hasFailed, refresh]);

  return (
    <SessionContext value={session}>
      {children}
      <SessionExpired
        isOpen={isExpired}
        onClose={() => setIsExpired(false)}
        onReturn={() => void refresh()}
      />
    </SessionContext>
  );
}
