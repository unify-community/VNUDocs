import rows from "./catalog.json";
import { toCourseSlug } from "../lib/data/courses";

export const catalog = rows.map(({ school, code, name, credits }) => ({
  school,
  code,
  name,
  credits,
  slug: toCourseSlug(school === "UET" ? code : school + "-" + code),
}));
