import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { SimulatedAiGateway } from '@serviceform/ai-assistants';
import { DenyAllAuthz, type AuthorizationPort } from './authz.js';
import {
  assertNoTenantIdentifyingHeaders,
  requireTenantContext,
  type RequestContext,
} from './context.js';
import { Cmp010Error } from './errors.js';
import { MemoryAssistSessionRepository } from './repo/memory.js';
import type { AiGatewayPort } from './ports/gateway.js';
import { FormAssistantService } from './service/form-assistant.js';

export interface FormAssistRouteOptions {
  resolveContext: (
    headers: Readonly<Record<string, string | string[] | undefined>>,
  ) => Promise<RequestContext | null>;
  authz?: AuthorizationPort;
  gateway?: AiGatewayPort;
  service?: FormAssistantService;
}

function mapError(err: unknown, reply: { code: (n: number) => { send: (b: unknown) => unknown } }) {
  if (err instanceof Cmp010Error) {
    return reply.code(err.statusCode).send({
      error_code: err.code,
      message: err.message,
      details: err.details,
    });
  }
  return reply.code(500).send({ error_code: 'SF-SYS-001', message: 'Unexpected server error' });
}

export const formAssistRoutes: FastifyPluginAsync<FormAssistRouteOptions> = async (
  app: FastifyInstance,
  opts,
) => {
  const authz = opts.authz ?? new DenyAllAuthz();
  const gateway = opts.gateway ?? new SimulatedAiGateway();
  const service =
    opts.service ??
    new FormAssistantService({
      repo: new MemoryAssistSessionRepository(),
      authz,
      gateway,
    });

  app.post('/v1/form-assist/sessions', async (req, reply) => {
    try {
      assertNoTenantIdentifyingHeaders(req.headers);
      const ctx = requireTenantContext(await opts.resolveContext(req.headers));
      const body = (req.body ?? {}) as {
        form_version_ref?: string;
        field_code?: string;
      };
      const idem =
        typeof req.headers['idempotency-key'] === 'string'
          ? req.headers['idempotency-key']
          : undefined;
      if (!idem || !body.form_version_ref || !body.field_code) {
        throw new Cmp010Error('SF-SYS-003', {
          details: [{ code: 'MISSING_REQUIRED_FIELDS' }],
        });
      }
      const view = await service.createSession(ctx, {
        form_version_ref: body.form_version_ref,
        field_code: body.field_code,
        idempotency_key: idem,
      });
      return reply.code(201).send(view);
    } catch (err) {
      return mapError(err, reply);
    }
  });

  app.get('/v1/form-assist/sessions/:id', async (req, reply) => {
    try {
      assertNoTenantIdentifyingHeaders(req.headers);
      const ctx = requireTenantContext(await opts.resolveContext(req.headers));
      const { id } = req.params as { id: string };
      const view = await service.getSession(ctx, id);
      return reply.code(200).send(view);
    } catch (err) {
      return mapError(err, reply);
    }
  });

  app.post('/v1/form-assist/sessions/:id/invoke', async (req, reply) => {
    try {
      assertNoTenantIdentifyingHeaders(req.headers);
      const ctx = requireTenantContext(await opts.resolveContext(req.headers));
      const { id } = req.params as { id: string };
      const body = (req.body ?? {}) as {
        assist_kind?: string;
        allowed_suggestion_codes?: string[];
        locale?: string;
      };
      if (!body.assist_kind) {
        throw new Cmp010Error('SF-SYS-003', {
          details: [{ code: 'MISSING_ASSIST_KIND' }],
        });
      }
      const view = await service.invoke(ctx, {
        session_id: id,
        assist_kind: body.assist_kind,
        ...(body.allowed_suggestion_codes
          ? { allowed_suggestion_codes: body.allowed_suggestion_codes }
          : {}),
        ...(body.locale ? { locale: body.locale } : {}),
      });
      return reply.code(200).send(view);
    } catch (err) {
      return mapError(err, reply);
    }
  });
};
