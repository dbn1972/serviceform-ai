/**
 * Duplicate-application UX (UAT A19d, owner C8 accepted 2026-12-01 Asia/Calcutta).
 * Issued: warn + allow continue (default). In progress: block second submit.
 * Server-side CMP-015 SUBMIT enforcement is authoritative; this is citizen-facing only.
 */
export interface ApplicationSummary {
  id: string;
  catalogue_id: string;
  status: string;
}

export type DuplicateKind = 'ISSUED' | 'IN_PROGRESS';

export interface DuplicateWarning {
  kind: DuplicateKind;
  application_id: string;
  title: string;
  message: string;
  /** When true the apply form must not submit another case. */
  blocks_submit: boolean;
  action: { href: string; label: string };
}

const IN_PROGRESS = new Set(['SUBMITTED', 'PAYMENT_REQUIRED', 'ACTION_REQUIRED', 'APPROVED']);

/** Prefers an issued certificate over one still in progress. Drafts and refused cases never warn. */
export function findDuplicateApplication(
  applications: readonly ApplicationSummary[],
  catalogueId: string,
): DuplicateWarning | null {
  const same = applications.filter((a) => a.catalogue_id === catalogueId);
  const issued = same.find((a) => a.status === 'ISSUED');
  if (issued) {
    return {
      kind: 'ISSUED',
      application_id: issued.id,
      title: 'You already have this certificate',
      message:
        'An application for this service was already issued to you. You can still apply again, but check whether you need a new one.',
      blocks_submit: false,
      action: { href: `/certificates/${issued.id}`, label: 'View your issued certificate' },
    };
  }
  const open = same.find((a) => IN_PROGRESS.has(a.status));
  if (open) {
    return {
      kind: 'IN_PROGRESS',
      application_id: open.id,
      title: 'You already have an application in progress',
      message:
        'An application for this service is already being processed. You cannot submit another until that one is finished, withdrawn, or refused.',
      blocks_submit: true,
      action: { href: `/certificates/${open.id}`, label: 'View your application' },
    };
  }
  return null;
}
