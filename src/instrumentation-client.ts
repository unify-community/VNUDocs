import * as Sentry from "@sentry/nextjs";
import { monitoring } from "./lib/sentry";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
if (dsn) Sentry.init({ ...monitoring, dsn });
