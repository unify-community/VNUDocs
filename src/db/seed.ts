import { semesterRows } from "./projections";
import { courseSemesters } from "./schema";
import { eq } from "drizzle-orm";
import { courses as source } from "../lib/data/courses";
import { schoolNames, schools as schoolCodes } from "../lib/labels";
import { db } from "./index";
import { courses, schools, categories, aliases } from "./schema";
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
    const added = await tx
      .insert(courses)
      .values(
        source.map(({ code, slug, name, school, credits }) => ({
          code,
          slug,
          name,
          school,
          credits,
        })),
      )
      .onConflictDoNothing()
      .returning({ slug: courses.slug });
    const fresh = new Set(added.map((c) => c.slug));
    const rows = source.flatMap((c) =>
      fresh.has(c.slug) ? semesterRows(c.slug, c.semesters) : [],
    );
    if (rows.length) await tx.insert(courseSemesters).values(rows);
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
