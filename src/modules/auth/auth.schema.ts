import { z } from "zod";
export const identitySchema = z.object({
  email: z.email(),
  verified: z.literal(true),
});
