import { describe, expect, it, vi } from "vitest";
import { createSyncedStore } from "./synced-store";

/** Yêu cầu do bài test tự quyết định lúc nào xong. */
function createSender() {
  const sent: { value: number; done: () => void; fail: () => void }[] = [];
  const send = (value: number) =>
    new Promise<void>((resolve, reject) => {
      sent.push({
        value,
        done: resolve,
        fail: () => reject(new Error("lỗi mạng")),
      });
    });
  return { sent, send };
}

describe("đổi ngay rồi mới gửi", () => {
  it("hiện lựa chọn mới trước khi máy chủ trả lời", async () => {
    const store = createSyncedStore<number>();
    const { sent, send } = createSender();
    store.startLoad("a")(0);
    const change = store.change("a", 1, send);
    expect(store.get("a")).toBe(1);
    sent[0].done();
    await change;
    expect(store.get("a")).toBe(1);
  });

  it("lỗi thì trả lại như cũ và ném lỗi ra", async () => {
    const store = createSyncedStore<number>();
    const { sent, send } = createSender();
    store.startLoad("a")(-1);
    const change = store.change("a", 1, send);
    sent[0].fail();
    await expect(change).rejects.toThrow("lỗi mạng");
    expect(store.get("a")).toBe(-1);
  });

  it("bấm nhanh nhiều lần thì gửi lần lượt và ra lựa chọn cuối", async () => {
    const store = createSyncedStore<number>();
    const { sent, send } = createSender();
    store.startLoad("a")(0);
    const change = store.change("a", 1, send);
    await store.change("a", 0, send);
    await store.change("a", -1, send);
    expect(sent.map(({ value }) => value)).toEqual([1]);
    sent[0].done();
    await vi.waitFor(() => expect(sent).toHaveLength(2));
    expect(sent[1].value).toBe(-1);
    sent[1].fail();
    await expect(change).rejects.toThrow();
    // Lần đầu đã được nhận nên trả về lựa chọn đó.
    expect(store.get("a")).toBe(1);
  });

  it("kết quả đọc về muộn không đè lên lựa chọn vừa bấm", async () => {
    const store = createSyncedStore<number>();
    store.startLoad("a")(0);
    const finishLoad = store.startLoad("a");
    await store.change("a", 1, async () => undefined);
    finishLoad(0);
    expect(store.get("a")).toBe(1);
  });
});
