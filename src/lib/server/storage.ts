import { createHash } from "node:crypto";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  CopyObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  NotFound,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Failure } from "./http";
const Bucket = process.env.R2_BUCKET_NAME!;
let client: S3Client;
function r2() {
  return (client ??= new S3Client({
    region: "auto",
    endpoint:
      "https://" + process.env.R2_ACCOUNT_ID + ".r2.cloudflarestorage.com",
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
    requestChecksumCalculation: "WHEN_REQUIRED",
  }));
}
export async function putObject(Key: string, mime: string, size: number) {
  const url = await getSignedUrl(
    r2(),
    new PutObjectCommand({
      Bucket,
      Key,
      ContentType: mime,
      ContentLength: size,
    }),
    {
      expiresIn: 300,
      signableHeaders: new Set(["content-type", "content-length"]),
    },
  );
  const signed = new URL(url).searchParams
    .get("X-Amz-SignedHeaders")
    ?.split(";");
  if (!signed?.includes("content-type") || !signed.includes("content-length"))
    throw new Failure(500, "UNSIGNED_HEADERS");
  return url;
}
export function put(id: string, mime: string, size: number) {
  return putObject("tmp/" + id, mime, size);
}
export async function remove(Key: string) {
  await r2().send(new DeleteObjectCommand({ Bucket, Key }));
}
export function download(Key: string, name: string) {
  return getSignedUrl(
    r2(),
    new GetObjectCommand({
      Bucket,
      Key,
      ResponseCacheControl: "private, no-store",
      ResponseContentType: "application/octet-stream",
      ResponseContentDisposition: 'attachment; filename="' + name + '"',
    }),
    { expiresIn: 60 },
  );
}
export function inlineImage(
  Key: string,
  mime: "image/jpeg" | "image/png" | "image/webp",
) {
  return inline(Key, mime, 300);
}
/** Video xem lâu và tua được, nên địa chỉ phải sống lâu hơn ảnh. */
export function inlineMedia(Key: string, mime: string) {
  return inline(Key, mime, mime.startsWith("video/") ? 3600 : 300);
}
/** Tệp tài liệu để trình xem đọc. */
export function inlineFile(Key: string, mime: string) {
  return inline(Key, mime, 60);
}
function inline(Key: string, mime: string, expiresIn: number) {
  return getSignedUrl(
    r2(),
    new GetObjectCommand({
      Bucket,
      Key,
      ResponseCacheControl: "private, no-store",
      ResponseContentType: mime,
      ResponseContentDisposition: "inline",
    }),
    { expiresIn },
  );
}
function verifyBytes(bytes: Uint8Array, format: string) {
  if (format === "pdf") {
    if (Buffer.from(bytes.subarray(0, 5)).toString() !== "%PDF-")
      throw new Failure(415, "PDF");
  } else if (format === "png") {
    const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    if (bytes.length < sig.length || sig.some((b, i) => bytes[i] !== b))
      throw new Failure(415, "IMAGE");
  } else if (format === "jpeg") {
    if (
      bytes.length < 3 ||
      bytes[0] !== 0xff ||
      bytes[1] !== 0xd8 ||
      bytes[2] !== 0xff
    )
      throw new Failure(415, "IMAGE");
  } else if (format === "webp") {
    if (
      bytes.length < 12 ||
      Buffer.from(bytes.subarray(0, 4)).toString() !== "RIFF" ||
      Buffer.from(bytes.subarray(8, 12)).toString() !== "WEBP"
    )
      throw new Failure(415, "IMAGE");
  } else if (format === "mp4") {
    if (Buffer.from(bytes.subarray(4, 8)).toString() !== "ftyp")
      throw new Failure(415, "VIDEO");
  } else if (format === "webm") {
    if ([0x1a, 0x45, 0xdf, 0xa3].some((b, i) => bytes[i] !== b))
      throw new Failure(415, "VIDEO");
  } else {
    try {
      if (
        new TextDecoder("utf-8", { fatal: true }).decode(bytes).includes("\0")
      )
        throw new Error();
    } catch {
      throw new Failure(415, "UTF8");
    }
  }
}
export async function copyObjectAndCheck(
  sourceKey: string,
  Key: string,
  size: number,
  format: string,
) {
  const head = await r2()
    .send(new HeadObjectCommand({ Bucket, Key: sourceKey }))
    .catch((error: unknown) => {
      // Xác nhận khi chưa tải tệp lên là lỗi của người gọi, không phải của kho.
      if (error instanceof NotFound) throw new Failure(409, "UPLOAD_MISSING");
      throw error;
    });
  if (head.ContentLength !== size) throw new Failure(400, "SIZE");
  await r2().send(
    new CopyObjectCommand({
      Bucket,
      Key,
      CopySource: Bucket + "/" + sourceKey,
      CopySourceIfMatch: head.ETag,
    }),
  );
  const result = await r2().send(new GetObjectCommand({ Bucket, Key }));
  if (!result.Body || result.ContentLength !== size)
    throw new Failure(400, "SIZE");
  const bytes = await result.Body.transformToByteArray();
  if (bytes.length !== size) throw new Failure(400, "SIZE");
  verifyBytes(bytes, format);
  return {
    fileHash: createHash("sha256").update(bytes).digest("hex"),
  };
}
export function copyAndCheck(
  id: string,
  Key: string,
  size: number,
  format: string,
) {
  return copyObjectAndCheck("tmp/" + id, Key, size, format);
}
