/**
 * Duplicate-application warning (UAT A19d, decision C8). The citizen is told they already hold or
 * are waiting on this service; submission is never blocked here. Whether a duplicate must be
 * blocked is an open owner decision (docs/decisions/C8-duplicate-application.md).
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
  action: { href: string; label: string };
}

const IN_PROGRESS = new Set([
  'SUBMITTED',
  'PAYMENT_REQUIRED',
  'ACTION_REQUIRED',
  'APPROVED',
]);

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
        'An application for this service is already being processed. You can still submit another, but it may be a duplicate.',
      action: { href: `/certificates/${open.id}`, label: 'View your application' },
    };
  }
  return null;
}
