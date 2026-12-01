import type { RequestContext } from '@serviceform/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { AdvisoryRuleOutcome } from './rules.js';

/**
 * UAT A6: `GET /v1/applications/:applicationId/rule-outcome` — INDICATIVE rule outcome for the
 * officer review screen. The case's pinned Studio RULES pack runs on the CMP-008 engine and the
 * response is always labelled `advisory: true`. It never records or implies a decision:
 * APPROVE/REJECT remain HUMAN CMP-015 commands (Constitution #20). Officer-only; CMP-015 (OPA +
 * RLS) authorises the case and working-data reads first, so a foreign or unreadable case never
 * reaches the engine. Nothing is persisted. CERTIFIED=false.
 */

export interface RuleAdvisoryEvaluator {
  evaluateAdvisory(
    ctx: { tenant_id: string; correlation_id: string },
    applicationId: string,
  ): Promise<AdvisoryRuleOutcome>;
}

interface CaseReaderLike {
  getApplication(ctx: unknown, id: unknown): Promise<{ status: number; body: unknown }>;
  getWorkingData(ctx: unknown, id: unknown): Promise<{ status: number; body: unknown }>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function errorBody(code: string, message: string, correlationId: string) {
  return { error_code: code, message, correlation_id: correlationId };
}

function mapFailure(err: unknown): { status: number; code: string } {
  const e = err as { statusCode?: unknown; code?: unknown } | null;
  const status = typeof e?.statusCode === 'number' ? e.statusCode : 500;
  const code = typeof e?.code === 'string' ? e.code : 'SF-SYS-001';
  return { status, code };
}

function refusalCode(err: unknown): string {
  const details = (err as { details?: { code?: unknown }[] } | null)?.details;
  const code = details?.[0]?.code;
  return typeof code === 'string' ? code : 'RULE_EVALUATION_UNAVAILABLE';
}

export async function registerLabRuleAdvisoryRoutes(
  app: FastifyInstance,
  opts: {
    cases: () => CaseReaderLike | undefined;
    evaluator: () => RuleAdvisoryEvaluator | undefined;
    resolveContext: (request: FastifyRequest) => Promise<RequestContext | null>;
  },
): Promise<void> {
  app.get<{ Params: { applicationId: string } }>(
    '/v1/applications/:applicationId/rule-outcome',
    async (request, reply) => {
      const send = (status: number, body: unknown) =>
        reply.code(status).header('cache-control', 'no-store').send(body);
      const ctx = await opts.resolveContext(request);
      if (!ctx) return send(401, errorBody('SF-AUTH-001', 'Authentication required', request.id));
      if (ctx.actor.type !== 'OFFICER' || !ctx.tenant_id) {
        return send(
          403,
          errorBody('SF-AUTH-002', 'Insufficient authorization', ctx.correlation_id),
        );
      }
      const { applicationId } = request.params;
      if (!UUID.test(applicationId)) {
        return send(400, errorBody('SF-SYS-003', 'Request validation failed', ctx.correlation_id));
      }
      const id = applicationId.toLowerCase();
      const cases = opts.cases();
      if (!cases) {
        return send(
          503,
          errorBody('SF-SYS-004', 'Service temporarily unavailable', ctx.correlation_id),
        );
      }
      try {
        const [application, working] = await Promise.all([
          cases.getApplication(ctx, id),
          cases.getWorkingData(ctx, id),
        ]);
        if (application.status !== 200 || working.status !== 200) {
          const status = application.status !== 200 ? application.status : working.status;
          return send(
            status,
            errorBody('SF-SYS-002', 'Resource or route not found', ctx.correlation_id),
          );
        }
      } catch (err) {
        const failure = mapFailure(err);
        return send(failure.status, errorBody(failure.code, 'Request refused', ctx.correlation_id));
      }
      const evaluator = opts.evaluator();
      if (!evaluator) {
        return send(200, { available: false, reason_code: 'RULES_NOT_MOUNTED', advisory: true });
      }
      try {
        const outcome = await evaluator.evaluateAdvisory(
          { tenant_id: ctx.tenant_id, correlation_id: ctx.correlation_id },
          id,
        );
        return send(200, { available: true, ...outcome });
      } catch (err) {
        return send(200, { available: false, reason_code: refusalCode(err), advisory: true });
      }
    },
  );
}
