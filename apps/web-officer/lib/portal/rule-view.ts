/**
 * Client-safe view of the INDICATIVE rule outcome (UAT A6). The outcome is advisory input to the
 * human decision — the copy never says "approved"/"rejected", and an unavailable outcome is
 * stated, not guessed. No Node imports.
 */
import { humanizeKey } from './answers-view';

export interface RuleOutcomePayload {
  available: boolean;
  advisory: true;
  outcome: string | null;
  reason_codes: string[];
  rule_pack_id?: string | null;
  rule_version_id?: string | null;
  unavailable_reason?: string | null;
}

export const RULE_ADVISORY_LABEL = 'Advisory only — the decision is yours';

export interface RuleOutcomeView {
  available: boolean;
  advisory: true;
  heading: string;
  outcome_label: string | null;
  reasons: { code: string; label: string }[];
  note: string;
}

export function ruleOutcomeView(payload: RuleOutcomePayload | null): RuleOutcomeView {
  if (!payload || !payload.available || !payload.outcome) {
    return {
      available: false,
      advisory: true,
      heading: 'Indicative rule outcome',
      outcome_label: null,
      reasons: [],
      note: 'No indicative outcome is available for this case. Review the answers and evidence directly.',
    };
  }
  return {
    available: true,
    advisory: true,
    heading: 'Indicative rule outcome',
    outcome_label: humanizeKey(payload.outcome.toLowerCase()),
    reasons: payload.reason_codes.map((code) => ({
      code,
      label: humanizeKey(code.toLowerCase()),
    })),
    note: 'Produced by the published rule pack pinned to this case. It does not approve or reject anything.',
  };
}
