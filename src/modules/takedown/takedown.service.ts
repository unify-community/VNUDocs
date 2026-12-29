import { z } from "zod";
import { member } from "@/modules/user/user.service";
import { rate } from "@/lib/server/rate-limit";
import { Failure } from "@/lib/server/http";
import * as repo from "./takedown.repository";
import {
  takedownSubmitSchema,
  takedownActionSchema,
  takedownListSchema,
  counterNoticeSchema,
} from "./takedown.schema";

export async function submitTakedown(req: Request) {
  const ip = process.env.VERCEL
    ? req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()
    : null;
  await rate("takedown", "ip:" + (ip || "local"), 10);
  const input = takedownSubmitSchema.parse(await req.json());
  const requester = {
    name: input.requester?.name ?? null,
    address: input.requester?.address ?? null,
    email: input.requester?.email ?? null,
    phone: input.requester?.phone ?? null,
    idNumber: input.requester?.idNumber ?? null,
    authorization: input.requester?.authorization ?? null,
  };
  return repo.createTakedown({
    documentId: input.documentId,
    track: input.track,
    requesterType: input.requesterType,
    requester,
    reason: input.reason,
    evidence: input.evidence,
  });
}

export async function adminListTakedowns(req: Request) {
  await member(req, "admin");
  const { id, status, track, limit, offset } = takedownListSchema.parse(
    Object.fromEntries(new URL(req.url).searchParams),
  );
  return repo.listTakedowns({ id, status, track }, limit, offset);
}

export async function adminActTakedown(req: Request, id: string) {
  const admin = await member(req, "admin");
  const { action, resolutionNote, notified } = takedownActionSchema.parse(
    await req.json(),
  );
  return repo.applyTakedownAction(
    id,
    admin.id,
    action,
    resolutionNote,
    notified,
  );
}

export async function myDisputes(req: Request) {
  const actor = await member(req, "profile");
  const { limit, offset } = z
    .object({
      limit: z.coerce.number().int().min(1).max(100).default(20),
      offset: z.coerce.number().int().min(0).max(100000).default(0),
    })
    .parse(Object.fromEntries(new URL(req.url).searchParams));
  return repo.listDisputesForUser(actor.id, limit, offset);
}

export async function getMyDispute(req: Request, id: string) {
  const actor = await member(req, "profile");
  const row = await repo.findDisputeForUser(id, actor.id);
  if (!row) throw new Failure(404, "DISPUTE");
  return row;
}

export async function counterDispute(req: Request, id: string) {
  const actor = await member(req, "profile");
  const { party, statement, evidence } = counterNoticeSchema.parse(
    await req.json(),
  );
  return repo.submitCounterNotice(id, actor.id, {
    party: {
      name: party.name,
      address: party.address,
      email: party.email,
      phone: party.phone,
      idNumber: party.idNumber,
      authorization: party.authorization ?? null,
    },
    statement,
    evidence,
    submittedAt: new Date().toISOString(),
  });
}
