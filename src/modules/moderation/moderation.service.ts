import { member } from "@/modules/user/user.service";
import { Failure } from "@/lib/server/http";
import { markAdmin, noteAdmin } from "@/lib/server/security-log";
import { purgeRemoved } from "@/modules/document/document.service";
import { withSchool } from "@/modules/document/document.view";
import {
  decide,
  markRemoved,
  pendingQueue,
  restoreHidden,
} from "./moderation.repository";
import { pendingSchema, reviewSchema } from "./moderation.schema";
export async function listPending(req: Request) {
  await member(req, "admin");
  const { id, limit, offset, status } = pendingSchema.parse(
    Object.fromEntries(new URL(req.url).searchParams),
  );
  return (await pendingQueue(id, limit, offset, status)).map(withSchool);
}
export async function restore(req: Request, id: string) {
  await member(req, "admin");
  const doc = await restoreHidden(id);
  if (!doc) throw new Failure(409, "REVIEW_CONFLICT");
  return doc;
}
export async function review(req: Request, id: string) {
  const admin = await member(req, "admin");
  const input = reviewSchema.parse(await req.json());
  const doc = await decide(id, admin.id, input);
  if (!doc) throw new Failure(409, "REVIEW_CONFLICT");
  noteAdmin(req, input.status);
  return doc;
}
export async function removeDocument(req: Request, id: string) {
  const actor = await member(req);
  if (actor.role === "admin") markAdmin(req, actor.id);
  if (
    !(await markRemoved(id, actor.role === "admin" ? null : actor.id, actor.id))
  )
    throw new Failure(404, "DOCUMENT");
  await purgeRemoved(id);
}
