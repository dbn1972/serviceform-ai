import {
  SAMPLE_LAB_LGD_DISTRICTS,
  SAMPLE_LAB_LGD_MUNICIPALITIES,
  SAMPLE_LAB_LGD_STATES,
  SAMPLE_LAB_PILOT_LGD_STATE_CODE,
  parseLgdCodeList,
} from '@serviceform/service-templates';
import {
  loadDefaultPilotStateOverlay,
  loadPilotStateManifest,
  loadTenantOverlay,
  resolveSampleLabOwnerConfig,
  resolveTenantJurisdictionScope,
  saveTenantOverlay,
} from '@serviceform/service-templates/sample-lab-dummy-resolve';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

const CATALOGUE_RE = /^IND-[A-Z]{3}-[0-9]{3}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function codesFrom(jur: Record<string, unknown>, key: string): string {
  const raw = jur[key];
  if (typeof raw === 'string') return raw;
  if (Array.isArray(raw)) return (raw as string[]).join('\n');
  return '';
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

/** GET ?tenant_id=&catalogue_id= — load overlay or SAMPLE_LAB pilot defaults. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const tenantId = url.searchParams.get('tenant_id') ?? '';
  const catalogueId = (url.searchParams.get('catalogue_id') ?? '').toUpperCase();
  if (!UUID_RE.test(tenantId) || !CATALOGUE_RE.test(catalogueId)) {
    return json(400, {
      error_code: 'SF-SYS-003',
      message: 'tenant_id (UUID) and catalogue_id (IND-XXX-000) required',
    });
  }
  const overlay = loadTenantOverlay(tenantId, catalogueId);
  const scope = resolveTenantJurisdictionScope({
    catalogueId,
    tenantId,
    environmentLabel: 'SAMPLE_LAB',
  });
  const resolved = resolveSampleLabOwnerConfig(catalogueId, overlay, 'SAMPLE_LAB');
  const manifest = loadPilotStateManifest();
  const pilot = loadDefaultPilotStateOverlay();
  return json(200, {
    overlay,
    resolved: {
      fee: resolved['fee'],
      eligibility: resolved['eligibility'],
      evidence: resolved['evidence'],
      service_time: resolved['service_time'],
      jurisdiction: resolved['jurisdiction'],
      pilot_lgd_state_code: resolved['pilot_lgd_state_code'],
      honesty_stamp: resolved['honesty_stamp'],
    },
    scope,
    pilot: {
      lgd_state_code: manifest.pilot_lgd_state_code,
      default_pilot_lgd_state_code: SAMPLE_LAB_PILOT_LGD_STATE_CODE,
      fee: pilot.fee,
      eligibility: pilot.eligibility,
      evidence: pilot.evidence,
      service_time: pilot.service_time,
      honesty_stamp: pilot.honesty_stamp,
    },
    defaults: {
      allowed_states: [...SAMPLE_LAB_LGD_STATES],
      allowed_districts: [...SAMPLE_LAB_LGD_DISTRICTS],
      allowed_municipalities: [...SAMPLE_LAB_LGD_MUNICIPALITIES],
    },
    certified: false,
    g6_issued: false,
    not_statutory: true,
  });
}

/** PUT — save tenant jurisdiction + SAMPLE_LAB_DUMMY fee/eligibility/evidence/SLA overlay. */
export async function PUT(request: Request) {
  const raw = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!raw) return json(400, { error_code: 'SF-SYS-003', message: 'JSON body required' });
  const tenantId = typeof raw['tenant_id'] === 'string' ? raw['tenant_id'] : '';
  const catalogueId =
    typeof raw['catalogue_id'] === 'string' ? raw['catalogue_id'].toUpperCase() : '';
  if (!UUID_RE.test(tenantId) || !CATALOGUE_RE.test(catalogueId)) {
    return json(400, {
      error_code: 'SF-SYS-003',
      message: 'tenant_id (UUID) and catalogue_id (IND-XXX-000) required',
    });
  }
  const jur = (raw['jurisdiction'] ?? {}) as Record<string, unknown>;
  const allowed_states = parseLgdCodeList(codesFrom(jur, 'allowed_states'));
  const allowed_districts = parseLgdCodeList(codesFrom(jur, 'allowed_districts'));
  const allowed_municipalities = parseLgdCodeList(codesFrom(jur, 'allowed_municipalities'));
  if (
    allowed_states.length < 1 ||
    allowed_districts.length < 1 ||
    allowed_municipalities.length < 1
  ) {
    return json(400, {
      error_code: 'SF-SYS-003',
      message:
        'Provide at least one LGD code for allowed_states, allowed_districts, and allowed_municipalities',
    });
  }
  try {
    const binding =
      typeof raw['tenant_service_binding_id'] === 'string' && raw['tenant_service_binding_id']
        ? raw['tenant_service_binding_id']
        : null;
    const jurisdiction_code =
      typeof raw['jurisdiction_code'] === 'string' && raw['jurisdiction_code'].trim()
        ? raw['jurisdiction_code'].trim().toUpperCase()
        : (allowed_states[0] ?? SAMPLE_LAB_PILOT_LGD_STATE_CODE);
    const pilot_state_or_jurisdiction =
      typeof jur['pilot_state_or_jurisdiction'] === 'string' &&
      jur['pilot_state_or_jurisdiction'].trim()
        ? String(jur['pilot_state_or_jurisdiction']).trim().toUpperCase()
        : jurisdiction_code;
    const fee = asRecord(raw['fee']);
    const eligibility = asRecord(raw['eligibility']);
    const evidence = asRecord(raw['evidence']);
    const service_time = asRecord(raw['service_time']);
    const legal_basis = asRecord(raw['legal_basis']);
    const overlay = saveTenantOverlay({
      tenant_id: tenantId,
      catalogue_id: catalogueId,
      environment_label: 'SAMPLE_LAB',
      jurisdiction_code,
      jurisdiction: {
        pilot_state_or_jurisdiction,
        allowed_states,
        allowed_districts,
        allowed_municipalities,
      },
      ...(fee ? { fee } : {}),
      ...(eligibility ? { eligibility } : {}),
      ...(evidence ? { evidence } : {}),
      ...(service_time ? { service_time } : {}),
      ...(legal_basis ? { legal_basis } : {}),
      ...(binding ? { tenant_service_binding_id: binding } : {}),
    });
    return json(200, {
      overlay,
      certified: false,
      g6_issued: false,
      not_statutory: true,
      honesty_stamp: 'SAMPLE_LAB_DUMMY · tenant overlay · not statute',
    });
  } catch (err) {
    return json(400, {
      error_code: 'SF-SYS-003',
      message: err instanceof Error ? err.message : 'overlay refused',
    });
  }
}
