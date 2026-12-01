/**
 * SAMPLE_LAB desk labels, role→action mapping, and post-login desk home paths.
 * Client-safe: no Node / platform BFF imports. Branch on role_code only — never
 * officer subject, display_name, or named people.
 */

/** SAMPLE_LAB desk labels — role codes only; not statutory designations. */
export const DESK_LABELS: Record<string, string> = {
  SAMPLE_LAB_SCRUTINY_OFFICER: 'Scrutiny desk',
  SAMPLE_LAB_APPROVING_AUTHORITY: 'Approving desk',
  SAMPLE_LAB_CASE_OFFICER: 'Case desk',
  SAMPLE_LAB_HELPDESK_L1: 'Helpdesk L1',
  SAMPLE_LAB_HELPDESK_L2: 'Helpdesk L2',
  SAMPLE_LAB_HELPDESK_L3: 'Helpdesk L3',
  SAMPLE_LAB_INSPECTION_OFFICER: 'Inspection desk',
};

const CASE_DESK_ROLE_CODES = [
  'SAMPLE_LAB_SCRUTINY_OFFICER',
  'SAMPLE_LAB_APPROVING_AUTHORITY',
  'SAMPLE_LAB_CASE_OFFICER',
] as const;

export function isHelpdeskRole(roleCode: string): boolean {
  return roleCode.startsWith('SAMPLE_LAB_HELPDESK_');
}

export function isInspectionRole(roleCode: string): boolean {
  return roleCode === 'SAMPLE_LAB_INSPECTION_OFFICER';
}

export function deskRoles(roles: readonly string[]): string[] {
  return roles.filter((r) => r in DESK_LABELS || r.startsWith('SAMPLE_LAB_'));
}

/** Human desk labels for SIM login UI — never dump raw ROLE_CODE strings. */
export function deskLabelsForRoles(roles: readonly string[]): string[] {
  return deskRoles(roles).map(
    (r) => DESK_LABELS[r] ?? r.replace(/^SAMPLE_LAB_/, '').replaceAll('_', ' '),
  );
}

/** Desk action implied by the HUMAN_TASK role_code (graph assignment). */
export type DeskAction = 'FORWARD' | 'APPROVE' | 'REJECT';

export function deskActionsForRole(roleCode: string): DeskAction[] {
  if (roleCode === 'SAMPLE_LAB_APPROVING_AUTHORITY') return ['APPROVE', 'REJECT'];
  if (roleCode === 'SAMPLE_LAB_SCRUTINY_OFFICER') return ['FORWARD', 'REJECT'];
  // Combined case desk (golden path): scrutiny must forward first (C2), then approve/reject.
  return ['FORWARD', 'APPROVE', 'REJECT'];
}

const SCRUTINY = 'SAMPLE_LAB_SCRUTINY_OFFICER';
const APPROVING = 'SAMPLE_LAB_APPROVING_AUTHORITY';
const CASE_OFFICER = 'SAMPLE_LAB_CASE_OFFICER';

/**
 * UAT A13: decision buttons come from the open HUMAN_TASK's role_code only. Without a desk task
 * there is no implied authority, so the old APPROVE/REJECT fallback is gone: a session that holds
 * only the scrutiny role may still FORWARD; anything else sees no decision actions. The server
 * (OPA on CMP-015 + task claim) remains the enforcement point either way.
 */
export function deskActionsForView(input: {
  taskRoleCode?: string | null;
  sessionRoles?: readonly string[];
}): DeskAction[] {
  if (input.taskRoleCode) return deskActionsForRole(input.taskRoleCode);
  const roles = input.sessionRoles ?? [];
  const decides = roles.includes(APPROVING) || roles.includes(CASE_OFFICER);
  return roles.includes(SCRUTINY) && !decides ? ['FORWARD'] : [];
}

/** Raise deficiency belongs to the scrutiny / case desks, never the approving desk. */
export function deskCanRaiseDeficiency(input: {
  taskRoleCode?: string | null;
  sessionRoles?: readonly string[];
}): boolean {
  if (input.taskRoleCode) {
    return input.taskRoleCode === SCRUTINY || input.taskRoleCode === CASE_OFFICER;
  }
  const roles = input.sessionRoles ?? [];
  return roles.includes(SCRUTINY) || roles.includes(CASE_OFFICER);
}

/** Plain-language notice when the approving desk opens a case still with scrutiny (C2). */
export function stillWithScrutinyNotice(input: {
  platformState: string;
  taskRoleCode?: string | null;
  sessionRoles?: readonly string[];
}): string | null {
  const approving =
    input.taskRoleCode === APPROVING || (input.sessionRoles ?? []).includes(APPROVING);
  if (!approving) return null;
  if (input.platformState === 'DECISION_PENDING') return null;
  const preDecision = new Set([
    'SUBMITTED',
    'RECEIVED',
    'UNDER_SCRUTINY',
    'DEFICIENCY_RAISED',
    'CITIZEN_RESPONSE',
    'VERIFICATION',
    'PAYMENT_PENDING',
  ]);
  if (!preDecision.has(input.platformState)) return null;
  return 'This case is still with scrutiny. The approving desk can decide only after scrutiny forwards it.';
}

/**
 * Post-SIM-login destination from CMP-004 session role codes.
 * Explicit `?next=` still wins via safeNext; this is the fallback only.
 * UX routing does not widen OPA — authz stays fail-closed on role grants.
 */
export function deskHomeForRoles(roles: readonly string[]): string {
  const has = (code: string) => roles.includes(code);
  const helpdesk = roles.filter(isHelpdeskRole);
  const inspection = roles.filter(isInspectionRole);
  const caseDesks = CASE_DESK_ROLE_CODES.filter(has);

  // Single-purpose desks win when no case desk is also present.
  if (inspection.length > 0 && caseDesks.length === 0 && helpdesk.length === 0) {
    return '/inspection';
  }
  if (helpdesk.length > 0 && caseDesks.length === 0) return '/helpdesk';

  const [only, ...rest] = caseDesks;
  if (only !== undefined && rest.length === 0) {
    if (only === 'SAMPLE_LAB_CASE_OFFICER') return '/applications';
    return `/applications?desk=${encodeURIComponent(only)}`;
  }
  if (caseDesks.length > 1) return '/applications';

  // Studio / non-desk roles: officer home (no invented case desk).
  return '/';
}
