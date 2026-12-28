"use client";
import type { UploadMetadata } from "@/modules/document/document.types";
import { ApiError } from "./api-error";
import type { Profile } from "./profile";
import { withNext, getSafeNext } from "./safe-next";
import type { LeaderboardEntry } from "./scoring";
import type { AccountResponse } from "./session/account-state";
import type { ConsentLog, ReportReason, VoteValue } from "./types";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
interface RequestOptions {
  data?: unknown;
  signal?: AbortSignal;
}

const expiryListeners = new Set<() => void>();
/** Báo khi một việc đang làm bị từ chối vì phiên đã hết. */
export function onSessionExpired(listener: () => void) {
  expiryListeners.add(listener);
  return () => void expiryListeners.delete(listener);
}

function getErrorCode(body: unknown): string {
  if (typeof body !== "object" || body === null) return "UNKNOWN";
  const { error } = body as { error?: unknown };
  return typeof error === "string" ? error : "UNKNOWN";
}

async function send<T>(
  method: Method,
  path: string,
  { data, signal }: RequestOptions = {},
): Promise<T> {
  let response: Response;
  let text: string;
  try {
    response = await fetch(`/api/${path}`, {
      method,
      signal,
      cache: "no-store",
      ...(data !== undefined && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    });
    // DELETE và PUT thường trả 204 không có thân.
    text = await response.text();
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(0, "NETWORK");
  }
  let body: unknown;
  try {
    body = text === "" ? undefined : JSON.parse(text);
  } catch {
    // Trang lỗi HTML của máy chủ hoặc của mạng đang dùng.
    throw new ApiError(response.ok ? 502 : response.status, "BAD_RESPONSE");
  }
  if (!response.ok) throw new ApiError(response.status, getErrorCode(body));
  return body as T;
}

/** Như `send`, nhưng phiên hết giữa chừng thì mời đăng nhập lại. */
async function request<T>(...args: Parameters<typeof send>): Promise<T> {
  try {
    return await send<T>(...args);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      expiryListeners.forEach((listener) => listener());
    }
    throw error;
  }
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) =>
    request<T>("GET", path, { signal }),
  post: <T>(path: string, data: unknown = {}) =>
    request<T>("POST", path, { data }),
  put: <T = void>(path: string, data?: unknown) =>
    request<T>("PUT", path, { data }),
  patch: <T>(path: string, data: unknown) =>
    request<T>("PATCH", path, { data }),
  delete: <T = void>(path: string, data?: unknown) =>
    request<T>("DELETE", path, { data }),
};

const PAGE_SIZE = 100;
/** Đọc hết một danh sách phân trang bằng limit và offset. */
export async function getAllPages<T>(
  getPage: (query: string) => Promise<readonly T[]>,
): Promise<T[]> {
  const items: T[] = [];
  for (;;) {
    const page = await getPage(`limit=${PAGE_SIZE}&offset=${items.length}`);
    items.push(...page);
    if (page.length < PAGE_SIZE) return items;
  }
}

const loadAuthClient = async () => {
  const { createAuthClient } = await import("better-auth/react");
  return createAuthClient();
};

/** Gọi Better Auth và đổi lỗi của thư viện về cùng một kiểu. */
async function callAuth(
  call: (
    client: Awaited<ReturnType<typeof loadAuthClient>>,
  ) => Promise<{ error: { status: number; code?: string } | null }>,
) {
  let error;
  try {
    ({ error } = await call(await loadAuthClient()));
  } catch {
    throw new ApiError(0, "NETWORK");
  }
  if (error) throw new ApiError(error.status, error.code ?? "UNKNOWN");
}

/** Chuyển sang Google, xong thì quay về `next`. */
export const signIn = (next: string) => {
  const callbackURL = getSafeNext(next);
  return callAuth((client) =>
    client.signIn.social({
      provider: "google",
      callbackURL,
      newUserCallbackURL: withNext("/onboarding", callbackURL),
      errorCallbackURL: withNext("/login", callbackURL),
    }),
  );
};
export const signOut = () => callAuth((client) => client.signOut());

/** null là khách. Các lỗi khác được ném ra, không coi là khách. */
export async function getAccount(
  signal?: AbortSignal,
): Promise<AccountResponse | null> {
  try {
    return await send<AccountResponse>("GET", "account", { signal });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}
export const getConsentLogs = (query: string, signal?: AbortSignal) =>
  api.get<ConsentLog[]>(`account/consent?${query}`, signal);

/** Dùng cho cả thiết lập lần đầu và đồng ý lại. */
export const onboard = (profile: Profile) =>
  api.post<AccountResponse>("account", {
    ...profile,
    terms: true,
    privacy: true,
  });

const toDocumentPath = (id: string) => `documents/${encodeURIComponent(id)}`;
const toRequestPath = (slug: string) =>
  `courses/${encodeURIComponent(slug)}/request`;

export interface Interaction {
  vote: VoteValue | null;
  bookmarked: boolean;
}
export const getInteraction = (id: string) =>
  api.get<Interaction>(`${toDocumentPath(id)}/interaction`);
/** 0 là bỏ vote. */
export const sendVote = (id: string, value: VoteValue | 0) => {
  const path = `${toDocumentPath(id)}/vote`;
  return value === 0 ? api.delete(path) : api.put(path, { value });
};
export const sendBookmark = (id: string, isSaved: boolean) => {
  const path = `${toDocumentPath(id)}/bookmark`;
  return isSaved ? api.put(path) : api.delete(path);
};
export const sendReport = (
  id: string,
  report: { reason: ReportReason; details: string },
) => api.post(`${toDocumentPath(id)}/reports`, report);

export const getRankingPage = (query: string, signal?: AbortSignal) =>
  api.get<{ entries: LeaderboardEntry[] }>(`leaderboard?${query}`, signal);

export const getRequestedCourses = () =>
  getAllPages((query) =>
    api.get<{ courseSlug: string }[]>(`account/requests?${query}`),
  );
export const sendCourseRequest = (slug: string) => api.put(toRequestPath(slug));

export interface SignedFile {
  url: string;
  expiresIn: number;
}
export const getViewUrl = (id: string, signal?: AbortSignal) =>
  api.get<SignedFile>(`${toDocumentPath(id)}/view`, signal);
export const getDownloadUrl = (id: string) =>
  api.get<SignedFile>(`${toDocumentPath(id)}/download`);

export async function uploadDocument(file: File, metadata: UploadMetadata) {
  const { id, mime, url } = await api.post<{
    id: string;
    mime: string;
    url: string;
  }>("upload", { ...metadata, filename: file.name, sizeBytes: file.size });
  const result = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": mime },
    body: file,
  }).catch(() => null);
  if (!result?.ok) throw new ApiError(result?.status ?? 0, "R2_UPLOAD_FAILED");
  return api.post(`upload/${id}/confirm`);
}
