import { formatDate } from './ind-soc-002';

export type TimelineStep = { label: string; detail: string; done: boolean; current: boolean };

export interface TimelineApp {
  status: string;
  created_at?: string;
  digilocker: { status: string };
}

/**
 * Applicant progress steps. After a rejection the certificate-issued and DigiLocker steps are
 * dropped (UAT A7): they can never happen for this application and showing them as "Pending"
 * implies a certificate is still on its way.
 */
export function caseTimeline(app: TimelineApp): TimelineStep[] {
  const actionRequired = app.status === 'ACTION_REQUIRED';
  const paymentRequired = app.status === 'PAYMENT_REQUIRED';
  const rejected = app.status === 'REJECTED';
  const decided = ['APPROVED', 'ISSUED', 'REJECTED'].includes(app.status);
  const issued = app.status === 'ISSUED';
  const published = app.digilocker.status === 'PUBLISHED';
  const steps: TimelineStep[] = [
    { label: 'Submitted', detail: formatDate(app.created_at), done: true, current: false },
    {
      label: paymentRequired ? 'Fee payment' : 'Fee',
      detail: paymentRequired
        ? 'SAMPLE_LAB DUMMY fee due (SIMULATED)'
        : decided || app.status === 'SUBMITTED' || actionRequired
          ? 'Paid or not required'
          : 'Pending',
      done: !paymentRequired,
      current: paymentRequired,
    },
    {
      label: actionRequired ? 'Action required' : rejected ? 'Not approved' : 'Officer decision',
      detail: actionRequired
        ? 'More information requested'
        : decided
          ? rejected
            ? 'Decision recorded'
            : 'Approved'
          : 'Under review',
      done: decided,
      current: app.status === 'SUBMITTED' || actionRequired,
    },
  ];
  if (rejected) return steps;
  steps.push(
    {
      label: 'Certificate issued',
      detail: issued ? 'Credential ready' : 'Pending',
      done: issued,
      current: app.status === 'APPROVED',
    },
    {
      label: 'Saved to DigiLocker',
      detail: published ? 'SIMULATED publish' : 'After issue',
      done: published,
      current: issued && !published,
    },
  );
  return steps;
}
