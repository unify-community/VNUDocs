/** Khách ngoài Vercel dùng chung một bộ đếm. */
export function toIpCaller(req: Request) {
  const ip = process.env.VERCEL
    ? req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()
    : null;
  return "ip:" + (ip || "local");
}
