import { courses as source } from "../lib/data/courses";
import { db } from "./index";
import { courses, schools, categories, aliases } from "./schema";
async function seed() {
  await db.transaction(async (tx) => {
    await tx
      .insert(schools)
      .values(["UET", "HUS", "USSH", "OTHER"].map((code) => ({ code })))
      .onConflictDoNothing();
    await tx
      .insert(categories)
      .values(["exam", "slide", "lab", "note"].map((type) => ({ type })))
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
