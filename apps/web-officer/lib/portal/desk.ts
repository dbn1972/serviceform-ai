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
  // Combined case desk (golden path): full decide + approve.
  return ['APPROVE', 'REJECT'];
}

const SCRUTINY = 'SAMPLE_LAB_SCRUTINY_OFFICER';
const APPROVING = 'SAMPLE_LAB_APPROVING_AUTHORITY';
const CASE_OFFICER = 'SAMPLE_LAB_CASE_OFFICER';

/**
 * UAT A13: prefer the open HUMAN_TASK role_code. Without a task, SAMPLE_LAB sessions still need a
 * desk path for the golden / multi-desk SIM journey (CASE_OFFICER combined desk, scrutiny-only
 * Forward, approving-only decide). Helpdesk / inspection / unknown roles get nothing — server OPA
 * remains the enforcement point.
 */
export function deskActionsForView(input: {
  taskRoleCode?: string | null;
  sessionRoles?: readonly string[];
}): DeskAction[] {
  if (input.taskRoleCode) return deskActionsForRole(input.taskRoleCode);
  const roles = input.sessionRoles ?? [];
  // Combined case desk (default SIM IdP officer) — Approve path used by golden DigiLocker SIM.
  if (roles.includes(CASE_OFFICER)) return ['APPROVE', 'REJECT'];
  if (roles.includes(SCRUTINY) && !roles.includes(APPROVING)) return ['FORWARD'];
  if (roles.includes(APPROVING) && !roles.includes(SCRUTINY)) return ['APPROVE', 'REJECT'];
  // Multi-desk officer without CASE_OFFICER: offer Forward first (scrutiny), then they can Approve.
  if (roles.includes(SCRUTINY) && roles.includes(APPROVING))
    return ['FORWARD', 'APPROVE', 'REJECT'];
  return [];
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
