import * as Sentry from "@sentry/nextjs";
import { monitoring } from "./lib/sentry";

export function register() {
  const dsn = process.env.SENTRY_DSN;
  if (dsn) Sentry.init({ ...monitoring, dsn });
}

export const onRequestError = Sentry.captureRequestError;
