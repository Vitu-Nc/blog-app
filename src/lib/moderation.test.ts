import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getClientIpFromHeaders,
  getDisableUserDenial,
  getReportFieldErrors,
  getReportRateLimitReason,
  hashReporterIp,
  isValidReportPostSlug,
  isPublicPostAuthorVisible,
  isRateLimitReached,
  validateReportForm,
} from "./moderation";

describe("moderation helpers", () => {
  it("prevents self-disable and disabling the last active admin", () => {
    assert.equal(
      getDisableUserDenial({
        actorId: "admin-1",
        targetId: "admin-1",
        targetRole: "admin",
        targetStatus: "active",
        activeAdminCount: 2,
      }),
      "self-disable",
    );
    assert.equal(
      getDisableUserDenial({
        actorId: "admin-1",
        targetId: "admin-2",
        targetRole: "admin",
        targetStatus: "active",
        activeAdminCount: 1,
      }),
      "last-active-admin",
    );
    assert.equal(
      getDisableUserDenial({
        actorId: "admin-1",
        targetId: "author-1",
        targetRole: "author",
        targetStatus: "active",
        activeAdminCount: 1,
      }),
      null,
    );
  });

  it("detects limits at and above the configured count", () => {
    assert.equal(isRateLimitReached(9, 10), false);
    assert.equal(isRateLimitReached(10, 10), true);
    assert.equal(isRateLimitReached(11, 10), true);
    assert.equal(getReportRateLimitReason(30, 0), "ip");
    assert.equal(getReportRateLimitReason(3, 5), "post-ip");
    assert.equal(getReportRateLimitReason(3, 4), null);
  });

  it("validates and trims report fields with length limits", () => {
    const formData = new FormData();
    formData.set("reason", "spam");
    formData.set("details", "  suspicious link  ");
    formData.set("reporterEmail", "  reader@example.com ");

    const parsed = validateReportForm(formData);
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.details, "suspicious link");
      assert.equal(parsed.data.reporterEmail, "reader@example.com");
    }

    formData.set("details", "x".repeat(1001));
    assert.equal(validateReportForm(formData).success, false);

    formData.set("details", "");
    formData.set("reporterEmail", "not-an-email");
    const invalid = validateReportForm(formData);
    assert.equal(invalid.success, false);
    if (!invalid.success) {
      assert.deepEqual(getReportFieldErrors(invalid.error.issues), {
        reporterEmail: ["Enter a valid email."],
      });
    }
  });

  it("accepts only normalized post slugs for report routes", () => {
    assert.equal(isValidReportPostSlug("safe-post-1"), true);
    assert.equal(isValidReportPostSlug("Bad/slug"), false);
    assert.equal(isValidReportPostSlug(""), false);
  });

  it("hashes IPs deterministically with salt and never returns raw IP", () => {
    const ip = "203.0.113.8";
    const hash = hashReporterIp(ip, "test-salt");

    assert.equal(hashReporterIp(ip, "test-salt"), hash);
    assert.notEqual(hashReporterIp(ip, "different-salt"), hash);
    assert.notEqual(hash, ip);
    assert.match(hash, /^[a-f0-9]{64}$/);
    assert.throws(() => hashReporterIp(ip, ""), /REPORT_IP_SALT/);
  });

  it("keeps null-author posts visible but hides disabled-author posts", () => {
    assert.equal(isPublicPostAuthorVisible(null), true);
    assert.equal(isPublicPostAuthorVisible("active"), true);
    assert.equal(isPublicPostAuthorVisible("disabled"), false);
  });

  it("uses the first forwarded address only when real-ip is unavailable", () => {
    const headers = new Headers({
      "x-forwarded-for": "203.0.113.8, 10.0.0.2",
    });
    assert.equal(getClientIpFromHeaders(headers), "203.0.113.8");
    headers.set("x-real-ip", "198.51.100.4");
    assert.equal(getClientIpFromHeaders(headers), "198.51.100.4");
    assert.equal(getClientIpFromHeaders(new Headers()), null);
  });
});
