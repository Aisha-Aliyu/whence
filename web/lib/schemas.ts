import { z } from "zod";

/** Everything users send is checked here, at the boundary. */
export const Id = z.uuid();

export const Credentials = z.strictObject({
  email: z.email().max(254),
  password: z.string().min(8).max(72),
});

export const WorkspaceName = z.strictObject({
  name: z.string().trim().min(1).max(100),
});

export const Question = z.strictObject({
  question: z.string().trim().min(3).max(1000),
});

/** File types the API accepts. It checks the content too. */
export const UPLOAD_TYPES = /\.(pdf|md|markdown|txt)$/i;
/** Vercel stops request bodies at 4.5 MB, so uploads stay under 4 MB. */
export const MAX_UPLOAD_BYTES = 4_000_000;
