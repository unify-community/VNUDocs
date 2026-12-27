import { courses as source } from "../lib/data/courses";
import { db } from "./index";
import { courses, schools, categories, aliases } from "./schema";
async function seed() {
  await db.transaction(async (tx) => {
    await tx
      .insert(schools)
      .values([
        { code: "UET", name: "Trường Đại học Công nghệ" },
        { code: "HUS", name: "Trường Đại học Khoa học Tự nhiên" },
        { code: "USSH", name: "Trường Đại học Khoa học Xã hội và Nhân văn" },
        { code: "OTHER", name: "Trường khác thuộc ĐHQGHN" },
      ])
      .onConflictDoNothing();
    await tx
      .insert(categories)
      .values([
        { type: "exam", label: "Đề thi", requiresEvidence: true },
        { type: "slide", label: "Slide bài giảng", requiresEvidence: true },
        { type: "lab", label: "Bài tập / Lab", requiresEvidence: false },
        { type: "note", label: "Ghi chú / Tóm tắt", requiresEvidence: false },
      ])
      .onConflictDoNothing();
    await tx
      .insert(courses)
      .values(
        source.map(({ code, slug, name, school, credits, semesters }) => ({
          code,
          slug,
          name,
          school,
          credits,
          semesters: [...semesters],
        })),
      )
      .onConflictDoNothing();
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
