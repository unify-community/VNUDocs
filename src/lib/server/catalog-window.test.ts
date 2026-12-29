import { it, expect, vi, afterEach } from "vitest";
import { catalogWindow } from "./catalog-window";
afterEach(() => {
  vi.useRealTimers();
});
it("coalesces pending reads and expires or clears the result", async () => {
  vi.useFakeTimers();
  const cache = catalogWindow<number>(2, 10000);
  const load = vi.fn(async () => 1);
  await Promise.all(Array.from({ length: 100 }, () => cache.get("a", load)));
  expect(load).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(10001);
  await cache.get("a", load);
  cache.clear();
  await cache.get("a", load);
  expect(load).toHaveBeenCalledTimes(3);
});
it("does not keep failures or exceed its entry limit", async () => {
  const cache = catalogWindow<number>(1, 1000);
  await expect(
    cache.get("a", async () => {
      throw Error("failed");
    }),
  ).rejects.toThrow("failed");
  expect(await cache.get("a", async () => 2)).toBe(2);
  await cache.get("b", async () => 3);
  expect(await cache.get("a", async () => 4)).toBe(4);
});
