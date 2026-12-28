import type { db } from "./index";
import { schoolCourses, courseDefinitions } from "./schema";
import shared from "./shared.json";

type Offering = {
  slug: string;
  code: string;
  name: string;
  school: string;
  credits: number;
};
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export const commonOrigins = shared
  .filter((r) => r.scope === "VNU_COMMON")
  .map(({ code, name, credits }) => ({
    slug: "vnu-" + code.toLowerCase(),
    code,
    name,
    credits,
    school: "VNU",
  }));

// Only the curated seed may assign existing definitions across schools.
export async function insertOfferings(
  tx: Tx,
  rows: Offering[],
  reviewed = false,
) {
  const definitions = new Map<string, typeof courseDefinitions.$inferInsert>();
  const offerings = rows.map(({ name, slug, code, school, credits }) => {
    const row = { slug, code, school, credits };
    const match =
      reviewed &&
      shared.find(
        (r) =>
          r.code === row.code &&
          (r.schools.includes(row.school) ||
            (row.school === "VNU" && r.scope === "VNU_COMMON")),
      );
    const namespace = match ? match.scope : "local:" + row.school;
    definitions.set(JSON.stringify([row.code, namespace]), {
      code: row.code,
      namespace,
      name: match ? match.name : name,
    });
    return { ...row, namespace };
  });
  await tx
    .insert(courseDefinitions)
    .values([...definitions.values()])
    .onConflictDoNothing();
  return tx
    .insert(schoolCourses)
    .values(offerings)
    .onConflictDoNothing()
    .returning({ slug: schoolCourses.slug });
}
