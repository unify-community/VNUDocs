import { NotFound, S3Client } from "@aws-sdk/client-s3";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { takeUploads } from "./take-uploads";
import { signTicket } from "./upload-ticket";

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const store = new Map<string, Uint8Array>();
let isDown = false;

/** Kho trong bộ nhớ, để chạy đúng phần kiểm tra tệp thật. */
async function send(command: {
  constructor: { name: string };
  input: { Key: string; CopySource?: string };
}) {
  if (isDown) throw new Error("R2 không trả lời");
  const { Key, CopySource } = command.input;
  if (command.constructor.name === "DeleteObjectCommand") {
    store.delete(Key);
    return {};
  }
  const source = CopySource?.replace(/^[^/]*\//, "") ?? Key;
  const bytes = store.get(source);
  if (!bytes) throw new NotFound({ message: "missing", $metadata: {} });
  if (CopySource) store.set(Key, bytes);
  return {
    ContentLength: bytes.length,
    Body: { transformToByteArray: async () => bytes },
  };
}

const toTicket = (token: string) =>
  signTicket("feedback", {
    userId: "an",
    token,
    format: "png",
    mime: "image/png",
    ext: "png",
    sizeBytes: png.length,
  });
const take = (...tickets: string[]) =>
  takeUploads({
    purpose: "feedback",
    folder: "feedback",
    userId: "an",
    items: tickets.map((ticket) => ({ ticket, alt: "" })),
    assertRoom: async () => {},
  });

beforeEach(() => {
  vi.stubEnv("BETTER_AUTH_SECRET", "test-secret");
  vi.stubEnv("R2_ACCOUNT_ID", "test");
  vi.stubEnv("R2_ACCESS_KEY_ID", "test");
  vi.stubEnv("R2_SECRET_ACCESS_KEY", "test");
  vi.spyOn(S3Client.prototype, "send").mockImplementation(send as never);
  isDown = false;
  store.clear();
  store.set("tmp/feedback/an/mot", png);
  store.set("tmp/feedback/an/hai", png);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

it("mỗi tệp trong kho đều thuộc một mục được trả về", async () => {
  const taken = await take(toTicket("mot"), toTicket("hai"));
  expect([...store.keys()].toSorted()).toEqual(
    taken.map(({ key }) => key).toSorted(),
  );
});

it("từ chối vé lặp trước khi chép, kể cả hai vé ký riêng cho một tệp", async () => {
  const now = Date.now();
  const first = toTicket("mot");
  vi.spyOn(Date, "now").mockReturnValue(now + 1000);
  const second = toTicket("mot");
  expect(second).not.toBe(first);
  for (const tickets of [
    [first, first],
    [first, second],
  ])
    await expect(take(...tickets)).rejects.toMatchObject({
      status: 400,
      message: "INVALID_INPUT",
    });
  expect([...store.keys()]).toEqual([
    "tmp/feedback/an/mot",
    "tmp/feedback/an/hai",
  ]);
});

it("chưa tải tệp lên thì báo 409 và không để lại tệp nào", async () => {
  await expect(
    take(toTicket("mot"), toTicket("chua-tai")),
  ).rejects.toMatchObject({ status: 409, message: "UPLOAD_MISSING" });
  expect([...store.keys()]).toEqual(["tmp/feedback/an/hai"]);
});

it("kho hỏng thì vẫn là lỗi máy chủ, không đổ cho người gửi", async () => {
  isDown = true;
  await expect(take(toTicket("mot"))).rejects.toThrow("R2 không trả lời");
});
