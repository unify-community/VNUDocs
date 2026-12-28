import { z } from "zod";
import { member, version } from "@/modules/user/user.service";
import { session } from "@/modules/auth/auth.service";
import { Failure } from "@/lib/server/http";
import { rate } from "@/lib/server/rate-limit";
import { put, copyAndCheck, download, remove } from "@/lib/server/storage";
import { getStoredFormat } from "@/lib/upload-files";
import * as repository from "./document.repository";
import { uploadSchema, resubmitSchema } from "./document.schema";
export async function beginUpload(req: Request) {
  const owner = await member(req);
  const {
    filename,
    tags: input,
    copyright,
    ...data
  } = uploadSchema.parse(await req.json());
  await rate("upload", owner.id, 10);

  if (!copyright || !(await repository.courseExists(data.courseSlug)))
    throw new Failure(400, "COURSE");
  const extension = filename.split(".").pop()!.toLowerCase();
  const format = getStoredFormat(filename);
  if (format === null) throw new Failure(400, "FILE_TYPE");
  const mime = format === "pdf" ? "application/pdf" : "text/plain";
  const id = crypto.randomUUID();
  const url = await put(id, mime, data.sizeBytes);

  const names = [...new Set(input.map((t) => t.toLowerCase()))].sort();
  const storageWarning = await repository.insertUpload(
    { ...data, id, extension, format, mime, uploaderId: owner.id },
    names,
  );
  return { id, url, mime, status: "uploading", storageWarning };
}
export async function confirm(req: Request, id: string) {
  const owner = await member(req);
  const doc = await repository.findUpload(id, owner.id);
  if (!doc) throw new Failure(404, "UPLOAD");
  // Concurrent confirmations never overwrite each other's validated copy.
  const key = "documents/" + id + "/" + crypto.randomUUID();
  let duplicateWarning = false;
  try {
    const checked = await copyAndCheck(id, key, doc.sizeBytes, doc.format);
    const fileHash = checked?.fileHash ?? null;

    if (
      !(await repository.confirmUpload(id, owner.id, key, version, fileHash))
    )
      throw new Failure(409, "ALREADY_CONFIRMED");
    if (fileHash) {
      duplicateWarning = !!(await repository.findDuplicateHash(id, fileHash));
    }
  } catch (err) {
    await remove(key).catch(() => {});
    throw err;
  }
  await remove("tmp/" + id).catch(() => {});

  return { id, status: "pending", ...(duplicateWarning ? { duplicateWarning: true } : {}) };
}
export async function listMyDocuments(req: Request) {
  const actor = await member(req, "profile");
  const { status, limit, offset } = z
    .object({
      status: z
        .enum([
          "uploading",
          "pending",
          "published",
          "rejected",
          "hidden",
          "removed",
        ])
        .optional(),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      offset: z.coerce.number().int().min(0).max(100000).default(0),
    })
    .parse(Object.fromEntries(new URL(req.url).searchParams));
  return repository.myDocuments(actor.id, status, limit, offset);
}
export async function resubmit(req: Request, id: string) {
  const actor = await member(req);
  const { copyright, tags: input, ...data } = resubmitSchema.parse(
    await req.json(),
  );
  if (!copyright || !(await repository.courseExists(data.courseSlug)))
    throw new Failure(400, "COURSE");
  const names = [...new Set(input.map((t) => t.toLowerCase()))].sort();
  const updated = await repository.resubmitDocument(
    id,
    actor.id,
    data,
    names,
    version,
  );
  if (!updated) throw new Failure(409, "RESUBMIT_CONFLICT");
  return updated;
}
export async function getDownload(req: Request, id: string) {
  const doc = await repository.findDownload(id);
  if (!doc?.objectKey) throw new Failure(404, "DOCUMENT");
  if (doc.status === "pending") await member(req, "admin");
  const uid = await session(req);
  const ip = process.env.VERCEL
    ? req.headers.get("x-vercel-forwarded-for")?.split(",")[0]
    : null;
  await rate("download", uid ? "user:" + uid : "ip:" + (ip ?? "local"), 60);
  if (doc.status === "published") await repository.incrementDownload(id);

  return {
    url: await download(doc.objectKey, id + "." + doc.extension),
    expiresIn: 60,
  };
}
export async function cleanupUploads() {
  const batch = await repository.expiredUploads();
  let cleaned = 0;
  let failed = 0;
  for (const { id } of batch) {
    try {
      await remove("tmp/" + id);
      await repository.deleteExpired(id);
      cleaned += 1;
    } catch (err) {
      failed += 1;
      console.error(
        "cleanupUploads error",
        err instanceof Error ? err.name : "unknown",
      );
    }
  }
  return { cleaned, ...(failed ? { failed } : {}) };
}
export async function cleanupRejected() {
  const batch = await repository.expiredRejected();
  let rejectedCleaned = 0;
  let rejectedFailed = 0;
  for (const { id, objectKey } of batch) {
    try {
      if (objectKey) await remove(objectKey);
      await repository.clearRejectedFiles(id);
      rejectedCleaned += 1;
    } catch (err) {
      rejectedFailed += 1;
      console.error(
        "cleanupRejected error",
        err instanceof Error ? err.name : "unknown",
      );
    }
  }
  return { rejectedCleaned, ...(rejectedFailed ? { rejectedFailed } : {}) };
}
