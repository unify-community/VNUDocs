import type { z } from "zod";
import type { searchSchema } from "./search.schema";
export type SearchQuery = z.infer<typeof searchSchema>;
