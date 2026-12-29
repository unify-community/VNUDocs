import { expect, it, vi } from "vitest";
import { documentRead } from "./document-read";
import { Failure } from "./http";

it("retries memory pressure once and releases the slot", async () => {
  const pressure = Object.assign(new Error(), { code: "53200" });
  const run = vi.fn().mockRejectedValueOnce(pressure).mockResolvedValue(42);
  await expect(documentRead("search", run)).resolves.toBe(42);
  expect(run).toHaveBeenCalledTimes(2);
});

it("does not retry a rate limit", async () => {
  const denied = new Failure(429, "RATE_LIMIT");
  const run = vi.fn().mockRejectedValue(denied);
  await expect(documentRead("counter", run)).rejects.toBe(denied);
  expect(run).toHaveBeenCalledTimes(1);
});

it("bounds simultaneous document queries without dropping queued reads", async () => {
  let active = 0;
  let peak = 0;
  const tasks = Array.from({ length: 20 }, (_, i) =>
    documentRead("search", async () => {
      peak = Math.max(peak, ++active);
      await Promise.resolve();
      active--;
      return i;
    }),
  );
  expect(await Promise.all(tasks)).toHaveLength(20);
  expect(peak).toBe(4);
});
