import { member, version } from "@/modules/user/user.service";
import { session } from "@/modules/auth/auth.service";
import { Failure } from "@/lib/server/http";
import { rate } from "@/lib/server/rate-limit";
import {
  put,
  putObject,
  copyAndCheck,
  copyObjectAndCheck,
  download,
  remove,
} from "@/lib/server/storage";
import * as repository from "./document.repository";
import { uploadSchema } from "./document.schema";
function evidenceMeta(filename: string) {
  const ext = filename.split(".").pop()!.toLowerCase();
  if (ext === "pdf") return { format: "pdf", mime: "application/pdf" };
  if (ext === "png") return { format: "png", mime: "image/png" };
  if (ext === "webp") return { format: "webp", mime: "image/webp" };
  return { format: "jpeg", mime: "image/jpeg" };
}
export async function beginUpload(req: Request) {
  const owner = await member(req);
  const {
    filename,
    tags: input,
    copyright,
    evidence,
    ...data
  } = uploadSchema.parse(await req.json());
  await rate("upload", owner.id, 10);

  if (!copyright || !(await repository.courseExists(data.courseSlug)))
    throw new Failure(400, "COURSE");
  const extension = filename.split(".").pop()!.toLowerCase();
  const format =
    extension === "pdf" ? "pdf" : extension === "md" ? "markdown" : "code";
  const mime = format === "pdf" ? "application/pdf" : "text/plain";
  const id = crypto.randomUUID();
  const url = await put(id, mime, data.sizeBytes);
  const ev = evidence ? evidenceMeta(evidence.filename) : null;
  const evidenceUrl =
    evidence && ev
      ? await putObject("tmp/evidence/" + id, ev.mime, evidence.sizeBytes)
      : undefined;

  const names = [...new Set(input.map((t) => t.toLowerCase()))].sort();
  await repository.insertUpload(
    {
      ...data,
      id,
      extension,
      format,
      mime,
      uploaderId: owner.id,
      evidenceSizeBytes: evidence?.sizeBytes ?? null,
      evidenceFormat: ev?.format ?? null,
    },
    names,
  );
  return {
    id,
    url,
    mime,
    ...(evidenceUrl && ev ? { evidenceUrl, evidenceMime: ev.mime } : {}),
    status: "uploading",
  };
}
export async function confirm(req: Request, id: string) {
  const owner = await member(req);
  const doc = await repository.findUpload(id, owner.id);
  if (!doc) throw new Failure(404, "UPLOAD");
  // Concurrent confirmations never overwrite each other's validated copy.
  const key = "documents/" + id + "/" + crypto.randomUUID();
  const hasEvidence = !!(doc.evidenceSizeBytes && doc.evidenceFormat);
  const evidenceKey = hasEvidence
    ? "evidence/" + id + "/" + crypto.randomUUID()
    : null;
  try {
    const checked = await copyAndCheck(id, key, doc.sizeBytes, doc.format);
    if (evidenceKey && doc.evidenceSizeBytes && doc.evidenceFormat) {
      await copyObjectAndCheck(
        "tmp/evidence/" + id,
        evidenceKey,
        doc.evidenceSizeBytes,
        doc.evidenceFormat,
      );
    }

    if (
      !(await repository.confirmUpload(
        id,
        owner.id,
        key,
        version,
        checked?.fileHash ?? null,
        evidenceKey,
      ))
    )
      throw new Failure(409, "ALREADY_CONFIRMED");
  } catch (err) {
    await remove(key).catch(() => {});
    if (evidenceKey) await remove(evidenceKey).catch(() => {});
    throw err;
  }
  await remove("tmp/" + id).catch(() => {});
  if (hasEvidence) await remove("tmp/evidence/" + id).catch(() => {});

  return { id, status: "pending" };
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
  for (const { id, evidenceFormat } of batch) {
    await remove("tmp/" + id);
    if (evidenceFormat) await remove("tmp/evidence/" + id);
    await repository.deleteExpired(id);
  }
  return { cleaned: batch.length };
}
export async function cleanupRejected() {
  const batch = await repository.expiredRejected();
  for (const { id, objectKey, permissionEvidenceKey } of batch) {
    if (objectKey) await remove(objectKey);
    if (permissionEvidenceKey) await remove(permissionEvidenceKey);
    await repository.clearRejectedFiles(id);
  }
  return { rejectedCleaned: batch.length };
}
