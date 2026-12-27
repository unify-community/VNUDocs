import { and, desc, eq, inArray, lt, sql } from "drizzle-orm";
import { reserve } from "@/lib/server/quota";
import { Failure } from "@/lib/server/http";
import { db } from "@/db";
import { consents, user, avatarUploads } from "@/db/schema";
export function reserveAvatar(
  userId: string,
  token: string,
  sizeBytes: number,
) {
  return db.transaction(async (tx) => {
    const warning = await reserve(tx, userId, sizeBytes);
    await tx.insert(avatarUploads).values({ userId, token, sizeBytes });
    return warning;
  });
}
export async function pruneAvatarTickets() {
  await db
    .delete(avatarUploads)
    .where(lt(avatarUploads.createdAt, sql`now()-interval '24 hours'`));
}

import type { Onboarding } from "./user.types";
export async function findUser(id: string) {
  const [u] = await db.select().from(user).where(eq(user.id, id));

  return u;
}
export async function findAvatarKey(id: string) {
  const [u] = await db
    .select({ avatarKey: user.avatarKey })
    .from(user)
    .where(
      and(
        eq(user.id, id),
        sql`(select action from consent_logs
      where user_id=${user.id} and doc_type='privacy'
      order by created_at desc limit 1)='accepted'`,
      ),
    );
  return u?.avatarKey ?? null;
}
export async function updateAvatar(
  id: string,
  avatarKey: string | null,
  avatarUrl: string | null,
  token?: string,
) {
  return db.transaction(async (tx) => {
    let avatarBytes = 0;
    if (avatarKey) {
      const [ticket] = await tx
        .update(avatarUploads)
        .set({ confirmed: true })
        .where(
          and(
            eq(avatarUploads.token, token!),
            eq(avatarUploads.userId, id),
            eq(avatarUploads.confirmed, false),
          ),
        )
        .returning();
      if (!ticket) throw new Failure(409, "AVATAR_TICKET_USED");
      avatarBytes = ticket.sizeBytes;
    }
    const [prev] = await tx
      .select({ avatarKey: user.avatarKey })
      .from(user)
      .where(eq(user.id, id))
      .for("update");
    if (!prev) throw new Error("Account no longer exists");
    await tx
      .update(user)
      .set({ avatarKey, avatarUrl, avatarBytes })
      .where(eq(user.id, id));
    return prev.avatarKey;
  });
}
export async function latestConsent(id: string) {
  return db
    .selectDistinctOn([consents.docType])
    .from(consents)
    .where(
      and(
        eq(consents.userId, id),
        inArray(consents.docType, ["terms", "privacy"]),
      ),
    )
    .orderBy(consents.docType, desc(consents.createdAt));
}
export async function withdrawPrivacy(id: string) {
  await db.transaction(async (tx) => {
    // Serialize against profile updates and preserve the original consent evidence.
    await tx
      .update(user)
      .set({ showOnLeaderboard: false })
      .where(eq(user.id, id));
    const [prev] = await tx
      .select()
      .from(consents)
      .where(and(eq(consents.userId, id), eq(consents.docType, "privacy")))
      .orderBy(desc(consents.createdAt))
      .limit(1);
    if (prev?.action === "accepted") {
      await tx
        .insert(consents)
        .values({
          userId: id,
          docType: "privacy",
          purpose: prev.purpose,
          version: prev.version,
          action: "withdrawn",
          createdAt: sql`clock_timestamp()`,
        });
    }
  });
}
export async function saveProfile(
  id: string,
  input: Onboarding,
  version: string,
) {
  return db.transaction(async (tx) => {
    await tx
      .update(user)
      .set({
        school: input.school,
        nickname: input.nickname,
        faculty: input.faculty,
        cohort: input.cohort,
        showOnLeaderboard: input.showOnLeaderboard,
      })
      .where(eq(user.id, id));
    await tx.insert(consents).values(
      ["terms", "privacy"].map((docType) => ({
        userId: id,
        docType,
        version,
        purpose: docType === "terms" ? "account" : "personal data",
        action: "accepted",
        createdAt: sql`clock_timestamp()`,
      })),
    );
  });
}
