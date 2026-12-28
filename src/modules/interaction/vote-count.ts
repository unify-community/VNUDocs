import { sql } from "drizzle-orm";
import { documents as d, user, votes } from "@/db/schema";

/** Không tính phiếu của tài khoản khóa vĩnh viễn và phiếu tự bầu. */
export const effectiveVote = sql`${user.lock}->>'level' is distinct from 'permanent' and ${votes.userId} is distinct from ${d.uploaderId}`;

export function voteCount(value: 1 | -1) {
  return sql<number>`(select count(*)::int from votes join users on users.id=votes.user_id where votes.document_id=${d.id} and votes.value=${value} and ${effectiveVote})`;
}
