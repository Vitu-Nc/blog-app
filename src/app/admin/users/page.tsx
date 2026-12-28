import type { Metadata } from "next";
import { desc, eq, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { posts, users } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-auth";
import { disableUser, enableUser } from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Manage users",
  robots: { index: false, follow: false },
};

type AdminUsersPageProps = {
  searchParams: Promise<{ error?: string }>;
};

function getErrorMessage(error?: string) {
  if (error === "self") return "You cannot disable your own account.";
  if (error === "last-admin") {
    return "The last active admin cannot be disabled.";
  }
  return null;
}

export default async function AdminUsersPage({
  searchParams,
}: AdminUsersPageProps) {
  const admin = await requireAdmin();
  if (!admin) notFound();

  const [{ error }, rows] = await Promise.all([
    searchParams,
    getDb()
      .select({
        id: users.id,
        displayName: users.displayName,
        email: users.email,
        role: users.role,
        status: users.status,
        createdAt: users.createdAt,
        postCount: sql<number>`count(${posts.id})::int`,
      })
      .from(users)
      .leftJoin(posts, eq(posts.authorId, users.id))
      .groupBy(users.id)
      .orderBy(desc(users.createdAt)),
  ]);
  const errorMessage = getErrorMessage(error);

  return (
    <main
      id="main-content"
      className="mx-auto w-full max-w-4xl flex-1 px-5 py-10 sm:px-8 sm:py-16"
    >
      <header className="border-border border-b pb-6">
        <h1 className="text-fg font-serif text-4xl">Manage users</h1>
        <p className="text-muted mt-3">
          Disable or re-enable accounts and review their post totals.
        </p>
      </header>

      {errorMessage && (
        <p role="alert" className="text-fg mt-5 rounded-md border p-4">
          {errorMessage}
        </p>
      )}

      <ul className="divide-border divide-y">
        {rows.map((user) => (
          <li key={user.id} className="py-6">
            <article className="min-w-0">
              <h2 className="text-fg font-serif text-2xl break-words">
                {user.displayName}
              </h2>
              <dl className="text-muted mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-fg font-medium">Email</dt>
                  <dd className="mt-1 break-all">{user.email}</dd>
                </div>
                <div>
                  <dt className="text-fg font-medium">Role</dt>
                  <dd className="mt-1 capitalize">{user.role}</dd>
                </div>
                <div>
                  <dt className="text-fg font-medium">Status</dt>
                  <dd className="mt-1 capitalize">{user.status}</dd>
                </div>
                <div>
                  <dt className="text-fg font-medium">Posts</dt>
                  <dd className="mt-1">{user.postCount}</dd>
                </div>
                <div>
                  <dt className="text-fg font-medium">Created</dt>
                  <dd className="mt-1">
                    {user.createdAt.toLocaleDateString("en-US", {
                      dateStyle: "medium",
                      timeZone: "UTC",
                    })}{" "}
                    UTC
                  </dd>
                </div>
              </dl>
              <form
                action={user.status === "active" ? disableUser : enableUser}
              >
                <input type="hidden" name="userId" value={user.id} />
                <button
                  type="submit"
                  className="border-border mt-5 inline-flex min-h-12 min-w-32 items-center justify-center rounded-md border px-5 py-3 font-medium"
                >
                  {user.status === "active" ? "Disable" : "Re-enable"}
                  <span className="sr-only"> {user.displayName}</span>
                </button>
              </form>
            </article>
          </li>
        ))}
      </ul>
    </main>
  );
}
