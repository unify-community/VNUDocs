import { semesterRows } from "./projections";
import { catalog } from "./catalog";
import { courseSemesters } from "./schema";
import { eq } from "drizzle-orm";
import { courses as source } from "../lib/data/courses";
import { schoolNames, schools as schoolCodes } from "../lib/labels";
import { db } from "./index";
import { commonOrigins, insertOfferings } from "./offerings";
import { schools, categories, aliases } from "./schema";
async function seed() {
  await db.transaction(async (tx) => {
    await tx
      .insert(schools)
      .values(schoolCodes.map((code) => ({ code, name: schoolNames[code] })))
      .onConflictDoNothing();
    // Đổi tên cũ của OTHER, giữ nguyên nếu quản trị viên đã tự sửa.
    await tx
      .update(schools)
      .set({ name: schoolNames.OTHER })
      .where(eq(schools.name, "Trường khác thuộc ĐHQGHN"));
    await tx
      .insert(categories)
      .values([
        { type: "exam", label: "Đề thi" },
        { type: "slide", label: "Slide bài giảng" },
        { type: "lab", label: "Bài tập / Lab" },
        { type: "note", label: "Ghi chú / Tóm tắt" },
      ])
      .onConflictDoNothing();
    const added = await insertOfferings(
      tx,
      source.map(({ slug, name, code, school, credits }) => ({
        slug,
        name,
        code,
        school,
        credits,
      })),
      true,
    );
    const fresh = new Set(added.map((c) => c.slug));
    const rows = source.flatMap((c) =>
      fresh.has(c.slug) ? semesterRows(c.slug, c.semesters) : [],
    );
    if (rows.length) await tx.insert(courseSemesters).values(rows);
    // Preserve existing course links and curated semesters on subsequent runs.
    const all = [...catalog, ...commonOrigins];
    for (let i = 0; i < all.length; i += 500)
      await insertOfferings(tx, all.slice(i, i + 500), true);
    await tx
      .insert(aliases)
      .values(
        source.flatMap((c) =>
          c.aliases.map((alias) => ({ courseSlug: c.slug, alias })),
        ),
      )
      .onConflictDoNothing();
  });
}
seed().finally(() => db.$client.end());
