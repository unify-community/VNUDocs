import { createHmac } from "node:crypto";
import { z } from "zod";
import { toVietnamDay } from "@/lib/day-series";
import { toIpCaller } from "@/lib/server/ip-caller";
import { rate } from "@/lib/server/rate-limit";
import { session } from "@/modules/auth/auth.service";
import { insertVisit } from "./visit.repository";

const visitSchema = z.object({ id: z.uuid() }).strict();
const robots = /bot|crawl|spider|slurp|headless|preview|lighthouse/i;

/** Ghi một lượt ghé trong ngày. `id` do trình duyệt tự sinh, đổi mỗi ngày. */
export async function recordVisit(req: Request) {
  const { id } = visitSchema.parse(await req.json());
  if (robots.test(req.headers.get("user-agent") ?? "")) return;
  // Cả một giảng đường có thể ra mạng bằng cùng một địa chỉ.
  await rate("visit", toIpCaller(req), 300);
  const day = toVietnamDay(Date.now());
  const toCode = (identity: string) =>
    createHmac("sha256", process.env.BETTER_AUTH_SECRET!)
      .update(`visit:${day}:${identity}`)
      .digest("hex")
      .slice(0, 32);
  const userId = await session(req);
  const guest = toCode("guest:" + id);
  await insertVisit({
    visitor: userId ? toCode("user:" + userId) : guest,
    guest,
    isMember: Boolean(userId),
  });
}
