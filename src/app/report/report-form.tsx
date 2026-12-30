"use client";

import { useActionState } from "react";
import { submitPostReport, type ReportActionState } from "@/app/report/actions";

type ReportFormProps = {
  slug: string;
};

const reasons = [
  ["spam", "Spam"],
  ["harassment", "Harassment or bullying"],
  ["hate", "Hateful content"],
  ["misinformation", "Misleading information"],
  ["other", "Other"],
] as const;

const initialReportActionState: ReportActionState = {
  fieldErrors: {},
  message: null,
  success: false,
};

export function ReportForm({ slug }: ReportFormProps) {
  const action = submitPostReport.bind(null, slug);
  const [state, formAction, pending] = useActionState(
    action,
    initialReportActionState,
  );

  return (
    <form action={formAction} className="mt-8 grid gap-6">
      {state.message && (
        <p
          aria-live="polite"
          role={state.success ? "status" : "alert"}
          className="text-fg rounded-md border p-4"
        >
          {state.message}
        </p>
      )}
      {!state.success && (
        <>
          <div>
            <label htmlFor="reason" className="text-fg block font-medium">
              Reason
            </label>
            <select
              id="reason"
              name="reason"
              required
              defaultValue=""
              aria-invalid={Boolean(state.fieldErrors.reason?.length)}
              aria-describedby={
                state.fieldErrors.reason?.length ? "reason-error" : undefined
              }
              className="border-border bg-bg text-fg mt-2 min-h-12 w-full rounded-md border px-3 text-base"
            >
              <option value="" disabled>
                Select a reason
              </option>
              {reasons.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            {state.fieldErrors.reason?.map((error) => (
              <p key={error} id="reason-error" className="text-fg mt-2 text-sm">
                {error}
              </p>
            ))}
          </div>

          <div>
            <label htmlFor="details" className="text-fg block font-medium">
              Details (optional)
            </label>
            <textarea
              id="details"
              name="details"
              rows={5}
              maxLength={1000}
              aria-invalid={Boolean(state.fieldErrors.details?.length)}
              aria-describedby={
                state.fieldErrors.details?.length ? "details-error" : undefined
              }
              className="border-border bg-bg text-fg mt-2 min-h-32 w-full rounded-md border p-3 text-base"
            />
            {state.fieldErrors.details?.map((error) => (
              <p
                key={error}
                id="details-error"
                className="text-fg mt-2 text-sm"
              >
                {error}
              </p>
            ))}
          </div>

          <div>
            <label
              htmlFor="reporterEmail"
              className="text-fg block font-medium"
            >
              Contact email (optional)
            </label>
            <input
              id="reporterEmail"
              name="reporterEmail"
              type="email"
              autoComplete="email"
              aria-invalid={Boolean(state.fieldErrors.reporterEmail?.length)}
              aria-describedby={
                state.fieldErrors.reporterEmail?.length
                  ? "reporter-email-error"
                  : undefined
              }
              className="border-border bg-bg text-fg mt-2 min-h-12 w-full rounded-md border px-3 text-base"
            />
            {state.fieldErrors.reporterEmail?.map((error) => (
              <p
                key={error}
                id="reporter-email-error"
                className="text-fg mt-2 text-sm"
              >
                {error}
              </p>
            ))}
          </div>

          <button
            type="submit"
            disabled={pending}
            className="bg-fg text-bg inline-flex min-h-12 w-full items-center justify-center rounded-md px-5 py-3 font-medium disabled:opacity-60 sm:w-auto"
          >
            {pending ? "Submitting…" : "Submit report"}
          </button>
        </>
      )}
    </form>
  );
}
