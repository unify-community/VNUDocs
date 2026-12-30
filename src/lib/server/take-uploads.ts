import type { StoredMedia } from "@/db/schema";
import { Failure } from "./http";
import { copyObjectAndCheck, remove } from "./storage";
import { readTicket, type TicketPurpose } from "./upload-ticket";

export const toSourceKey = (
  purpose: TicketPurpose,
  userId: string,
  token: string,
) => `tmp/${purpose}/${userId}/${token}`;

export const dropObjects = (items: readonly Pick<StoredMedia, "key">[]) =>
  Promise.allSettled(items.map(({ key }) => remove(key)));

/** Xóa tệp trước khi bỏ mục giữ nó: kho lỗi thì mục còn đó để xóa lại. */
export const removeObjects = (items: readonly Pick<StoredMedia, "key">[]) =>
  Promise.all(items.map(({ key }) => remove(key)));

/**
 * Chép các tệp vừa tải sang chỗ chính thức sau khi đã kiểm tra nội dung. Hỏng
 * một tệp thì bỏ hết, không để lại tệp không thuộc mục nào.
 */
export async function takeUploads({
  purpose,
  folder,
  userId,
  items,
  assertRoom,
}: {
  purpose: TicketPurpose;
  folder: string;
  userId: string;
  items: readonly { ticket: string; alt: string }[];
  assertRoom: (sizeBytes: number) => Promise<void>;
}) {
  const tickets = items.map(({ ticket, alt }) => ({
    ...readTicket(purpose, ticket, userId),
    alt,
  }));
  // Một vé dùng hai lần sẽ chép ra tệp không mục nào giữ, nên từ chối trước khi chép.
  if (new Set(tickets.map(({ token }) => token)).size !== tickets.length)
    throw new Failure(400, "INVALID_INPUT");
  await assertRoom(tickets.reduce((sum, { sizeBytes }) => sum + sizeBytes, 0));
  const taken = new Map<string, StoredMedia>();
  try {
    // Lần lượt từng tệp, vì mỗi tệp được đọc trọn vào bộ nhớ để kiểm tra.
    for (const { token, ext, format, sizeBytes, alt } of tickets) {
      const id = crypto.randomUUID();
      const key = `${folder}/${id}.${ext}`;
      taken.set(token, { id, key, bytes: sizeBytes, alt });
      await copyObjectAndCheck(
        toSourceKey(purpose, userId, token),
        key,
        sizeBytes,
        format,
      );
    }
  } catch (error) {
    await dropObjects([...taken.values()]);
    throw error;
  } finally {
    await dropObjects(
      tickets.map(({ token }) => ({
        key: toSourceKey(purpose, userId, token),
      })),
    );
  }
  return [...taken.values()];
}
