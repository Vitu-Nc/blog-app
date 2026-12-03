import type { PostActionState, PostFormInput } from "./post-validation";

type AutosavePost = {
  id: string;
  publishedAt: Date | null;
};

type AutosaveFields = Pick<
  PostFormInput,
  "title" | "slug" | "excerpt" | "content"
>;

export type AutosaveActionState = PostActionState & {
  status: "saved" | "error";
  postId: string | null;
  savedAt: string | null;
};

export function shouldSkipAutosaveForTitle(title: string): boolean {
  return title.trim().length === 0;
}

export function getAutosavePostGuardState(
  post: AutosavePost | null,
  canEdit: boolean,
): AutosaveActionState | null {
  if (!post || !canEdit) {
    return {
      status: "error",
      postId: null,
      savedAt: null,
      fieldErrors: {},
      message: "Post not found or you are not allowed to edit it.",
    };
  }

  if (post.publishedAt !== null) {
    return getAutosavePublishedState(post.id);
  }

  return null;
}

export function getAutosavePublishedState(postId: string): AutosaveActionState {
  return {
    status: "error",
    postId,
    savedAt: null,
    fieldErrors: {},
    message: "Autosave is only available for draft posts.",
  };
}

export function getAutosaveValidationState(
  fieldErrors: PostActionState["fieldErrors"],
  message: string,
): AutosaveActionState {
  return {
    status: "error",
    postId: null,
    savedAt: null,
    fieldErrors,
    message,
  };
}

export function getAutosaveSlugConflictState(
  conflict: PostActionState | null,
): AutosaveActionState | null {
  if (!conflict) return null;

  return {
    status: "error",
    postId: null,
    savedAt: null,
    ...conflict,
  };
}

export function createDraftAutosaveFormData(formData: FormData): FormData {
  const draftFormData = new FormData();

  for (const field of ["title", "slug", "excerpt", "content"] as const) {
    const value = formData.get(field);
    if (typeof value === "string") {
      draftFormData.set(field, value);
    }
  }

  draftFormData.set("intent", "draft");
  draftFormData.set("publishedAt", "");
  return draftFormData;
}

export function createAutosaveInsertValues(
  fields: AutosaveFields,
  authorId: string,
  now: Date,
) {
  return {
    ...fields,
    authorId,
    publishedAt: null,
    firstPublishedAt: null,
    updatedAt: now,
  };
}

export function createAutosaveUpdateValues(fields: AutosaveFields, now: Date) {
  return {
    ...fields,
    updatedAt: now,
  };
}

export function createSingleFlight<T>() {
  let inFlight: Promise<T> | null = null;

  return {
    run(operation: () => Promise<T>): Promise<T> {
      if (inFlight) return inFlight;

      const current = Promise.resolve().then(operation);
      inFlight = current;
      const clear = () => {
        if (inFlight === current) inFlight = null;
      };
      void current.then(clear, clear);
      return current;
    },
    isRunning() {
      return inFlight !== null;
    },
  };
}
