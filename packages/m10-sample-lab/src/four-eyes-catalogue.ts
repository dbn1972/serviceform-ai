/**
 * SAMPLE_LAB four-eyes overlay + override reason catalogue (owner C1, 2026-12-01 Asia/Calcutta).
 * Platform default is OVERRIDE with a logged reason; SAMPLE_LAB may ALLOW same-person via overlay.
 * Not statute. CERTIFIED=false.
 */

export type SampleLabFourEyesMode = 'ENFORCE' | 'OVERRIDE' | 'ALLOW';

export interface FourEyesOverrideReason {
  reason_code: string;
  label: string;
}

export interface SampleLabFourEyesCatalogue {
  environment_label: 'SAMPLE_LAB';
  statute: false;
  /** Lab overlay: allow the combined case desk to scrutinise and decide the same case. */
  mode: SampleLabFourEyesMode;
  platform_default_mode: 'OVERRIDE';
  override_reasons: FourEyesOverrideReason[];
  owner_decision_ref: string;
}

export const SAMPLE_LAB_FOUR_EYES_CATALOGUE: SampleLabFourEyesCatalogue = {
  environment_label: 'SAMPLE_LAB',
  statute: false,
  mode: 'ALLOW',
  platform_default_mode: 'OVERRIDE',
  override_reasons: [
    {
      reason_code: 'SOLE_ELIGIBLE_OFFICER',
      label: 'Only one eligible officer is available for this desk pair',
    },
    {
      reason_code: 'OPERATIONAL_ESCALATION',
      label: 'Logged operational escalation with supervisor awareness',
    },
    {
      reason_code: 'SAMPLE_LAB_GOLDEN_PATH',
      label: 'SAMPLE_LAB combined case desk (lab overlay; not for production)',
    },
  ],
  owner_decision_ref: 'docs/decisions/C1-four-eyes-scrutiny-and-approval.md',
};

export function isFourEyesOverrideReason(code: unknown): code is string {
  return (
    typeof code === 'string' &&
    SAMPLE_LAB_FOUR_EYES_CATALOGUE.override_reasons.some((r) => r.reason_code === code)
  );
}
