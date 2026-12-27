import type { z } from "zod";
import type { uploadSchema } from "./document.schema";
export type UploadInput = z.infer<typeof uploadSchema>;
export type UploadMetadata = Omit<
  z.input<typeof uploadSchema>,
  "filename" | "sizeBytes" | "copyright"
> & { copyright: boolean };
