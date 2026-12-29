import { sql } from "drizzle-orm";
import type { db } from "@/db";
import { Failure } from "./http";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
const warning = 7_000_000_000;
/** Quá mức này thì ngừng nhận tệp. */
export const STORAGE_LIMIT = 9_000_000_000;

// All issuers take the same transaction lock before reading committed reservations.
export async function reserve(tx: Tx, owner: string, size: number) {
  await tx.execute(sql`select pg_advisory_xact_lock(76204123)`);
  const {
    rows: [row],
  } = await tx.execute(sql`
 with usage as (
 select uploader_id as owner, uploaded_at as issued,
 case
 when object_key is not null then size_bytes
 when status='uploading' and uploaded_at > now()-interval '20 minutes' then size_bytes
 else 0
 end as bytes,
 case
 when status='uploading' and uploaded_at > now()-interval '20 minutes' then size_bytes
 else 0
 end as spare
 from documents
 union all
 select user_id, created_at,
 case when not confirmed and created_at > now()-interval '20 minutes' then size_bytes else 0 end,
 case when not confirmed and created_at > now()-interval '20 minutes' then size_bytes else 0 end
 from avatar_uploads
 union all
 select id,null,greatest(avatar_bytes,1),0 from users where avatar_key is not null
 )
 select count(*) filter(where owner=${owner} and issued >=
 (date_trunc('day',now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh')) as today,
 coalesce(sum(bytes) filter(where owner=${owner}),0) as personal,
 coalesce(sum(bytes+spare),0) as total from usage`);
  if (Number(row.today) >= 10) throw new Failure(429, "DAILY_UPLOAD_LIMIT");
  if (Number(row.personal) + size > 250_000_000)
    throw new Failure(409, "ACCOUNT_STORAGE_LIMIT");
  // Allow space for both tmp/ and the verified copy during confirmation.
  const projected = Number(row.total) + size * 2;
  if (projected > STORAGE_LIMIT) throw new Failure(507, "STORAGE_FULL");
  if (projected >= warning) {
    console.warn("R2_STORAGE_WARNING", { projectedBytes: projected });
    return true;
  }
  return false;
}
