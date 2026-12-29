import { rate } from "./rate-limit";

/** Khách ngoài Vercel dùng chung một bộ đếm. */
export function toIpCaller(req: Request) {
  const ip = process.env.VERCEL
    ? req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()
    : null;
  return "ip:" + (ip || "local");
}

/** Cả trường có thể chung một địa chỉ mạng, nên mức này để rộng. */
const READS_PER_MINUTE = 120;

/** Dữ liệu công khai phải hỏi cơ sở dữ liệu. Mỗi `action` đếm riêng. */
export const limitReads = (req: Request, action: string) =>
  rate(action, toIpCaller(req), READS_PER_MINUTE);
