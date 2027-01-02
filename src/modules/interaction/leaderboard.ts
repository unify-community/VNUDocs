import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  getRankingTerm,
  getRankingTermKey,
  type LeaderboardEntry,
} from "@/lib/scoring";
import { termTotals } from "./term-totals";
import { page } from "./interaction.service";

export async function leaderboard(req: Request) {
  const current = getRankingTermKey(getRankingTerm(new Date().toISOString()));
  const { term, limit, offset } = page
    .extend({
      term: z
        .string()
        .regex(/^20\d{2}-[12]$/)
        .refine((t) => t <= current)
        .default(current),
    })
    .parse(Object.fromEntries(new URL(req.url).searchParams));
  return { term, entries: await rankEntries(term, limit, offset) };
}

/** Bảng của một kỳ, viết dạng "2026-2". Người ẩn tên hoặc bị khóa không có. */
export async function rankEntries(
  term: string,
  limit: number,
  offset: number,
  tx: Pick<typeof db, "execute"> = db,
): Promise<LeaderboardEntry[]> {
  const result = await tx.execute(sql`
with totals as (${termTotals(term)})
select (row_number() over(order by points desc,reached_at,users.nickname,users.id))::int as rank,users.id as "userId",
users.nickname,users.avatar_url as "avatarUrl",users.school,points
from totals join users on users.id=totals.uploader_id
where users.show_on_leaderboard and users.nickname is not null and users.school is not null
and (users.lock is null or users.lock->>'level'='warning'
or (users.lock->>'level'='temporary'
and case when (users.lock->>'unlockAt') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}[T ][0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?(Z|[+-][0-9]{2}:?[0-9]{2})$'
then (users.lock->>'unlockAt')::timestamptz<=now()
else false end))
order by rank limit ${limit} offset ${offset}
`);
  return result.rows as unknown as LeaderboardEntry[];
}
