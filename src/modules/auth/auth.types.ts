import type { z } from "zod";
import type { identitySchema } from "./auth.schema";
export type VerifiedIdentity = z.infer<typeof identitySchema>;
