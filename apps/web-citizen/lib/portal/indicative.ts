/**
 * Indicative (advisory) eligibility checks shared by the apply preview and the application
 * status page (UAT A15), so both show the same result for the same answers. Pure and client-safe.
 * The result is never a decision: an officer decides after verification (Constitution §20).
 */
import { getAt } from '@serviceform/ui-ux4g';

export interface IndicativeCheckDef {
  pointer: string;
  minimum: number;
  label: string;
}

export interface IndicativeResult {
  pointer: string;
  label: string;
  minimum: number;
  value: number | null;
  pass: boolean;
}

export interface IndicativeSummary {
  advisory: true;
  checks: IndicativeResult[];
}

export const INDICATIVE_NOT_A_DECISION =
  'This is an indication only, not a decision. An officer decides after verification.';

export function evaluateIndicativeChecks(
  defs: readonly IndicativeCheckDef[],
  data: unknown,
): IndicativeResult[] {
  return defs.map((def) => {
    const raw = getAt(data, def.pointer);
    const value = typeof raw === 'number' && Number.isFinite(raw) ? raw : null;
    return {
      pointer: def.pointer,
      label: def.label,
      minimum: def.minimum,
      value,
      pass: value !== null && value >= def.minimum,
    };
  });
}

export function indicativeSummary(
  defs: readonly IndicativeCheckDef[],
  data: unknown,
): IndicativeSummary | null {
  if (defs.length === 0 || data === null || data === undefined) return null;
  return { advisory: true, checks: evaluateIndicativeChecks(defs, data) };
}

export function indicativeTitle(pass: boolean): string {
  return pass ? 'Indicative check: met' : 'Indicative check: not met';
}
