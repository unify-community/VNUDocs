import { createHmac, timingSafeEqual } from "node:crypto";
import { Failure } from "./http";

/** Vé tải ảnh hoặc video: máy chủ ký lúc cấp địa chỉ tải lên, đọc lại lúc xác nhận. */
export interface UploadTicket {
  userId: string;
  token: string;
  format: "png" | "jpeg" | "webp" | "mp4" | "webm";
  mime: "image/png" | "image/jpeg" | "image/webp" | "video/mp4" | "video/webm";
  ext: "png" | "jpg" | "webp" | "mp4" | "webm";
  sizeBytes: number;
  exp: number;
}
/** Vé của việc này không dùng được cho việc khác. */
export type TicketPurpose = "avatar" | "announcement" | "feedback";

const TICKET_MS = 15 * 60 * 1000;

type FileMeta = Pick<UploadTicket, "format" | "mime" | "ext">;

export function toImageMeta(filename: string) {
  const ext = filename.split(".").pop()!.toLowerCase();
  if (ext === "png")
    return { format: "png", mime: "image/png", ext: "png" } as const;
  if (ext === "webp")
    return { format: "webp", mime: "image/webp", ext: "webp" } as const;
  return { format: "jpeg", mime: "image/jpeg", ext: "jpg" } as const;
}

export function toMediaMeta(filename: string): FileMeta {
  const ext = filename.split(".").pop()!.toLowerCase();
  if (ext === "mp4" || ext === "webm")
    return { format: ext, mime: `video/${ext}`, ext };
  return toImageMeta(filename);
}

/** Kiểu ảnh suy từ đuôi của khóa tệp, vì khóa do máy chủ đặt. */
export const toKeyMime = (key: string) => toImageMeta(key).mime;

const sign = (purpose: TicketPurpose, body: string) =>
  createHmac("sha256", process.env.BETTER_AUTH_SECRET!)
    .update(purpose + ":" + body)
    .digest();

export function signTicket(
  purpose: TicketPurpose,
  payload: Omit<UploadTicket, "exp">,
) {
  const body = Buffer.from(
    JSON.stringify({ ...payload, exp: Date.now() + TICKET_MS }),
  ).toString("base64url");
  return body + "." + sign(purpose, body).toString("base64url");
}

export function readTicket(
  purpose: TicketPurpose,
  ticket: string,
  userId: string,
): UploadTicket {
  const failure = new Failure(400, purpose.toUpperCase() + "_TICKET");
  const [body, sig] = ticket.split(".");
  if (!body || !sig) throw failure;
  const expected = sign(purpose, body);
  const actual = Buffer.from(sig, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    throw failure;
  let parsed: UploadTicket;
  try {
    parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    throw failure;
  }
  if (parsed.userId !== userId || parsed.exp < Date.now()) throw failure;
  return parsed;
}
