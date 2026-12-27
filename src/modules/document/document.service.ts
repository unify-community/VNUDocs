import { member, version } from "@/modules/user/user.service";
import { session } from "@/modules/auth/auth.service";
import { Failure } from "@/lib/server/http";
import { rate } from "@/lib/server/rate-limit";
import { put, copyAndCheck, download, remove } from "@/lib/server/storage";
import * as repository from "./document.repository";
import { uploadSchema } from "./document.schema";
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
  const format =
    extension === "pdf" ? "pdf" : extension === "md" ? "markdown" : "code";
  const mime = format === "pdf" ? "application/pdf" : "text/plain";
  const id = crypto.randomUUID();
  const url = await put(id, mime, data.sizeBytes);

  const names = [...new Set(input.map((t) => t.toLowerCase()))].sort();
  await repository.insertUpload(
    { ...data, id, extension, format, mime, uploaderId: owner.id },
    names,
  );
  return { id, url, mime, status: "uploading" };
}
export async function confirm(req: Request, id: string) {
  const owner = await member(req);
  const doc = await repository.findUpload(id, owner.id);
  if (!doc) throw new Failure(404, "UPLOAD");
  // Concurrent confirmations never overwrite each other's validated copy.
  const key = "documents/" + id + "/" + crypto.randomUUID();
  try {
    const checked = await copyAndCheck(id, key, doc.sizeBytes, doc.format);

    if (
      !(await repository.confirmUpload(
        id,
        owner.id,
        key,
        version,
        checked?.fileHash ?? null,
      ))
    )
      throw new Failure(409, "ALREADY_CONFIRMED");
  } catch (err) {
    await remove(key).catch(() => {});
    throw err;
  }
  await remove("tmp/" + id).catch(() => {});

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
  for (const { id } of batch) {
    await remove("tmp/" + id);
    await repository.deleteExpired(id);
  }
  return { cleaned: batch.length };
}
export async function cleanupRejected() {
  const batch = await repository.expiredRejected();
  for (const { id, objectKey } of batch) {
    if (objectKey) await remove(objectKey);
    await repository.clearRejectedFiles(id);
  }
  return { rejectedCleaned: batch.length };
}
