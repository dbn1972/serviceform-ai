import { Cmp015Error } from '@serviceform/cmp-015-application-case';

/**
 * UAT A7 host guard: a HUMAN REJECT on CMP-015 must carry a `reason_code` so the case transition,
 * the audit row and the citizen notice all record why. Presence is enforced here for every caller
 * of the case API; the SAMPLE_LAB published catalogue is enforced by the officer BFF. This does
 * not decide anything — it only refuses an unreasoned rejection. CERTIFIED=false.
 */
export const REJECT_COMMANDS: ReadonlySet<string> = new Set(['RECORD_REJECTED', 'REJECT']);

export function assertRejectHasReasonCode(rawBody: unknown): void {
  if (!rawBody || typeof rawBody !== 'object') return;
  const body = rawBody as Record<string, unknown>;
  const command = body['command'];
  if (typeof command !== 'string' || !REJECT_COMMANDS.has(command)) return;
  const reason = body['reason_code'];
  if (typeof reason !== 'string' || reason.length === 0) {
    throw new Cmp015Error('SF-SYS-003', {
      details: [{ code: 'REASON_CODE_REQUIRED', pointer: '/reason_code' }],
    });
  }
}
