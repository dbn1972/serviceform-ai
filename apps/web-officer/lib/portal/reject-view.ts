/**
 * Client-safe REJECT request rules (UAT A7). REJECT is a HUMAN decision (Constitution #20):
 * it needs an explicit confirmation and a reason from the published SAMPLE_LAB catalogue, which
 * the platform stores on the case transition. No Node imports.
 */
import {
  SAMPLE_LAB_REJECT_REASON_CATALOGUE,
  isPublishedRejectReason,
} from '@serviceform/m10-sample-lab/reject-reason-catalogue';

export type RejectRequestResult =
  { ok: true; reason_code: string } | { ok: false; message: string };

export function validateRejectRequest(input: {
  reason_code: unknown;
  confirmed: unknown;
}): RejectRequestResult {
  if (!isPublishedRejectReason(input.reason_code)) {
    return { ok: false, message: 'Choose a rejection reason from the published list' };
  }
  if (input.confirmed !== true) {
    return { ok: false, message: 'Confirm the rejection before it is recorded' };
  }
  return { ok: true, reason_code: input.reason_code };
}

export function rejectReasonOptions(): { value: string; label: string }[] {
  return SAMPLE_LAB_REJECT_REASON_CATALOGUE.reasons.map((r) => ({
    value: r.reason_code,
    label: r.label,
  }));
}
