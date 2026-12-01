/**
 * Officer BFF for case evidence (UAT A6). Server-only. Documents are reachable only when the
 * case itself references them (submitted evidence or a deficiency re-upload), the officer can
 * read the case, and CMP-013 (OPA DOCUMENT_READ/ACCESS, RLS, audit) lets them through. Bytes are
 * never cached; only PDF/PNG/JPEG are ever relayed.
 */
import { listDeficiencies } from './deficiency';
import { evidenceCandidates, inlineViewKind, type EvidenceItem } from './evidence-view';
import {
  platform,
  platformBytes,
  simulationAllowed,
  type Officer,
  type PlatformResponse,
} from './platform';

interface DocumentMeta {
  document_id: string;
  status: string;
  technically_accepted: boolean;
  content_type: string | null;
  application_ref: string | null;
}

async function readMeta(officer: Officer, documentId: string): Promise<DocumentMeta | null> {
  const res = await platform('GET', `/v1/documents/${documentId}`, { token: officer.token });
  if (res.status !== 200) return null;
  const b = res.body;
  return {
    document_id: documentId,
    status: typeof b['status'] === 'string' ? b['status'] : 'UNKNOWN',
    technically_accepted: b['technically_accepted'] === true,
    content_type: typeof b['content_type'] === 'string' ? b['content_type'] : null,
    application_ref: typeof b['application_ref'] === 'string' ? b['application_ref'] : null,
  };
}

export async function listCaseEvidence(
  officer: Officer,
  applicationId: string,
  workingData: Record<string, unknown> | null,
): Promise<{ ok: true; items: EvidenceItem[] } | { ok: false; res: PlatformResponse }> {
  const listed = await listDeficiencies(officer, applicationId);
  if (!listed.ok) return { ok: false, res: listed.res };
  const candidates = evidenceCandidates({
    evidenceFileName: workingData?.['evidence_file_name'],
    deficiencies: listed.deficiencies,
  });
  const items: EvidenceItem[] = [];
  for (const c of candidates) {
    const meta = await readMeta(officer, c.document_id);
    if (meta?.application_ref && meta.application_ref !== applicationId) continue;
    items.push({
      document_id: c.document_id,
      source: c.source,
      label: c.source === 'SUBMISSION' ? 'Submitted evidence' : 'Deficiency re-upload',
      ...(c.deficiency_id ? { deficiency_id: c.deficiency_id } : {}),
      content_type: meta?.content_type ?? null,
      technically_accepted: meta?.technically_accepted === true && meta.status === 'AVAILABLE',
    });
  }
  return { ok: true, items };
}

export type EvidenceBytes =
  { ok: true; bytes: Uint8Array; contentType: string } | { ok: false; status: number };

/** Resolves bytes for a case-referenced, technically accepted document of an allowed type. */
export async function readCaseEvidenceBytes(
  officer: Officer,
  applicationId: string,
  workingData: Record<string, unknown> | null,
  documentId: string,
  from: Request,
): Promise<EvidenceBytes> {
  const listed = await listCaseEvidence(officer, applicationId, workingData);
  if (!listed.ok) return { ok: false, status: listed.res.status };
  const item = listed.items.find((i) => i.document_id.toLowerCase() === documentId.toLowerCase());
  if (!item || !item.technically_accepted || !inlineViewKind(item.content_type)) {
    return { ok: false, status: 404 };
  }
  const contentType = (item.content_type ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
  if (simulationAllowed()) {
    const got = await platformBytes(`/v1/simulated/document-reads/${item.document_id}`, {
      token: officer.token,
      from,
    });
    return got.status === 200 && got.bytes
      ? { ok: true, bytes: got.bytes, contentType }
      : { ok: false, status: got.status === 200 ? 404 : got.status };
  }
  const access = await platform('GET', `/v1/documents/${item.document_id}/access`, {
    token: officer.token,
    from,
  });
  const url = (access.body['access'] as { url?: unknown } | undefined)?.url;
  if (access.status !== 200 || typeof url !== 'string' || !url.startsWith('https://')) {
    return { ok: false, status: access.status === 200 ? 502 : access.status };
  }
  return fetchPresigned(url, contentType);
}

async function fetchPresigned(url: string, contentType: string): Promise<EvidenceBytes> {
  try {
    const res = await fetch(url, { redirect: 'error', cache: 'no-store' });
    if (res.status !== 200) return { ok: false, status: 502 };
    return { ok: true, bytes: new Uint8Array(await res.arrayBuffer()), contentType };
  } catch {
    return { ok: false, status: 503 };
  }
}
