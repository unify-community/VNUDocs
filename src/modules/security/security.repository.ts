import { lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { jsonList, vnTime } from "@/db/report-sql";
import { adminActions, securityEvents } from "@/db/schema";
import {
  ADMIN_LOG_DAYS,
  blockedKinds,
  SECURITY_LOG_DAYS,
  type SecurityKind,
  type SecurityPeriod,
  type SecurityReport,
} from "@/lib/security";

export async function insertEvent(event: {
  kind: SecurityKind;
  action: string;
  caller: string;
  count: number;
}) {
  const e = securityEvents;
  await db
    .insert(e)
    .values({ ...event, hour: sql`date_trunc('hour', now())` })
    .onConflictDoUpdate({
      target: [e.hour, e.kind, e.action, e.caller],
      set: {
        count: sql`${e.count} + excluded.count`,
        lastAt: sql`now()`,
      },
    });
}

export async function insertAdminAction(
  values: typeof adminActions.$inferInsert,
) {
  await db.insert(adminActions).values(values);
}

export async function pruneSecurityLog() {
  await db
    .delete(securityEvents)
    .where(
      lt(
        securityEvents.hour,
        sql`now() - make_interval(days => ${SECURITY_LOG_DAYS})`,
      ),
    );
  await db
    .delete(adminActions)
    .where(
      lt(
        adminActions.createdAt,
        sql`now() - make_interval(days => ${ADMIN_LOG_DAYS})`,
      ),
    );
}

type ReportRow = Omit<
  SecurityReport,
  "days" | "generatedAt" | "checks" | "storage"
> & {
  storage: Pick<
    SecurityReport["storage"],
    "documents" | "avatars" | "announcements" | "feedback"
  >;
};

/**
 * Gộp vào một câu để chỉ đi một lượt tới database. Không trả địa chỉ mạng, email
 * hay chuỗi trình duyệt: chỉ có số đếm, nickname và mã nơi gọi.
 */
export async function readSecurityReport(
  days: SecurityPeriod,
): Promise<ReportRow> {
  const today = sql`date_trunc('day', ${vnTime(sql`now()`)})`;
  const toStart = (count: number) =>
    sql`((${today} - ${count} * interval '1 day') at time zone 'Asia/Ho_Chi_Minh')`;
  const start = toStart(days - 1);
  const toDay = (column: ReturnType<typeof sql>) =>
    sql`to_char(${vnTime(column)}, 'YYYY-MM-DD')`;
  const blocked = sql`kind in (${sql.join(
    blockedKinds.map((kind) => sql`${kind}`),
    sql`, `,
  )})`;
  const perDay = (
    name: string,
    table: ReturnType<typeof sql>,
    column: ReturnType<typeof sql>,
  ) =>
    sql`select ${toDay(column)} as day, ${name}::text as name, count(*)::int as count
      from ${table} where ${column} >= ${start} group by 1`;
  const {
    rows: [row],
  } = await db.execute(sql`
    with e as materialized (
      select * from security_events where hour >= ${start}
    ),
    live as materialized (
      select s.*, lower(coalesce(s.user_agent, '')) as agent
      from sessions s where s.expires_at > now()
    )
    select
      (select min(hour) from security_events where kind <> 'maintenance') as since,
      (select max(last_at) from security_events where kind = 'maintenance')
        as "lastMaintenance",
      ${jsonList(sql`
        select ${toDay(sql`hour`)} as day, kind, sum(count)::int as count
        from e where kind <> 'maintenance' group by 1, 2 order by 1
      `)} as events,
      ${jsonList(sql`
        select kind, sum(count)::int as count from security_events
        where hour >= ${toStart(days * 2 - 1)} and hour < ${start}
          and kind <> 'maintenance'
        group by kind
      `)} as previous,
      ${jsonList(sql`
        select extract(isodow from ${vnTime(sql`hour`)})::int as weekday,
          extract(hour from ${vnTime(sql`hour`)})::int as hour,
          sum(count)::int as count
        from e where ${blocked} group by 1, 2
      `)} as hours,
      ${jsonList(sql`
        select action, kind, sum(count)::int as count from e
        where ${blocked} or kind = 'server_error'
        group by action, kind order by 3 desc, 1 limit 12
      `)} as actions,
      ${jsonList(sql`
        select caller, sum(count)::int as count,
          array_agg(distinct kind) as kinds, max(last_at) as "lastAt"
        from e where ${blocked} and caller <> ''
        group by caller order by 2 desc, 1 limit 10
      `)} as callers,
      ${jsonList(sql`
        select kind, action, caller, count, last_at as "lastAt" from e
        where kind <> 'maintenance' order by last_at desc limit 60
      `)} as recent,
      ${jsonList(sql`
        ${perDay("uploads", sql`documents`, sql`uploaded_at`)}
        union all ${perDay("downloads", sql`document_downloads`, sql`created_at`)}
        union all ${perDay("reports", sql`reports`, sql`created_at`)}
        union all ${perDay("takedowns", sql`takedown_requests`, sql`received_at`)}
        union all ${perDay("members", sql`users`, sql`created_at`)}
        union all ${perDay("feedback", sql`feedback`, sql`created_at`)}
      `)} as activity,
      json_build_object(
        'active', (select count(*)::int from live),
        'users', (select count(distinct user_id)::int from live),
        'devices', ${jsonList(sql`
          select case
              when agent ~ 'ipad|tablet' then 'tablet'
              when agent ~ 'mobi|iphone|android' then 'phone'
              when agent ~ 'windows|macintosh|linux|cros' then 'computer'
              else 'other' end as device,
            count(*)::int as count
          from live group by 1 order by 2 desc
        `)},
        'browsers', ${jsonList(sql`
          select case
              when agent ~ 'edg/|edga|edgios' then 'Edge'
              when agent ~ 'opr/' then 'Opera'
              when agent ~ 'firefox|fxios' then 'Firefox'
              when agent ~ 'chrome|crios' then 'Chrome'
              when agent ~ 'safari' then 'Safari'
              else 'Khác' end as browser,
            count(*)::int as count
          from live group by 1 order by 2 desc
        `)},
        'spread', ${jsonList(sql`
          select u.id, u.nickname, count(distinct l.ip_address)::int as networks,
            count(*)::int as sessions
          from live l join users u on u.id = l.user_id
          where u.nickname is not null
          group by u.id, u.nickname having count(distinct l.ip_address) >= 4
          order by 3 desc, 2 limit 10
        `)}
      ) as sessions,
      ${jsonList(sql`
        select u.id, u.nickname, count(*)::int as count
        from document_downloads x join users u on u.id = x.user_id
        where x.created_at > now() - interval '24 hours'
          and u.nickname is not null
        group by u.id, u.nickname order by 3 desc, 2 limit 5
      `)} as downloaders,
      (select json_build_object(
        'total', count(*)::int,
        'ready', (count(*) filter (where nickname is not null))::int,
        'admins', (count(*) filter (where role = 'admin'))::int,
        'warning', (count(*) filter (where lock->>'level' = 'warning'))::int,
        'temporary', (count(*) filter (where lock->>'level' = 'temporary'
          and (lock->>'unlockAt')::timestamptz > now()))::int,
        'permanent', (count(*) filter (where lock->>'level' = 'permanent'))::int
      ) from users) as accounts,
      ${jsonList(sql`
        select u.id, u.nickname,
          (select max(s.updated_at) from sessions s where s.user_id = u.id)
            as "lastSeenAt",
          (select count(*)::int from live l where l.user_id = u.id) as sessions,
          (select count(*)::int from admin_actions a
            where a.actor_id = u.id and a.created_at >= ${start}) as actions
        from users u where u.role = 'admin' order by u.created_at, u.id limit 50
      `)} as admins,
      ${jsonList(sql`
        select level, count(*)::int as count from user_sanctions
        where created_at >= ${start} group by level
      `)} as sanctions,
      ${jsonList(sql`
        select a.id, u.nickname, a.action, a.detail, a.target,
          a.created_at as "createdAt"
        from admin_actions a left join users u on u.id = a.actor_id
        where a.created_at >= ${start} order by a.created_at desc limit 60
      `)} as "adminActions",
      json_build_object(
        'documents', (select coalesce(sum(size_bytes), 0)::float8
          from documents where object_key is not null),
        'avatars', (select coalesce(sum(avatar_bytes), 0)::float8
          from users where avatar_key is not null),
        'announcements', (select coalesce(sum(media_bytes), 0)::float8
          from announcements),
        'feedback', (select coalesce(sum(image_bytes), 0)::float8 from feedback)
      ) as storage
  `);
  return row as unknown as ReportRow;
}
