/**
 * M12 agent catalog (build-plan M12 / component-map CMP-010, CMP-040–044).
 * Capabilities are assistive only; none may issue statutory decisions.
 */

export const M12_AGENT_COMPONENTS = [
  'CMP-010',
  'CMP-040',
  'CMP-041',
  'CMP-042',
  'CMP-043',
  'CMP-044',
] as const;

export type M12AgentComponent = (typeof M12_AGENT_COMPONENTS)[number];

export const M12_AGENT_META: Record<
  M12AgentComponent,
  { name: string; primary_tasks: readonly string[] }
> = {
  'CMP-010': {
    name: 'AI Form Assistant',
    primary_tasks: ['EXPLAIN_FIELD', 'SUGGEST_VALUE', 'FORM_HELP'],
  },
  'CMP-040': {
    name: 'AI Service Designer Agent',
    primary_tasks: ['DRAFT_SERVICE_METADATA', 'PROPOSE_FIELDS_RULES_WORKFLOW'],
  },
  'CMP-041': {
    name: 'AI Citizen Assistant',
    primary_tasks: ['SERVICE_QA', 'FORM_ASSISTANCE', 'EVIDENCE_EXPLAIN'],
  },
  'CMP-042': {
    name: 'AI Officer Copilot',
    primary_tasks: ['CASE_SUMMARY', 'EVIDENCE_DISCREPANCY', 'DRAFT_NOTE'],
  },
  'CMP-043': {
    name: 'AI Validation Agent',
    primary_tasks: ['FORM_REACHABILITY', 'RULE_WORKFLOW_CONSISTENCY', 'EVIDENCE_MAPPING'],
  },
  'CMP-044': {
    name: 'AI Testing Agent',
    primary_tasks: ['GENERATE_TESTS', 'EDGE_CASE_EXPANSION', 'FIXTURE_GENERATION'],
  },
};

export function isM12AgentComponent(value: string): value is M12AgentComponent {
  return (M12_AGENT_COMPONENTS as readonly string[]).includes(value);
}
