import {
  currentOfficer,
  isUuid,
  json,
  platform,
  relay,
  tenantIdentifyingRefusal,
} from '../../../../../../lib/portal/platform';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

/**
 * INDICATIVE rule outcome from the case's pinned rule pack. Advisory only: it never records a
 * decision, and the BFF forces the `advisory` label whatever the platform returns.
 */
export async function GET(request: Request, ctx: Ctx) {
  const tenancy = tenantIdentifyingRefusal(request);
  if (tenancy) return tenancy;
  const { id } = await ctx.params;
  const officer = await currentOfficer(request);
  if (!officer) return json(401, { error_code: 'SF-AUTH-001', message: 'Sign in to continue' });
  if (!isUuid(id)) return json(404, { error_code: 'SF-SYS-002', message: 'Not found' });
  const res = await platform('GET', `/v1/applications/${id}/rule-outcome`, {
    token: officer.token,
    from: request,
  });
  if (res.status !== 200) return relay(res);
  const b = res.body;
  const reasons = Array.isArray(b['reason_codes'])
    ? b['reason_codes'].filter((c): c is string => typeof c === 'string')
    : [];
  return json(200, {
    available: b['available'] === true,
    advisory: true,
    outcome: typeof b['outcome'] === 'string' ? b['outcome'] : null,
    reason_codes: reasons,
    rule_pack_id: typeof b['rule_pack_id'] === 'string' ? b['rule_pack_id'] : null,
    rule_version_id: typeof b['rule_version_id'] === 'string' ? b['rule_version_id'] : null,
    unavailable_reason: b['available'] === true ? null : (b['reason_code'] ?? 'UNAVAILABLE'),
    certified: false,
    g6_issued: false,
  });
}
