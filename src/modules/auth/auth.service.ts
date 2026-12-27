import { betterAuth } from "better-auth";
import { authAdapter } from "./auth.repository";
import { identitySchema } from "./auth.schema";
import type { VerifiedIdentity } from "./auth.types";

function matchesDomain({ email }: VerifiedIdentity) {
  const domains = (process.env.ALLOWED_EMAIL_DOMAINS ?? "vnu.edu.vn")
    .toLowerCase()
    .split(",")
    .map((s) => s.trim());

  return domains.includes(email.toLowerCase().split("@")[1]);
}
export function allowed(email: string, verified: boolean) {
  const result = identitySchema.safeParse({ email, verified });
  return result.success && matchesDomain(result.data);
}
function createAuth() {
  return betterAuth({
    baseURL: process.env.BETTER_AUTH_URL,
    database: authAdapter(),
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        mapProfileToUser(profile) {
          if (!allowed(profile.email, profile.email_verified))
            throw new Error("Verified university email required");
          return { image: undefined };
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (data) =>
            allowed(data.email, data.emailVerified) ? { data } : false,
        },
      },
    },
  });
}
let instance: ReturnType<typeof createAuth>;
export function auth() {
  return (instance ??= createAuth());
}
export async function session(req: Request) {
  if (!req.headers.has("cookie")) return null;
  const data = await auth().api.getSession({ headers: req.headers });
  return data && allowed(data.user.email, data.user.emailVerified)
    ? data.user.id
    : null;
}
