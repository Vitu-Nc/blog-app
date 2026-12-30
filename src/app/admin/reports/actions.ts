"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/db";
import { postReports } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-auth";
import { isValidPostId } from "@/lib/post-id";

export async function resolvePostReport(formData: FormData) {
  const admin = await requireAdmin();
  if (!admin) notFound();

  const reportId = String(formData.get("reportId") ?? "");
  if (!isValidPostId(reportId)) notFound();

  const [report] = await getDb()
    .update(postReports)
    .set({ status: "resolved" })
    .where(and(eq(postReports.id, reportId), eq(postReports.status, "open")))
    .returning({ id: postReports.id });

  if (!report) notFound();
  revalidatePath("/admin/reports");
  redirect("/admin/reports");
}
