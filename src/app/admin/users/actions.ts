"use server";

import { and, count, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/db";
import { posts, users } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-auth";
import { getDisableUserDenial } from "@/lib/moderation";
import { isValidPostId } from "@/lib/post-id";

function revalidateUserPosts(authorSlug: string, postSlugs: string[]) {
  revalidatePath("/", "page");
  revalidatePath("/sitemap.xml");
  revalidatePath("/feed.xml");
  revalidatePath(`/authors/${encodeURIComponent(authorSlug)}`);
  for (const slug of postSlugs) {
    revalidatePath(`/blog/${encodeURIComponent(slug)}`);
  }
  revalidatePath("/admin/users");
}

export async function disableUser(formData: FormData) {
  const actor = await requireAdmin();
  if (!actor) notFound();

  const userId = String(formData.get("userId") ?? "");
  if (!isValidPostId(userId)) notFound();

  const db = getDb();
  const outcome = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(823345)`);
    const [target] = await tx
      .select({
        id: users.id,
        role: users.role,
        status: users.status,
        slug: users.slug,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!target) return { kind: "missing" as const };

    const [admins] = await tx
      .select({ value: count() })
      .from(users)
      .where(and(eq(users.role, "admin"), eq(users.status, "active")));
    const denial = getDisableUserDenial({
      actorId: actor.id,
      targetId: target.id,
      targetRole: target.role,
      targetStatus: target.status,
      activeAdminCount: admins.value,
    });
    if (denial) return { kind: "denied" as const, denial };

    if (target.status === "active") {
      await tx
        .update(users)
        .set({ status: "disabled", updatedAt: new Date() })
        .where(eq(users.id, target.id));
    }

    const affectedPosts = await tx
      .select({ slug: posts.slug })
      .from(posts)
      .where(eq(posts.authorId, target.id));

    return {
      kind: "updated" as const,
      authorSlug: target.slug,
      postSlugs: affectedPosts.map((post) => post.slug),
    };
  });

  if (outcome.kind === "missing") notFound();
  if (outcome.kind === "denied") {
    if (outcome.denial === "self-disable") {
      redirect("/admin/users?error=self");
    }
    redirect("/admin/users?error=last-admin");
  }

  revalidateUserPosts(outcome.authorSlug, outcome.postSlugs);
  redirect("/admin/users");
}

export async function enableUser(formData: FormData) {
  const actor = await requireAdmin();
  if (!actor) notFound();

  const userId = String(formData.get("userId") ?? "");
  if (!isValidPostId(userId)) notFound();

  const db = getDb();
  const result = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(823345)`);
    const [target] = await tx
      .select({ id: users.id, slug: users.slug })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!target) return null;

    await tx
      .update(users)
      .set({ status: "active", updatedAt: new Date() })
      .where(eq(users.id, target.id));
    const affectedPosts = await tx
      .select({ slug: posts.slug })
      .from(posts)
      .where(eq(posts.authorId, target.id));
    return {
      authorSlug: target.slug,
      postSlugs: affectedPosts.map((post) => post.slug),
    };
  });

  if (!result) notFound();
  revalidateUserPosts(result.authorSlug, result.postSlugs);
  redirect("/admin/users");
}
