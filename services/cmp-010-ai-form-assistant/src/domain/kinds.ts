export const ASSIST_KINDS = ['EXPLAIN_FIELD', 'SUGGEST_VALUE', 'FORM_HELP'] as const;
export type AssistKind = (typeof ASSIST_KINDS)[number];

export const SESSION_STATUSES = ['CREATED', 'COMPLETED', 'FAILED', 'BLOCKED'] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export function isAssistKind(value: string): value is AssistKind {
  return (ASSIST_KINDS as readonly string[]).includes(value);
}
