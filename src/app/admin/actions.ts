"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { canEditPost, requireUser } from "@/lib/admin-auth";
import { getSlugConflictState } from "@/lib/post-action-errors";
import { isValidPostId } from "@/lib/post-id";
import {
  createAutosaveInsertValues,
  createAutosaveUpdateValues,
  createDraftAutosaveFormData,
  getAutosavePublishedState,
  getAutosavePostGuardState,
  getAutosaveSlugConflictState,
  getAutosaveValidationState,
} from "@/lib/post-autosave";
import { getFirstPublishedAt } from "@/lib/post-publication";
import { isPostSlugLocked } from "@/lib/post-slug-lock";
import {
  getPostFieldErrors,
  validatePostForm,
  type PostActionState,
  type PostFormInput,
} from "@/lib/post-validation";

function fieldErrors(
  parsedIssues: Parameters<typeof getPostFieldErrors>[0],
): PostActionState {
  return {
    fieldErrors: getPostFieldErrors(parsedIssues),
    message: "Please correct the highlighted fields.",
  };
}

function publicationDate(input: PostFormInput, now: Date): Date | null {
  if (input.intent === "draft") {
    return null;
  }

  return input.intent === "publish" ? now : new Date(input.publishedAt);
}

function revalidatePostPaths(...slugs: string[]) {
  revalidatePath("/", "page");
  for (const slug of new Set(slugs)) {
    revalidatePath(`/blog/${encodeURIComponent(slug)}`);
  }
  revalidatePath("/sitemap.xml");
  revalidatePath("/feed.xml");
  revalidatePath("/admin");
}

export async function createPost(
  _previousState: PostActionState,
  formData: FormData,
): Promise<PostActionState> {
  const user = await requireUser();
  const parsed = validatePostForm(formData);

  if (!parsed.success) {
    return fieldErrors(parsed.error.issues);
  }

  const now = new Date();
  const publishedAt = publicationDate(parsed.data, now);
  let post: typeof posts.$inferSelect;

  try {
    [post] = await getDb()
      .insert(posts)
      .values({
        title: parsed.data.title,
        slug: parsed.data.slug,
        excerpt: parsed.data.excerpt,
        content: parsed.data.content,
        authorId: user.id,
        firstPublishedAt: getFirstPublishedAt(null, null, publishedAt),
        publishedAt,
        updatedAt: now,
      })
      .returning();
  } catch (error) {
    const slugConflict = getSlugConflictState(error);
    if (slugConflict) return slugConflict;
    throw error;
  }

  revalidatePostPaths(post.slug);
  redirect(`/admin/${post.id}`);
}

export async function autosavePost(postId: string | null, formData: FormData) {
  const user = await requireUser();
  if (postId !== null && !isValidPostId(postId)) {
    notFound();
  }

  const [loadedPost] = postId
    ? await getDb().select().from(posts).where(eq(posts.id, postId)).limit(1)
    : [null];
  const post = loadedPost ?? null;
  if (postId !== null) {
    const rejection = getAutosavePostGuardState(post, canEditPost(user, post));
    if (rejection) return rejection;
  }

  const parsed = validatePostForm(createDraftAutosaveFormData(formData));
  if (!parsed.success) {
    return getAutosaveValidationState(
      getPostFieldErrors(parsed.error.issues),
      "Please correct the highlighted fields before autosaving.",
    );
  }

  const { title, slug, excerpt, content } = parsed.data;
  const now = new Date();

  try {
    if (post) {
      const [updatedPost] = await getDb()
        .update(posts)
        .set(createAutosaveUpdateValues({ title, slug, excerpt, content }, now))
        .where(and(eq(posts.id, post.id), isNull(posts.publishedAt)))
        .returning({ id: posts.id, updatedAt: posts.updatedAt });

      if (!updatedPost) {
        const [latestPost] = await getDb()
          .select()
          .from(posts)
          .where(eq(posts.id, post.id))
          .limit(1);
        const latestRejection = getAutosavePostGuardState(
          latestPost ?? null,
          canEditPost(user, latestPost ?? null),
        );
        return latestRejection ?? getAutosavePublishedState(post.id);
      }

      revalidatePath("/admin");
      return {
        status: "saved" as const,
        postId: updatedPost.id,
        savedAt: updatedPost.updatedAt.toISOString(),
        fieldErrors: {},
        message: null,
      };
    }

    const [createdPost] = await getDb()
      .insert(posts)
      .values(
        createAutosaveInsertValues(
          { title, slug, excerpt, content },
          user.id,
          now,
        ),
      )
      .returning({ id: posts.id, updatedAt: posts.updatedAt });

    revalidatePath("/admin");
    return {
      status: "saved" as const,
      postId: createdPost.id,
      savedAt: createdPost.updatedAt.toISOString(),
      fieldErrors: {},
      message: null,
    };
  } catch (error) {
    const conflict = getAutosaveSlugConflictState(getSlugConflictState(error));
    if (conflict) return conflict;
    throw error;
  }
}

export async function updatePost(
  postId: string,
  _previousState: PostActionState,
  formData: FormData,
): Promise<PostActionState> {
  const user = await requireUser();
  if (!isValidPostId(postId)) {
    notFound();
  }

  const [post] = await getDb()
    .select()
    .from(posts)
    .where(eq(posts.id, postId))
    .limit(1);

  if (!post || !canEditPost(user, post)) {
    return {
      fieldErrors: {},
      message: "Post not found or you are not allowed to edit it.",
    };
  }

  if (isPostSlugLocked(post.firstPublishedAt, post.publishedAt)) {
    formData.set("slug", post.slug);
  }

  const parsed = validatePostForm(formData);
  if (!parsed.success) {
    return fieldErrors(parsed.error.issues);
  }

  const now = new Date();
  const publishedAt = publicationDate(parsed.data, now);
  const firstPublishedAt = getFirstPublishedAt(
    post.firstPublishedAt,
    post.publishedAt,
    publishedAt,
  );
  let updatedPost: typeof posts.$inferSelect;

  try {
    [updatedPost] = await getDb()
      .update(posts)
      .set({
        title: parsed.data.title,
        slug: parsed.data.slug,
        excerpt: parsed.data.excerpt,
        content: parsed.data.content,
        firstPublishedAt,
        publishedAt,
        updatedAt: now,
      })
      .where(eq(posts.id, post.id))
      .returning();
  } catch (error) {
    const slugConflict = getSlugConflictState(error);
    if (slugConflict) return slugConflict;
    throw error;
  }

  revalidatePostPaths(post.slug, updatedPost.slug);
  redirect(`/admin/${updatedPost.id}`);
}

export async function deletePost(
  postId: string,
  formData: FormData,
): Promise<never> {
  const user = await requireUser();
  if (!isValidPostId(postId)) {
    notFound();
  }

  const [post] = await getDb()
    .select()
    .from(posts)
    .where(eq(posts.id, postId))
    .limit(1);

  if (!post || !canEditPost(user, post)) {
    notFound();
  }
  if (
    !z
      .object({ confirmDelete: z.literal("delete") })
      .safeParse({ confirmDelete: formData.get("confirmDelete") }).success
  ) {
    notFound();
  }

  await getDb().delete(posts).where(eq(posts.id, post.id));
  revalidatePostPaths(post.slug);
  redirect("/admin");
}
