import type { PostActionState } from "./post-validation";

export function getSlugConflictState(error: unknown): PostActionState | null {
  if (
    typeof error !== "object" ||
    error === null ||
    !("code" in error) ||
    !("constraint_name" in error) ||
    error.code !== "23505" ||
    error.constraint_name !== "posts_slug_unique"
  ) {
    return null;
  }

  return {
    fieldErrors: { slug: ["That slug is already in use."] },
    message: "Please choose a different slug.",
  };
}
