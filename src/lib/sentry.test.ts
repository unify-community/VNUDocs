import { expect, it } from "vitest";
import { scrubError } from "./sentry";

it("retains stack locations without request, identity or raw error data", () => {
  const secret = "private@example.org";
  const result = scrubError({
    type: undefined,
    user: { email: secret, ip_address: "192.0.2.10" },
    request: { headers: { cookie: secret }, data: secret },
    extra: { secret },
    breadcrumbs: [{ message: secret }],
    exception: {
      values: [
        {
          type: "TypeError",
          value: secret,
          stacktrace: {
            frames: [
              {
                filename: "https://example.org/app.js?token=" + secret,
                lineno: 42,
                vars: { secret },
              },
            ],
          },
        },
      ],
    },
  });
  expect(result?.exception?.values?.[0].stacktrace?.frames?.[0]).toMatchObject({
    filename: "app.js",
    lineno: 42,
  });
  expect(JSON.stringify(result)).not.toMatch(
    /private|192\.0|cookie|token|example\.org/,
  );
});

it("drops free-form messages", () => {
  expect(scrubError({ type: undefined, message: "sensitive" })).toBeNull();
});
