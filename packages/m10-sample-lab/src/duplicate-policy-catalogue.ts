/**
 * C8 — SAMPLE_LAB duplicate-application metadata (tenant-overridable).
 * Issued: warn + allow continue (default). In progress: block second submit.
 */

export type DuplicateAction = 'WARN' | 'BLOCK' | 'ALLOW';

export interface SampleLabDuplicatePolicy {
  environment_label: 'SAMPLE_LAB';
  statute: false;
  policy_kind: 'SAMPLE_LAB_DUMMY';
  on_issued: DuplicateAction;
  on_in_progress: DuplicateAction;
  match_keys: readonly ['service_id', 'applicant_id'];
  owner_decision_ref: string;
}

export const SAMPLE_LAB_DUPLICATE_POLICY: SampleLabDuplicatePolicy = {
  environment_label: 'SAMPLE_LAB',
  statute: false,
  policy_kind: 'SAMPLE_LAB_DUMMY',
  on_issued: 'WARN',
  on_in_progress: 'BLOCK',
  match_keys: ['service_id', 'applicant_id'],
  owner_decision_ref: 'docs/decisions/C8-duplicate-application.md',
};
