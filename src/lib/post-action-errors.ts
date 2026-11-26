import type { PostActionState } from "./post-validation";

const MAX_ERROR_CAUSE_DEPTH = 10;

export function getSlugConflictState(error: unknown): PostActionState | null {
  let currentError = error;

  for (let depth = 0; depth <= MAX_ERROR_CAUSE_DEPTH; depth += 1) {
    if (typeof currentError !== "object" || currentError === null) {
      return null;
    }

    if (
      "code" in currentError &&
      currentError.code === "23505" &&
      "constraint_name" in currentError &&
      currentError.constraint_name === "posts_slug_unique"
    ) {
      return {
        fieldErrors: { slug: ["That slug is already in use."] },
        message: "Please choose a different slug.",
      };
    }

    currentError = "cause" in currentError ? currentError.cause : undefined;
  }

  return null;
}
