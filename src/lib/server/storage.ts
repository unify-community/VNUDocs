import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  CopyObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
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
export async function put(id: string, mime: string, size: number) {
  const url = await getSignedUrl(
    r2(),
    new PutObjectCommand({
      Bucket,
      Key: "tmp/" + id,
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
export async function remove(Key: string) {
  await r2().send(new DeleteObjectCommand({ Bucket, Key }));
}
export function download(Key: string, name: string) {
  return getSignedUrl(
    r2(),
    new GetObjectCommand({
      Bucket,
      Key,
      ResponseContentType: "application/octet-stream",
      ResponseContentDisposition: 'attachment; filename="' + name + '"',
    }),
    { expiresIn: 60 },
  );
}
export async function copyAndCheck(
  id: string,
  Key: string,
  size: number,
  format: string,
) {
  const head = await r2().send(
    new HeadObjectCommand({ Bucket, Key: "tmp/" + id }),
  );
  if (head.ContentLength !== size) throw new Failure(400, "SIZE");
  await r2().send(
    new CopyObjectCommand({
      Bucket,
      Key,
      CopySource: Bucket + "/tmp/" + id,
      CopySourceIfMatch: head.ETag,
    }),
  );
  const result = await r2().send(new GetObjectCommand({ Bucket, Key }));
  if (!result.Body || result.ContentLength !== size)
    throw new Failure(400, "SIZE");
  const bytes = await result.Body.transformToByteArray();
  if (bytes.length !== size) throw new Failure(400, "SIZE");
  if (format === "pdf") {
    if (Buffer.from(bytes.subarray(0, 5)).toString() !== "%PDF-")
      throw new Failure(415, "PDF");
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
