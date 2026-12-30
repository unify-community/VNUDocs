import { Failure } from "./http";

export async function verifyHuman(
  req: Request,
  action: "upload" | "report" | "takedown" | "download" | "feedback",
) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  const site = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  if (!secret && !site && process.env.VERCEL_ENV !== "production") return;
  if (!secret || !site || !process.env.BETTER_AUTH_URL)
    throw new Failure(503, "HUMAN_UNAVAILABLE");
  const token = req.headers.get("x-turnstile-token");
  if (!token) throw new Failure(403, "HUMAN_REQUIRED");
  if (token.length > 2048) throw new Failure(403, "HUMAN_INVALID");
  const hostname = new URL(process.env.BETTER_AUTH_URL).hostname;
  let result;
  try {
    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({ secret, response: token }),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!response.ok) throw new Error();
    result = await response.json();
  } catch {
    throw new Failure(503, "HUMAN_UNAVAILABLE");
  }
  if (
    result?.success !== true ||
    result.action !== action ||
    result.hostname !== hostname
  )
    throw new Failure(403, "HUMAN_INVALID");
}
