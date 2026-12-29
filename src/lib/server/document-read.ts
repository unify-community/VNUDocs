import { Failure } from "./http";
import { getPgError } from "./pg-error";

// Limit queued work as well as connections per function instance.
const waiting: Array<() => void> = [];
let active = 0;
export async function documentRead<T>(
  stage: "counter" | "search",
  run: () => Promise<T>,
) {
  if (active < 4) active++;
  else {
    if (waiting.length >= 64) throw new Failure(503, "BUSY");
    await new Promise<void>((resolve) => waiting.push(resolve));
  }
  try {
    for (let attempt = 0; ; attempt++) {
      try {
        return await run();
      } catch (err) {
        if (err instanceof Failure) throw err;
        const code = getPgError(err)?.code;
        const transient =
          code === "53200" ||
          code === "53300" ||
          code === "40001" ||
          (code === "08P01" &&
            err instanceof Error &&
            err.cause instanceof Error &&
            /server login has been failing/i.test(err.cause.message)) ||
          (!code &&
            err instanceof Error &&
            err.cause instanceof Error &&
            /fetch failed|connection|network|timeout|socket|error connecting/i.test(
              err.cause.message,
            ));
        console.error("documents", stage, code ?? "unknown", {
          attempt,
          transient,
        });
        if (!transient) throw err;
        if (attempt === 1) throw new Failure(503, "BUSY");
        // A lost acknowledgement may conservatively count one read twice.
        await new Promise((resolve) =>
          setTimeout(resolve, 150 + Math.random() * 250),
        );
      }
    }
  } finally {
    const next = waiting.shift();
    if (next) next();
    else active--;
  }
}
