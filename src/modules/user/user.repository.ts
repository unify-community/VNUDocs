import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { consents, user } from "@/db/schema";

import type { Onboarding } from "./user.types";
export async function findUser(id: string) {
  const [u] = await db.select().from(user).where(eq(user.id, id));

  return u;
}
export async function findAvatarKey(id: string) {
  const [u] = await db
    .select({ avatarKey: user.avatarKey })
    .from(user)
    .where(eq(user.id, id));
  return u?.avatarKey ?? null;
}
export async function updateAvatar(
  id: string,
  avatarKey: string | null,
  avatarUrl: string | null,
) {
  return db.transaction(async (tx) => {
    const [prev] = await tx
      .select({ avatarKey: user.avatarKey })
      .from(user)
      .where(eq(user.id, id))
      .for("update");
    if (!prev) throw new Error("Account no longer exists");
    await tx.update(user).set({ avatarKey, avatarUrl }).where(eq(user.id, id));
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
      })),
    );
  });
}
