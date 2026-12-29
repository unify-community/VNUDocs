interface PgError {
  code: string;
  constraint?: string;
}

/** Drizzle bọc lỗi của PostgreSQL trong `cause`, nên phải lần theo từng lớp. */
export function getPgError(err: unknown): PgError | null {
  for (let e = err; e instanceof Error; e = e.cause) {
    if ("code" in e && typeof e.code === "string" && /^\w{5}$/.test(e.code)) {
      return e as Error & PgError;
    }
  }
  return null;
}

/** Chữ PostgreSQL không lưu được: ký tự NUL, nửa cặp ký tự trong JSON. */
const badTextCodes = new Set(["22021", "22P02", "22P05"]);

export const isBadText = (err: unknown) =>
  badTextCodes.has(getPgError(err)?.code ?? "");
