/**
 * Client-safe deficiency loop helpers (CMP-019). No Node imports.
 * Decide stays blocked while any notice is OPEN. CERTIFIED=false. G6=false.
 */

import {
  OFFICER_NOTE_MAX_BYTES,
  officerNoteWithinLimit,
} from '@serviceform/m10-sample-lab/deficiency-catalogue';

export type DeficiencyLoopPhase =
  'OPEN_AWAITING_CITIZEN' | 'RESPONSE_AWAITING_CLOSE' | 'CLOSED' | 'UNKNOWN';

export interface DeficiencyLoopNotice {
  deficiency_id: string;
  status: string;
  opened_at?: string | null;
  responded_at?: string | null;
  closed_at?: string | null;
  response_due_at?: string | null;
}

export function deficiencyLoopPhase(notice: DeficiencyLoopNotice): DeficiencyLoopPhase {
  if (notice.status === 'OPEN') return 'OPEN_AWAITING_CITIZEN';
  if (notice.status === 'RESPONSE_RECEIVED') return 'RESPONSE_AWAITING_CLOSE';
  if (notice.status === 'CLOSED') return 'CLOSED';
  return 'UNKNOWN';
}

export function deficiencyLoopPhaseLabel(phase: DeficiencyLoopPhase): string {
  switch (phase) {
    case 'OPEN_AWAITING_CITIZEN':
      return 'Awaiting citizen response';
    case 'RESPONSE_AWAITING_CLOSE':
      return 'Citizen responded — close to resume';
    case 'CLOSED':
      return 'Closed';
    default:
      return 'Unknown';
  }
}

/** Officer decide (APPROVE/REJECT) must stay blocked while any deficiency is OPEN. */
export function decideBlockedByOpenDeficiency(notices: readonly DeficiencyLoopNotice[]): {
  blocked: boolean;
  open_count: number;
} {
  const open_count = notices.filter((n) => n.status === 'OPEN').length;
  return { blocked: open_count > 0, open_count };
}

export type DeficiencyTimelineStep = {
  key: 'opened' | 'responded' | 'closed';
  label: string;
  at: string | null;
  done: boolean;
};

export function deficiencyTimeline(notice: DeficiencyLoopNotice): DeficiencyTimelineStep[] {
  return [
    {
      key: 'opened',
      label: 'Raised',
      at: notice.opened_at ?? null,
      done: Boolean(notice.opened_at) || notice.status !== 'UNKNOWN',
    },
    {
      key: 'responded',
      label: 'Citizen responded',
      at: notice.responded_at ?? null,
      done: Boolean(notice.responded_at),
    },
    {
      key: 'closed',
      label: 'Closed',
      at: notice.closed_at ?? null,
      done: Boolean(notice.closed_at) || notice.status === 'CLOSED',
    },
  ];
}

export interface RaiseCatalogueView {
  reasons: { reason_code: string; default_item_codes: string[] }[];
  item_codes: { item_code: string }[];
}

/** Default ticks for a reason: published defaults that exist in the visible item list. */
export function defaultItemTicks(catalogue: RaiseCatalogueView, reasonCode: string): string[] {
  const visible = new Set(catalogue.item_codes.map((i) => i.item_code));
  const reason = catalogue.reasons.find((r) => r.reason_code === reasonCode);
  return (reason?.default_item_codes ?? []).filter((c) => visible.has(c));
}

export type RaisePayloadResult =
  | {
      ok: true;
      payload: { action: 'RAISE'; reason_code: string; item_codes: string[]; note?: string };
    }
  | { ok: false; message: string };

/**
 * UAT A14: the request body is built only from the ticks the officer can see, in catalogue
 * order. Nothing is added from hidden defaults, and an empty selection is refused rather than
 * silently replaced by the published defaults.
 */
export function buildRaisePayload(input: {
  catalogue: RaiseCatalogueView;
  reasonCode: string;
  ticked: readonly string[];
  note?: string;
}): RaisePayloadResult {
  const { catalogue, reasonCode, ticked } = input;
  if (!reasonCode || !catalogue.reasons.some((r) => r.reason_code === reasonCode)) {
    return { ok: false, message: 'Choose a reason from the published list' };
  }
  const tickedSet = new Set(ticked);
  const item_codes = catalogue.item_codes
    .map((i) => i.item_code)
    .filter((code) => tickedSet.has(code));
  if (item_codes.length < 1) {
    return { ok: false, message: 'Choose a reason and at least one document to request' };
  }
  const note = (input.note ?? '').trim();
  if (note && !officerNoteWithinLimit(note)) {
    return {
      ok: false,
      message: `The note is too long (limit ${OFFICER_NOTE_MAX_BYTES} bytes of plain text)`,
    };
  }
  return {
    ok: true,
    payload: {
      action: 'RAISE',
      reason_code: reasonCode,
      item_codes,
      ...(note ? { note } : {}),
    },
  };
}
