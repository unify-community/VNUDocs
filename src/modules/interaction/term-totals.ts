import { sql } from "drizzle-orm";
import { APPROVED_DOCUMENT_POINTS } from "@/lib/scoring";
import { effectiveVote } from "./vote-count";

/** Điểm dương trước khi lọc quyền hiển thị trên bảng xếp hạng. */
export function termTotals(term: string, scope = sql`true`) {
  const [year, half] = term.split("-").map(Number);
  const boundary = (month: number) =>
    new Date(Date.UTC(year, month, 1, -7)).toISOString();
  const start = boundary((half - 1) * 6),
    end = boundary(half * 6);
  return sql`
with contributions as (
select uploader_id,${APPROVED_DOCUMENT_POINTS}::int as points,approved_at as at from documents
where status='published' and ${scope} and approved_at>=${start} and approved_at<${end}
union all
select documents.uploader_id,votes.value,votes.voted_at from votes
join documents on documents.id=votes.document_id
join users on users.id=votes.user_id
where documents.status='published' and ${scope} and votes.voted_at>=${start} and votes.voted_at<${end}
and ${effectiveVote}
)
select uploader_id,sum(points)::int as points,max(at) as reached_at from contributions
group by uploader_id having sum(points)>0`;
}
