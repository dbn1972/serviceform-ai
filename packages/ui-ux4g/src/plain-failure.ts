/**
 * Plain-language description of a failed platform call (UAT A11). Surfaces show `title`, `reason`
 * and `next` in a UX4G alert; the stable platform codes belong only under "Technical details".
 */

export interface FailureInput {
  /** HTTP status; 0 when the host could not be reached. */
  status: number;
  /** Stable platform error code (SF-*). */
  code?: string | undefined;
  details?: { code?: string | undefined; pointer?: string | undefined }[] | undefined;
  /** Optional API-provided sentence. Shown as the reason only for 400/422 content refusals. */
  message?: string | undefined;
}

export interface FailureContext {
  /** What the user was doing, as a verb phrase: "load the binding", "list users". */
  action: string;
  /** Noun used in "No {subject} with this id" for a 404, e.g. "service binding". */
  subject?: string;
  /** Overrides the next step shown for a 403, e.g. which role to sign in as. */
  forbiddenNext?: string;
}

export interface PlainFailure {
  title: string;
  reason: string;
  next: string;
  /** Raw codes for support. Never shown outside "Technical details". */
  technical: string[];
}

function technicalLines(input: FailureInput): string[] {
  const lines: string[] = [];
  if (input.status > 0) lines.push(`HTTP status: ${input.status}`);
  if (input.code) lines.push(`Error code: ${input.code}`);
  for (const d of input.details ?? []) {
    const line = [d.code, d.pointer].filter(Boolean).join(' at ');
    if (line) lines.push(`Detail: ${line}`);
  }
  return lines;
}

function classify(input: FailureInput): 'signin' | 'forbidden' | 'missing' | 'conflict' | 'invalid' | 'unavailable' {
  const { status, code } = input;
  if (status === 401 || code === 'SF-AUTH-001') return 'signin';
  if (status === 403 || code === 'SF-AUTH-002' || code === 'SF-TEN-002') return 'forbidden';
  if (status === 404 || code === 'SF-APP-001') return 'missing';
  if (status === 409 || code === 'SF-APP-002') return 'conflict';
  if (status === 0 || status >= 500 || code === 'SF-SYS-004' || code === 'SF-SYS-002') {
    return 'unavailable';
  }
  return 'invalid';
}

export function plainFailure(input: FailureInput, context: FailureContext): PlainFailure {
  const technical = technicalLines(input);
  const action = context.action;
  const subject = context.subject ?? 'item';
  switch (classify(input)) {
    case 'signin':
      return {
        title: 'You are not signed in',
        reason: `Your session has ended or was never started, so the portal could not ${action}.`,
        next: 'Open the Session page, sign in, then try again.',
        technical,
      };
    case 'forbidden':
      return {
        title: `You are not allowed to ${action}`,
        reason:
          input.code === 'SF-TEN-002'
            ? 'The request named a tenant. Tenant is always taken from your session.'
            : 'Your role does not allow this in your organisation, or you made this request yourself and a different person must act on it.',
        next:
          context.forbiddenNext ??
          'Sign in with the right role on the Session page, or ask your tenant administrator to grant it.',
        technical,
      };
    case 'missing':
      return {
        title: `Could not ${action}`,
        reason: `No ${subject} with this id exists in your organisation.`,
        next: 'Check the id for typing mistakes, or create it first and then try again.',
        technical,
      };
    case 'conflict':
      return {
        title: `Could not ${action}`,
        reason: `A matching ${subject} already exists, or someone changed it while you were working.`,
        next: 'Reload the page to see the latest version, then try again.',
        technical,
      };
    case 'unavailable':
      return {
        title: `Could not ${action}`,
        reason: 'The platform did not answer, or a part of it is not running right now.',
        next: 'Wait a minute and try again. If it keeps happening, give the technical details to support.',
        technical,
      };
    default:
      if ((input.details ?? []).some((d) => d.code === 'PIN_MISSING')) {
        return {
          title: `Could not ${action}`,
          reason:
            'A service binding must pin every metadata version it uses (service, form, rules, evidence, fee, workflow, SLA, access, credential, notification and authorization policy). Some pins are missing.',
          next: 'Create the binding from the Studio publication path, which fills in the pins from frozen versions.',
          technical,
        };
      }
      return {
        title: `Could not ${action}`,
        reason:
          input.message?.trim() ||
          `The platform did not accept what was sent for this ${subject}.`,
        next: 'Check the values you entered and try again.',
        technical,
      };
  }
}
