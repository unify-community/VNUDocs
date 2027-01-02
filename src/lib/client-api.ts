"use client";
import type { UploadMetadata } from "@/modules/document/document.types";
import { ApiError } from "./api-error";
import type { DocumentView } from "./data";
import type { FeedbackKind } from "./feedback";
import type { AccountNotices, Announcement } from "./notices";
import type { Profile } from "./profile";
import { putFile } from "./put-file";
import { withNext, getSafeNext } from "./safe-next";
import type { LeaderboardEntry } from "./scoring";
import type { DeletionMode } from "./session/account-setup";
import type { AccountResponse } from "./session/account-state";
import type { Identity } from "./takedown-form";
import type {
  ConsentLog,
  Document,
  IsoDateTime,
  ReportReason,
  TakedownRequest,
  TakedownRequesterType,
  TakedownTrack,
  VoteValue,
} from "./types";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
interface RequestOptions {
  data?: unknown;
  signal?: AbortSignal;
  publicCatalog?: boolean;
  token?: string;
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
  { data, signal, publicCatalog, token }: RequestOptions = {},
): Promise<T> {
  const action =
    method === "POST"
      ? path === "upload" || path === "takedown" || path === "feedback"
        ? path
        : /^documents\/[^/]+\/reports$/.test(path)
          ? "report"
          : undefined
      : undefined;
  if (action && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)
    token = await (
      await import("./turnstile-client")
    ).humanToken(action, signal);
  let response: Response;
  let text: string;
  const deadline =
    method === "POST" && (path === "upload" || path.startsWith("upload/"))
      ? new AbortController()
      : null;
  const timer = deadline
    ? setTimeout(() => deadline.abort(), 45_000)
    : undefined;
  const cancel = () => deadline?.abort();
  if (deadline && signal?.aborted) cancel();
  if (deadline) signal?.addEventListener("abort", cancel, { once: true });
  try {
    response = await fetch(`/api/${path}`, {
      method,
      signal: deadline?.signal ?? signal,
      cache: publicCatalog ? "default" : "no-store",
      credentials: publicCatalog ? "omit" : "same-origin",
      ...(token &&
        data === undefined && { headers: { "x-turnstile-token": token } }),
      ...(data !== undefined && {
        headers: {
          "Content-Type": "application/json",
          ...(token && { "x-turnstile-token": token }),
        },
        body: JSON.stringify(data),
      }),
    });
    // DELETE và PUT thường trả 204 không có thân.
    text = await response.text();
  } catch (error) {
    if (signal?.aborted) throw error;
    if (deadline?.signal.aborted) throw new ApiError(0, "UPLOAD_TIMEOUT");
    throw new ApiError(0, "NETWORK");
  } finally {
    clearTimeout(timer);
    if (deadline) signal?.removeEventListener("abort", cancel);
  }
  let body: unknown;
  try {
    body = text === "" ? undefined : JSON.parse(text);
  } catch {
    // Trang lỗi HTML của máy chủ hoặc của mạng đang dùng.
    throw new ApiError(response.ok ? 502 : response.status, "BAD_RESPONSE");
  }
  if (
    !token &&
    method === "GET" &&
    /^documents\/[^/]+\/download$/.test(path) &&
    response.status === 403 &&
    getErrorCode(body) === "HUMAN_REQUIRED"
  ) {
    const challenge = await (
      await import("./turnstile-client")
    ).humanToken("download", signal);
    return send<T>(method, path, { signal, token: challenge });
  }
  if (!response.ok)
    throw new ApiError(
      response.status,
      getErrorCode(body),
      body &&
        typeof body === "object" &&
        "publicDocumentId" in body &&
        typeof body.publicDocumentId === "string"
        ? body.publicDocumentId
        : undefined,
    );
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
  getCatalog: <T>(path: string, signal?: AbortSignal) =>
    send<T>("GET", path, { signal, publicCatalog: true }),
  get: <T>(path: string, signal?: AbortSignal) =>
    request<T>("GET", path, { signal }),
  post: <T>(path: string, data: unknown = {}, signal?: AbortSignal) =>
    request<T>("POST", path, { data, signal }),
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
export const withdrawConsent = () => api.delete("account/consent");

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
  isOwn: boolean;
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
export const setCourseRequest = (slug: string, requested: boolean) =>
  requested ? api.put(toRequestPath(slug)) : api.delete(toRequestPath(slug));

export interface SignedFile {
  url: string;
  expiresIn: number;
}
export const getViewUrl = (id: string, signal?: AbortSignal) =>
  api.get<SignedFile>(`${toDocumentPath(id)}/view`, signal);
export const getDownloadUrl = (id: string) =>
  api.get<SignedFile>(`${toDocumentPath(id)}/download`);

export const startUpload = (
  metadata: UploadMetadata & {
    filename: string;
    sizeBytes: number;
    sha256?: string;
  },
  signal?: AbortSignal,
) =>
  api.post<{ id: string; url: string; mime: string }>(
    "upload",
    metadata,
    signal,
  );
export const confirmUpload = (id: string) =>
  api.post<{ id: string }>(`upload/${encodeURIComponent(id)}/confirm`);
export type ResubmitMetadata = Omit<UploadMetadata, "lecturer">;
export const resubmitDocument = (id: string, metadata: ResubmitMetadata) =>
  api.post(`${toDocumentPath(id)}/resubmit`, metadata);
export const deleteDocument = (id: string) => api.delete(toDocumentPath(id));

/** Một tài liệu của chính mình, ở mọi trạng thái. */
export interface OwnDocument extends Omit<Document, "uploaderId"> {
  /** false khi tệp đã bị xóa khỏi kho. */
  hasFile: boolean;
  hasOpenTakedown: boolean;
  tags: string[];
}
export const getOwnDocuments = (query: string, signal?: AbortSignal) =>
  api.get<OwnDocument[]>(`account/documents?${query}`, signal);
/** Danh sách đã lưu, mới lưu đứng trước. */
export const getBookmarks = (query: string, signal?: AbortSignal) =>
  api.get<(DocumentView & { savedAt: IsoDateTime })[]>(
    `account/bookmarks?${query}`,
    signal,
  );

/** Hồ sơ gỡ bỏ nhắm vào tài liệu của mình. */
export type OwnDisputeRow = Omit<
  TakedownRequest,
  "requester" | "evidence" | "counterNotice"
> & { documentTitle: string };
export type OwnDispute = OwnDisputeRow &
  Pick<TakedownRequest, "evidence" | "counterNotice"> & {
    resolutionNote: string | null;
  };
export const getOwnDisputes = (query: string, signal?: AbortSignal) =>
  api.get<OwnDisputeRow[]>(`account/disputes?${query}`, signal);
const toDisputePath = (id: string) =>
  `account/disputes/${encodeURIComponent(id)}`;
export const getOwnDispute = (id: string, signal?: AbortSignal) =>
  api.get<OwnDispute>(toDisputePath(id), signal);
export const sendCounterNotice = (
  id: string,
  notice: {
    party: Identity;
    statement: string;
    evidence: readonly string[];
  },
) => api.post(`${toDisputePath(id)}/counter`, { ...notice, commitment: true });

export interface TakedownInput {
  track: TakedownTrack;
  documentId: string;
  requesterType: TakedownRequesterType;
  requester?: Identity & { authorization: string | null };
  reason: string;
  evidence: readonly string[];
}
/** Trả về mã hồ sơ. Ai cũng gửi được, không cần đăng nhập. */
export const sendTakedown = (input: TakedownInput) =>
  api.post<{ id: string }>("takedown", {
    ...input,
    // Luồng khẩn cấp không có bước cam kết.
    ...(input.track === "B" && { commitment: true }),
  });

/** Gửi phần nào thì đổi phần đó. Trả về cả tài khoản sau khi đổi. */
export const patchAccount = (patch: Partial<Profile>) =>
  api.patch<AccountResponse>("account", patch);
export const exportAccount = () => api.get<unknown>("account/export");
export const deleteAccount = (documents: DeletionMode) =>
  api.delete("account", { documents });

export const startAvatarUpload = (sizeBytes: number) =>
  api.post<{ url: string; mime: string; ticket: string }>("account/avatar", {
    filename: "avatar.jpg",
    sizeBytes,
  });
export const confirmAvatar = (ticket: string) =>
  api.post<{ avatarUrl: string }>("account/avatar/confirm", { ticket });
export const deleteAvatar = () => api.delete("account/avatar");

export const getAnnouncements = (signal?: AbortSignal) =>
  api.getCatalog<Announcement[]>("announcements", signal);
export const getAccountNotices = (signal?: AbortSignal) =>
  api.get<AccountNotices>("account/notices", signal);
export const seeAccountNotices = (seenAt: IsoDateTime) =>
  api.post<void>("account/notices/seen", { seenAt });

/** Gửi từng ảnh lên kho trước, rồi mới gửi thư kèm vé của các ảnh. */
export async function sendFeedback({
  images,
  ...input
}: {
  kind: FeedbackKind;
  message: string;
  page: string | null;
  images: readonly Blob[];
}): Promise<void> {
  const tickets: string[] = [];
  for (const image of images) {
    const { ticket, ...target } = await api.post<{
      url: string;
      mime: string;
      ticket: string;
    }>("feedback/images", {
      filename: image.type === "image/webp" ? "anh.webp" : "anh.jpg",
      sizeBytes: image.size,
    });
    await putFile(target, image);
    tickets.push(ticket);
  }
  await api.post("feedback", { ...input, images: tickets });
}
