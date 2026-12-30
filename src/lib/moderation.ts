import { createHash } from "node:crypto";
import { z } from "zod";

const reportPostSlugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const POST_CREATIONS_PER_USER_PER_DAY = 10;
export const REPORTS_PER_IP_PER_DAY = 30;
export const REPORTS_PER_POST_PER_IP_PER_DAY = 5;

export const reportFormSchema = z.object({
  reason: z.enum(["spam", "harassment", "hate", "misinformation", "other"], {
    error: "Choose a report reason.",
  }),
  details: z
    .string()
    .trim()
    .max(1000, "Details must be 1,000 characters or fewer.")
    .default(""),
  reporterEmail: z
    .union([z.literal(""), z.string().trim().email("Enter a valid email.")])
    .optional()
    .transform((value) => value || null),
});

export type ReportFormInput = z.infer<typeof reportFormSchema>;

export type ReportFieldErrors = Partial<
  Record<"reason" | "details" | "reporterEmail", string[]>
>;

export function validateReportForm(formData: FormData) {
  return reportFormSchema.safeParse({
    reason: formData.get("reason"),
    details: formData.get("details") ?? "",
    reporterEmail: formData.get("reporterEmail") ?? "",
  });
}

export function isValidReportPostSlug(slug: string): boolean {
  return reportPostSlugSchema.safeParse(slug).success;
}

export function getReportFieldErrors(issues: z.ZodIssue[]): ReportFieldErrors {
  const fieldErrors: ReportFieldErrors = {};

  for (const issue of issues) {
    const field = issue.path[0];
    if (
      field === "reason" ||
      field === "details" ||
      field === "reporterEmail"
    ) {
      fieldErrors[field] = [...(fieldErrors[field] ?? []), issue.message];
    }
  }

  return fieldErrors;
}

export type DisableUserContext = {
  actorId: string;
  targetId: string;
  targetRole: "admin" | "author";
  targetStatus: "active" | "disabled";
  activeAdminCount: number;
};

export type DisableUserDenial = "self-disable" | "last-active-admin" | null;

export function getDisableUserDenial(
  context: DisableUserContext,
): DisableUserDenial {
  if (context.actorId === context.targetId) return "self-disable";

  if (
    context.targetRole === "admin" &&
    context.targetStatus === "active" &&
    context.activeAdminCount <= 1
  ) {
    return "last-active-admin";
  }

  return null;
}

export function isRateLimitReached(count: number, limit: number): boolean {
  return count >= limit;
}

export function getReportRateLimitReason(
  reportsFromIpToday: number,
  reportsForPostFromIpToday: number,
): "ip" | "post-ip" | null {
  if (isRateLimitReached(reportsFromIpToday, REPORTS_PER_IP_PER_DAY)) {
    return "ip";
  }

  if (
    isRateLimitReached(
      reportsForPostFromIpToday,
      REPORTS_PER_POST_PER_IP_PER_DAY,
    )
  ) {
    return "post-ip";
  }

  return null;
}

export function isPublicPostAuthorVisible(
  authorStatus: "active" | "disabled" | null,
): boolean {
  return authorStatus !== "disabled";
}

export function hashReporterIp(ip: string, salt: string): string {
  if (!ip.trim()) {
    throw new Error("Cannot hash an empty reporter IP address.");
  }
  if (!salt.trim()) {
    throw new Error("REPORT_IP_SALT must be configured to accept reports.");
  }

  return createHash("sha256").update(`${salt}:${ip.trim()}`).digest("hex");
}

export function getClientIpFromHeaders(headers: Headers): string | null {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwardedFor = headers.get("x-forwarded-for");
  const firstForwardedIp = forwardedFor?.split(",")[0]?.trim();
  return firstForwardedIp || null;
}
