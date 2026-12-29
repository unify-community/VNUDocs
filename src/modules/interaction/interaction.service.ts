import { z } from "zod";
import { member } from "@/modules/user/user.service";
import { rate } from "@/lib/server/rate-limit";
import { Failure } from "@/lib/server/http";
import { withSchool } from "@/modules/document/document.view";
import * as repo from "./interaction.repository";

export const page = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
});
const ballot = z.strictObject({
  value: z.union([z.literal(1), z.literal(-1)]),
});
async function writer(req: Request) {
  const { id } = await member(req);
  await rate("interactions", id, 60);
  return id;
}
export async function change(
  req: Request,
  id: string,
  kind: "vote" | "bookmark",
) {
  const actor = await writer(req);
  const add = req.method === "PUT";
  await repo.changeDocument(
    actor,
    id,
    kind === "vote"
      ? { kind, value: add ? ballot.parse(await req.json()).value : null }
      : { kind, value: add },
  );
}
export async function requestCourse(req: Request, slug: string) {
  const changed = await repo.changeRequest(
    await writer(req),
    z.string().trim().min(1).max(100).parse(slug),
    req.method === "PUT",
  );
  return changed.length > 0;
}
export async function list(req: Request, kind: "bookmarks" | "requests") {
  const { id } = await member(req, "reader");
  const { limit, offset } = page.parse(
    Object.fromEntries(new URL(req.url).searchParams),
  );
  return kind === "bookmarks"
    ? (await repo.saved(id, limit, offset)).map(withSchool)
    : repo.myRequests(id, limit, offset);
}
export async function state(req: Request, id: string) {
  const actor = await member(req);
  const [row] = await repo.myInteraction(actor.id, id);
  if (!row) throw new Failure(404, "DOCUMENT");
  return row;
}
