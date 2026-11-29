/**
 * SIMULATED CMP-039 adapter for SAMPLE_LAB / unit tests (INT-013).
 * Never used as a REAL provider path. Fail-closed when asked for binding outcomes.
 */

import { randomUUID } from 'node:crypto';
import type { RequestContext } from '@serviceform/contracts';
import { assertsBindingDecisionText } from './decision-boundary.js';
import type {
  AiGatewayPort,
  GatewayInvokeRequest,
  GatewayInvokeResult,
} from './gateway-port.js';

export interface SimulatedGatewayOptions {
  /** Fixed assistive reply; defaults to a safe form-help stub. */
  reply?: string;
  /** Force failure kind for negative tests. */
  fail?: GatewayInvokeResult & { ok: false };
}

export class SimulatedAiGateway implements AiGatewayPort {
  constructor(private readonly options: SimulatedGatewayOptions = {}) {}

  async invoke(
    _ctx: RequestContext,
    request: GatewayInvokeRequest,
    signal: AbortSignal,
  ): Promise<GatewayInvokeResult> {
    void _ctx;
    if (signal.aborted) {
      return { ok: false, kind: 'TIMEOUT', reason_code: 'ABORTED' };
    }
    if (this.options.fail) return this.options.fail;

    const draft =
      this.options.reply ??
      `Assistive help for purpose=${request.purpose}. This is not a statutory decision.`;

    if (assertsBindingDecisionText(draft)) {
      return { ok: false, kind: 'UNSAFE', reason_code: 'STATUTORY_DECISION_OUTPUT' };
    }

    for (const value of Object.values(request.variables)) {
      if (assertsBindingDecisionText(value)) {
        return { ok: false, kind: 'UNSAFE', reason_code: 'STATUTORY_DECISION_INPUT' };
      }
    }

    return {
      ok: true,
      request_id: randomUUID(),
      model: request.model ?? {
        provider_id: 'simulated',
        model_id: 'm12-assist',
        model_version: '1.0.0',
      },
      output_text: draft,
      prompt_hash: `sha256:${'a'.repeat(64)}`,
      advisory_only: true,
      statutory_decision: false,
    };
  }
}
