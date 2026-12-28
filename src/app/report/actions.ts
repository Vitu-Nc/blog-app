"use server";

import { and, count, eq, gte, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { postReports } from "@/db/schema";
import { getPublishedPostBySlug } from "@/lib/posts";
import {
  getClientIpFromHeaders,
  getReportFieldErrors,
  getReportRateLimitReason,
  hashReporterIp,
  isValidReportPostSlug,
  validateReportForm,
  type ReportFieldErrors,
} from "@/lib/moderation";

export type ReportActionState = {
  fieldErrors: ReportFieldErrors;
  message: string | null;
  success: boolean;
};

const DAY_IN_MS = 24 * 60 * 60 * 1000;

function getReportIpSalt(): string {
  const salt = process.env.REPORT_IP_SALT;
  if (!salt?.trim()) {
    throw new Error("REPORT_IP_SALT is required to accept post reports.");
  }
  return salt;
}

export async function submitPostReport(
  slug: string,
  _previousState: ReportActionState,
  formData: FormData,
): Promise<ReportActionState> {
  if (!isValidReportPostSlug(slug)) notFound();

  const post = await getPublishedPostBySlug(slug);
  if (!post) notFound();

  const parsed = validateReportForm(formData);
  if (!parsed.success) {
    return {
      fieldErrors: getReportFieldErrors(parsed.error.issues),
      message: "Please correct the highlighted fields.",
      success: false,
    };
  }

  const requestHeaders = await headers();
  const ip = getClientIpFromHeaders(requestHeaders);
  if (!ip) {
    return {
      fieldErrors: {},
      message: "We could not verify your connection. Please try again later.",
      success: false,
    };
  }

  const reporterIpHash = hashReporterIp(ip, getReportIpSalt());
  const now = new Date();
  const cutoff = new Date(now.getTime() - DAY_IN_MS);

  const outcome = await getDb().transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${reporterIpHash}))`,
    );

    const [ipCount] = await tx
      .select({ value: count() })
      .from(postReports)
      .where(
        and(
          eq(postReports.reporterIpHash, reporterIpHash),
          gte(postReports.createdAt, cutoff),
        ),
      );
    const [postIpCount] = await tx
      .select({ value: count() })
      .from(postReports)
      .where(
        and(
          eq(postReports.postId, post.id),
          eq(postReports.reporterIpHash, reporterIpHash),
          gte(postReports.createdAt, cutoff),
        ),
      );
    const reason = getReportRateLimitReason(ipCount.value, postIpCount.value);
    if (reason) return reason;

    await tx.insert(postReports).values({
      postId: post.id,
      reason: parsed.data.reason,
      details: parsed.data.details,
      reporterEmail: parsed.data.reporterEmail,
      reporterIpHash,
    });
    return null;
  });

  if (outcome) {
    return {
      fieldErrors: {},
      message:
        outcome === "ip"
          ? "You have reached the daily report limit."
          : "You have reached the daily report limit for this post.",
      success: false,
    };
  }

  revalidatePath("/admin/reports");
  return {
    fieldErrors: {},
    message: "Thank you. Your report has been submitted for review.",
    success: true,
  };
}
