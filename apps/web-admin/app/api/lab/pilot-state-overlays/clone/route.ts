import { isLgdLikeCode } from '@serviceform/service-templates';
import { clonePilotStateOverlay } from '@serviceform/service-templates/sample-lab-dummy-resolve';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function asStringArray(value: unknown): string[] | undefined {
  if (typeof value === 'string') {
    return value
      .split(/[\s,;]+/)
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
  }
  if (Array.isArray(value)) {
    return value
      .filter((v): v is string => typeof v === 'string')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
  }
  return undefined;
}

/**
 * POST — clone SAMPLE_LAB_DUMMY pilot overlay to a new LGD state code.
 * Optional apply_tenant stamps tenant overlays (skips Residence). Not statute.
 */
export async function POST(request: Request) {
  const raw = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!raw) return json(400, { error_code: 'SF-SYS-003', message: 'JSON body required' });
  const to =
    typeof raw['to_lgd_state_code'] === 'string'
      ? raw['to_lgd_state_code'].trim().toUpperCase()
      : '';
  const from =
    typeof raw['from_lgd_state_code'] === 'string'
      ? raw['from_lgd_state_code'].trim().toUpperCase()
      : undefined;
  if (!to || !isLgdLikeCode(to)) {
    return json(400, {
      error_code: 'SF-SYS-003',
      message: 'to_lgd_state_code must be an LGD-like code',
    });
  }
  if (from && !isLgdLikeCode(from)) {
    return json(400, {
      error_code: 'SF-SYS-003',
      message: 'from_lgd_state_code must be an LGD-like code',
    });
  }
  const applyTenant =
    typeof raw['apply_tenant_id'] === 'string' && UUID_RE.test(raw['apply_tenant_id'])
      ? raw['apply_tenant_id']
      : undefined;
  const feePaise =
    typeof raw['fee_amount_minor_units'] === 'number' ? raw['fee_amount_minor_units'] : undefined;
  const slaDays =
    typeof raw['processing_days_working'] === 'number' ? raw['processing_days_working'] : undefined;
  try {
    const districts = asStringArray(raw['allowed_districts']);
    const municipalities = asStringArray(raw['allowed_municipalities']);
    const result = clonePilotStateOverlay({
      toLgdStateCode: to,
      overwrite: raw['overwrite'] === true,
      environmentLabel: 'SAMPLE_LAB',
      ...(from ? { fromLgdStateCode: from } : {}),
      ...(districts && districts.length > 0 ? { allowedDistricts: districts } : {}),
      ...(municipalities && municipalities.length > 0
        ? { allowedMunicipalities: municipalities }
        : {}),
      ...(applyTenant ? { applyTenantId: applyTenant } : {}),
      ...(feePaise !== undefined
        ? {
            fee: {
              currency: 'INR',
              amount_minor_units: feePaise,
              fee_schedule_ref: `SAMPLE_LAB_DUMMY_FEE_SCHEDULE_${to.replace(/-/g, '_')}`,
            },
          }
        : {}),
      ...(slaDays !== undefined
        ? {
            service_time: {
              processing_days_working: slaDays,
              clock_start_event: 'APPLICATION_SUBMITTED',
            },
          }
        : {}),
    });
    return json(200, {
      ...result,
      certified: false,
      g6_issued: false,
      not_statutory: true,
    });
  } catch (err) {
    return json(400, {
      error_code: 'SF-SYS-003',
      message: err instanceof Error ? err.message : 'clone refused',
    });
  }
}
