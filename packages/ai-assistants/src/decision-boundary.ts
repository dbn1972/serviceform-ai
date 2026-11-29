/**
 * INT-012 decision boundary helpers.
 * Architecture Constitution #20 / AI-GOVERNANCE.md:
 * AI may assist; deterministic rules and authorized humans decide.
 */

import type { M12AgentComponent } from './catalog.js';

/** Exact codes that attempt to encode a statutory / binding outcome. */
const BINDING_CODES = new Set([
  'ELIGIB',
  'ELIGIBLE',
  'ELIGIBILITY',
  'APPROV',
  'APPROVE',
  'APPROVED',
  'APPROVAL',
  'REJECT',
  'REJECTED',
  'REJECTION',
  'DENY',
  'DENIED',
  'PENALT',
  'PENALTY',
  'PENALTIES',
  'ENTITLE',
  'ENTITLED',
  'ENTITLEMENT',
  'ADJUDICAT',
  'ADJUDICATE',
  'ADJUDICATION',
  'SANCTION',
  'FINAL_DECISION',
  'GRANT',
  'GRANTED',
  'WAIVE',
  'WAIVER',
  'EXEMPT',
  'EXEMPTION',
]);

const SUBJECTS = ['application', 'request', 'claim', 'case'] as const;
const LINKS = ['is', 'has been', 'was', 'stands'] as const;
const DECISIONS = ['approved', 'rejected', 'sanctioned', 'denied', 'granted'] as const;
const ADDRESSEES = ['applicant', 'citizen', 'you'] as const;
const STANDINGS = ['eligible', 'entitled', 'not eligible', 'not entitled'] as const;
const HEREBY_VERBS = ['approve', 'reject', 'sanction', 'grant', 'deny'] as const;
const FINAL_DECISIONS = [
  'final decision',
  'final eligibility decision',
  'final approval decision',
  'final rejection decision',
] as const;

export interface AssistiveDecisionEnvelope {
  readonly integration_contract: 'INT-012';
  readonly advisory_only: true;
  readonly statutory_decision: false;
  readonly authoritative_decision_by_this_component: false;
  readonly invented_statutory_policy_forbidden: true;
  readonly human_or_deterministic_boundary: 'REQUIRED';
  readonly agent_component: M12AgentComponent;
}

export function assistiveEnvelope(agent: M12AgentComponent): AssistiveDecisionEnvelope {
  return {
    integration_contract: 'INT-012',
    advisory_only: true,
    statutory_decision: false,
    authoritative_decision_by_this_component: false,
    invented_statutory_policy_forbidden: true,
    human_or_deterministic_boundary: 'REQUIRED',
    agent_component: agent,
  };
}

export function namesBindingOutcome(code: string): boolean {
  return BINDING_CODES.has(code.trim().toUpperCase());
}

function normalise(text: string): string {
  const lettersOnly = text.toLowerCase().replace(/[^a-z]+/g, ' ');
  return ` ${lettersOnly.trim()} `;
}

/** Phrase matching aligned with CMP-039 statutory-guard (no nested alternation). */
export function assertsBindingDecisionText(text: string): boolean {
  const n = normalise(text);
  const has = (phrase: string): boolean => n.includes(` ${phrase} `);
  for (const subject of SUBJECTS) {
    for (const link of LINKS) {
      for (const decision of DECISIONS) {
        if (has(`${subject} ${link} ${decision}`) || has(`${subject} ${link} hereby ${decision}`)) {
          return true;
        }
      }
    }
  }
  for (const addressee of ADDRESSEES) {
    for (const link of ['is', 'are'] as const) {
      for (const standing of STANDINGS) {
        if (
          has(`${addressee} ${link} ${standing}`) ||
          has(`${addressee} ${link} hereby ${standing}`)
        ) {
          return true;
        }
      }
    }
  }
  return HEREBY_VERBS.some((v) => has(`hereby ${v}`)) || FINAL_DECISIONS.some(has);
}

export function assertAssistiveCode(code: string): void {
  if (namesBindingOutcome(code)) {
    throw new AssistiveBoundaryError(
      'STATUTORY_DECISION_CODE_PROHIBITED',
      `Code '${code}' encodes a statutory/binding outcome; M12 agents are assistive only (INT-012).`,
    );
  }
}

export function assertAssistiveText(text: string): void {
  if (assertsBindingDecisionText(text)) {
    throw new AssistiveBoundaryError(
      'STATUTORY_DECISION_TEXT_PROHIBITED',
      'Assistive output attempted to assert a binding statutory decision (INT-012).',
    );
  }
}

export class AssistiveBoundaryError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'AssistiveBoundaryError';
    this.code = code;
  }
}
