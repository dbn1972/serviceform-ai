/**
 * Client-safe evidence viewer helpers (UAT A6). No Node imports. Evidence is shown inline only
 * for the CMP-013 allowed types; every other type is listed without a preview.
 */

export const INLINE_VIEWABLE_TYPES = ['application/pdf', 'image/png', 'image/jpeg'] as const;

export type InlineViewKind = 'pdf' | 'image';

export function inlineViewKind(contentType: string | null | undefined): InlineViewKind | null {
  const base = (contentType ?? '').split(';')[0]?.trim().toLowerCase();
  if (base === 'application/pdf') return 'pdf';
  if (base === 'image/png' || base === 'image/jpeg') return 'image';
  return null;
}

export type EvidenceSource = 'SUBMISSION' | 'DEFICIENCY_RESPONSE';

export interface EvidenceItem {
  document_id: string;
  source: EvidenceSource;
  label: string;
  deficiency_id?: string;
  content_type: string | null;
  technically_accepted: boolean;
}

export function evidenceSourceLabel(source: EvidenceSource): string {
  return source === 'SUBMISSION' ? 'Submitted with application' : 'Re-upload after deficiency';
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Candidate document ids for a case, in review order: the submitted evidence first, then each
 * deficiency re-upload (citizen uploads only; officer notice attachments are not citizen evidence).
 * De-duplicated, UUID-shaped refs only.
 */
export function evidenceCandidates(input: {
  evidenceFileName?: unknown;
  deficiencies: readonly {
    deficiency_id: string;
    evidence?: readonly { evidence_ref: string; kind_code: string }[];
  }[];
}): { document_id: string; source: EvidenceSource; deficiency_id?: string }[] {
  const seen = new Set<string>();
  const out: { document_id: string; source: EvidenceSource; deficiency_id?: string }[] = [];
  const submitted = input.evidenceFileName;
  if (typeof submitted === 'string' && UUID_RE.test(submitted)) {
    seen.add(submitted.toLowerCase());
    out.push({ document_id: submitted, source: 'SUBMISSION' });
  }
  for (const d of input.deficiencies) {
    for (const e of d.evidence ?? []) {
      if (e.kind_code !== 'CITIZEN_UPLOAD' || !UUID_RE.test(e.evidence_ref)) continue;
      const key = e.evidence_ref.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        document_id: e.evidence_ref,
        source: 'DEFICIENCY_RESPONSE',
        deficiency_id: d.deficiency_id,
      });
    }
  }
  return out;
}
