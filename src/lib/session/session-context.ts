"use client";

import { createContext, use, useSyncExternalStore } from "react";
import type { Profile } from "@/lib/profile";
import {
  guestState,
  type AccountResponse,
  type AccountState,
} from "./account-state";

export interface Session extends AccountState {
  /** false khi chưa biết người xem là ai: lần render đầu, hoặc tải bị lỗi. */
  isReady: boolean;
  /** Chưa tải được tài khoản. Không có nghĩa người xem là khách. */
  hasFailed: boolean;
  retry: () => void;
  hasWithdrawnConsent: boolean;
  /** Tài khoản đã bị xóa rồi tạo lại, nên không còn dữ liệu cũ. */
  isRecreated: boolean;
  /** Đăng nhập xong thì về `next`. */
  signIn: (next: string) => Promise<void>;
  signOut: () => void;
  /** Đồng ý điều khoản, kèm hồ sơ khi thiết lập lần đầu. */
  completeSetup: (profile: Profile | null) => Promise<void>;
  /** Dùng ngay tài khoản mà máy chủ vừa trả về. */
  applyAccount: (account: AccountResponse) => void;
  /** Đọc lại tài khoản, giữ phiên đang có khi chưa đọc được. */
  refresh: () => Promise<void>;
  /** Rời khỏi tài khoản vừa bị xóa. */
  leave: () => Promise<void>;
}

const doNothing = () => undefined;
export const guestSession: Session = {
  ...guestState,
  isReady: true,
  hasFailed: false,
  retry: doNothing,
  hasWithdrawnConsent: false,
  isRecreated: false,
  signIn: async () => undefined,
  signOut: doNothing,
  completeSetup: async () => undefined,
  applyAccount: doNothing,
  refresh: async () => undefined,
  leave: async () => undefined,
};
export const pendingSession: Session = { ...guestSession, isReady: false };

export const SessionContext = createContext<Session | null>(null);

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
