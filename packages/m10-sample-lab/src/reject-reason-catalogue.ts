/**
 * SAMPLE_LAB reject-reason catalogue (UAT A7; owner C3 ACCEPTED 2026-12-01 Asia/Calcutta).
 * Mirrors fixtures/lab/platform/reject-reason-catalogue.json. Codes and labels are a
 * tenant-overridable SAMPLE_LAB placeholder catalogue for officer/citizen screens —
 * NOT statute. Appeal stays off until a window + CMP-028 route are configured.
 * CERTIFIED=false.
 */

export interface RejectReason {
  reason_code: string;
  label: string;
  citizen_message: string;
}

export interface RejectAppealConfig {
  /** True only when a CMP-028 appeal window/route is configured for this service. */
  configured: boolean;
  component: 'CMP-028';
  window_days: number | null;
  owner_decision_ref: string;
}

export interface RejectReasonCatalogue {
  environment_label: 'SAMPLE_LAB';
  catalogue_id: string;
  statute: false;
  reasons: RejectReason[];
  /** Codes written by earlier lab builds; shown to citizens but not selectable by officers. */
  legacy_reasons: RejectReason[];
  appeal: RejectAppealConfig;
}

export const SAMPLE_LAB_REJECT_REASON_CATALOGUE: RejectReasonCatalogue = {
  environment_label: 'SAMPLE_LAB',
  catalogue_id: 'IND-SOC-002',
  statute: false,
  reasons: [
    {
      reason_code: 'EVIDENCE_NOT_ACCEPTABLE',
      label: 'Supporting evidence could not be accepted',
      citizen_message: 'The supporting document you provided could not be accepted.',
    },
    {
      reason_code: 'RESIDENCE_NOT_ESTABLISHED',
      label: 'Residence could not be established from the details given',
      citizen_message: 'Your residence could not be established from the details provided.',
    },
    {
      reason_code: 'DETAILS_MISMATCH',
      label: 'Application details do not match the evidence',
      citizen_message: 'The details in your application do not match your supporting document.',
    },
    {
      reason_code: 'DEFICIENCY_NOT_RESOLVED',
      label: 'Requested evidence was not provided after a deficiency notice',
      citizen_message: 'The additional information requested from you was not provided.',
    },
    {
      reason_code: 'DUPLICATE_APPLICATION',
      label: 'Duplicate of another application',
      citizen_message: 'This application duplicates another application.',
    },
  ],
  legacy_reasons: [
    {
      reason_code: 'OFFICER_REJECTED',
      label: 'Not approved (no itemised reason recorded)',
      citizen_message: 'The officer recorded a decision on this application.',
    },
  ],
  appeal: {
    configured: false,
    component: 'CMP-028',
    window_days: null,
    owner_decision_ref: 'docs/decisions/C3-reject-reason-appeal.md',
  },
};

export function isPublishedRejectReason(code: unknown): code is string {
  return (
    typeof code === 'string' &&
    SAMPLE_LAB_REJECT_REASON_CATALOGUE.reasons.some((r) => r.reason_code === code)
  );
}

function findReason(code: string): RejectReason | undefined {
  return [
    ...SAMPLE_LAB_REJECT_REASON_CATALOGUE.reasons,
    ...SAMPLE_LAB_REJECT_REASON_CATALOGUE.legacy_reasons,
  ].find((r) => r.reason_code === code);
}

/** Officer-facing label; falls back to the code so an unknown value is never hidden. */
export function rejectReasonLabel(code: string): string {
  return findReason(code)?.label ?? code;
}

/** Citizen-facing sentence for a recorded reject code; null when the code is not catalogued. */
export function rejectReasonCitizenMessage(code: string | null | undefined): string | null {
  if (!code) return null;
  return findReason(code)?.citizen_message ?? null;
}

/** Appeal CTA is offered only when CMP-028 appeal is configured for the service. */
export function appealCtaAvailable(
  appeal: RejectAppealConfig = SAMPLE_LAB_REJECT_REASON_CATALOGUE.appeal,
): boolean {
  return appeal.configured === true && typeof appeal.window_days === 'number';
}

export interface RecordedRejection {
  reason_code: string;
  label: string;
  citizen_message: string;
}

/**
 * Reads the recorded rejection from CMP-015 transitions: the latest RECORD_REJECTED row's
 * `reason_code`, mapped through the catalogue. A code outside the catalogue is still surfaced
 * verbatim rather than hidden; a missing code yields the neutral legacy wording.
 */
export function rejectionFromTransitions(
  transitions: readonly { command?: unknown; reason_code?: unknown; aggregate_version?: unknown }[],
): RecordedRejection | null {
  const rejected = transitions
    .filter((t) => t.command === 'RECORD_REJECTED')
    .sort((a, b) => Number(a.aggregate_version ?? 0) - Number(b.aggregate_version ?? 0))
    .at(-1);
  if (!rejected) return null;
  const code =
    typeof rejected.reason_code === 'string' && rejected.reason_code.length > 0
      ? rejected.reason_code
      : 'OFFICER_REJECTED';
  return {
    reason_code: code,
    label: rejectReasonLabel(code),
    citizen_message:
      rejectReasonCitizenMessage(code) ?? 'The officer recorded a decision on this application.',
  };
}
