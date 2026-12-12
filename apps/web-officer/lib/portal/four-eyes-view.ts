/**
 * C1 four-eyes OVERRIDE helpers for the officer workbench.
 * Catalogue codes only — not statute. CERTIFIED=false.
 */
import {
  SAMPLE_LAB_FOUR_EYES_CATALOGUE,
  isFourEyesOverrideReason,
} from '@serviceform/m10-sample-lab/four-eyes-catalogue';

export type FourEyesOverrideOption = { value: string; label: string };

/** Published SAMPLE_LAB override reasons for the logged-override path (owner C1). */
export function overrideReasonOptions(): FourEyesOverrideOption[] {
  return SAMPLE_LAB_FOUR_EYES_CATALOGUE.override_reasons.map((r) => ({
    value: r.reason_code,
    label: `${r.label} (${r.reason_code})`,
  }));
}

export function isPublishedOverrideReason(code: unknown): code is string {
  return isFourEyesOverrideReason(code);
}

/**
 * Detect CMP-015 four-eyes override requirement from a platform error body.
 * Detail code is preferred; pointer `/override_reason_code` is a secondary signal.
 */
export function isFourEyesOverrideRequired(body: {
  error_code?: unknown;
  details?: unknown;
}): boolean {
  if (body.error_code !== 'SF-AUTH-002') return false;
  const details = body.details;
  if (!Array.isArray(details)) return false;
  return details.some((d) => {
    if (!d || typeof d !== 'object') return false;
    const row = d as { code?: unknown; pointer?: unknown };
    return row.code === 'FOUR_EYES_OVERRIDE_REQUIRED' || row.pointer === '/override_reason_code';
  });
}

export function fourEyesModeLabel(): string {
  return SAMPLE_LAB_FOUR_EYES_CATALOGUE.platform_default_mode;
}
