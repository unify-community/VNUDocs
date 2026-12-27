import type { ErrorEvent } from "@sentry/nextjs";

// Construct a fresh event. Request bodies, cookies, SQL, URLs and even
// exception messages may contain identity data or signed download links.
export function scrubError(event: ErrorEvent): ErrorEvent | null {
  const values = event.exception?.values;
  if (!values?.length) return null;
  return {
    type: undefined,
    event_id: event.event_id,
    timestamp: event.timestamp,
    environment: process.env.NODE_ENV,
    level: "error",
    exception: {
      values: values.map(({ type, stacktrace }) => ({
        type: /^(Type|Range|Syntax|Reference|URI|Eval|Aggregate)?Error$/.test(
          type ?? "",
        )
          ? type
          : "Error",
        value: "VNUDocs application error",
        stacktrace: {
          frames: stacktrace?.frames?.map(
            ({ filename, lineno, colno, in_app }) => {
              const file = filename?.split(/[?#]/)[0].split(/[\\/]/).pop();
              return {
                filename:
                  file && /^[\w.-]{1,100}\.[cm]?[jt]sx?$/.test(file)
                    ? file
                    : "unknown",
                lineno,
                colno,
                in_app,
              };
            },
          ),
        },
      })),
    },
  };
}

export const monitoring = {
  sendDefaultPii: false,
  sendClientReports: false,
  maxBreadcrumbs: 0,
  beforeSend: scrubError,
  tracesSampleRate: undefined,
  tracesSampler: undefined,
  enableLogs: false,
};
