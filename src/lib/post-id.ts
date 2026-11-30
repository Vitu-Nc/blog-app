import { z } from "zod";

const postIdSchema = z.uuid();

export function isValidPostId(id: string): boolean {
  return postIdSchema.safeParse(id).success;
}
