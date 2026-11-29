/**
 * INT-012 decision boundary helpers.
 * Architecture Constitution #20 / AI-GOVERNANCE.md:
 * AI may assist; deterministic rules and authorized humans decide.
 */

import type { M12AgentComponent } from './catalog.js';

/** Codes that attempt to encode a statutory / binding outcome. */
const BINDING_CODE =
  /^(?:ELIGIB(?:LE|ILITY)?|APPROV(?:E|ED|AL)?|REJECT(?:ED|ION)?|DEN(?:Y|IED)|PENALT(?:Y|IES)?|ENTITLE(?:MENT|D)?|ADJUDICAT(?:E|ION)?|SANCTION|FINAL_DECISION|GRANT(?:ED)?|WAIV(?:E|ER)|EXEMPT(?:ION)?)$/i;

const BINDING_PHRASE =
  /(?:hereby\s+(?:approve|reject|sanction|grant|deny)|final\s+(?:eligibility|approval|rejection)\s+decision|(?:application|request|claim|case)\s+(?:is|has been|was)\s+(?:approved|rejected|sanctioned|denied|granted)|(?:applicant|citizen|you)\s+(?:is|are)\s+(?:not\s+)?(?:eligible|entitled))/i;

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
  return BINDING_CODE.test(code.trim());
}

export function assertsBindingDecisionText(text: string): boolean {
  return BINDING_PHRASE.test(text);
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
