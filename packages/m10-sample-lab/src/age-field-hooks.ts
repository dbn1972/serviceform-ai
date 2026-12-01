/**
 * C4 — per-service age field metadata hooks.
 * Values are SAMPLE_LAB_DUMMY placeholders only. Do not invent statutory ages.
 * CMP-009 keeps DATE_IN_FUTURE; age bounds apply only when a real config value is supplied.
 */

export type AgeMeasureOn = 'SUBMISSION_DATE';

export interface AgeFieldHook {
  field_key: string;
  /** null = not configured (no enforcement). */
  min_age_years: number | null;
  max_age_years: number | null;
  measure_on: AgeMeasureOn;
  enforcement: 'NONE' | 'HARD_BLOCK_WHEN_CONFIGURED' | 'ADVISORY_WHEN_CONFIGURED';
  policy_kind: 'SAMPLE_LAB_DUMMY';
  note: string;
}

export interface SampleLabAgeHooksCatalogue {
  environment_label: 'SAMPLE_LAB';
  statute: false;
  date_in_future_refused: true;
  owner_decision_ref: string;
  hooks: AgeFieldHook[];
}

export const SAMPLE_LAB_AGE_FIELD_HOOKS: SampleLabAgeHooksCatalogue = {
  environment_label: 'SAMPLE_LAB',
  statute: false,
  date_in_future_refused: true,
  owner_decision_ref: 'docs/decisions/C4-applicant-age-and-date-rules.md',
  hooks: [
    {
      field_key: 'date_of_birth',
      min_age_years: null,
      max_age_years: null,
      measure_on: 'SUBMISSION_DATE',
      enforcement: 'NONE',
      policy_kind: 'SAMPLE_LAB_DUMMY',
      note: 'SAMPLE_LAB_DUMMY — owner supplies min/max ages per service before enforcement.',
    },
  ],
};

/** True when a hook carries real numeric bounds (not a dummy null placeholder). */
export function ageHookHasConfiguredBounds(hook: AgeFieldHook): boolean {
  return hook.min_age_years !== null || hook.max_age_years !== null;
}
