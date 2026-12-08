import type { CertificateTemplate, PolicyFacts } from './types';

/**
 * SAMPLE_LAB sample parameters (configurable) — browser-safe catalogue helpers.
 * Defaults are starting lab values only — editable per tenant; not locked statute.
 * File-backed resolve lives in `./sample-lab-dummy-resolve` (Node-only; not re-exported here).
 * Not for production. CERTIFIED=false, G6=false.
 * Fail-closed outside environment_label === SAMPLE_LAB.
 */

export const SAMPLE_LAB_DUMMY_KIND = 'SAMPLE_LAB_DUMMY' as const;
export const SAMPLE_LAB_ENVIRONMENT = 'SAMPLE_LAB' as const;

/**
 * Default SAMPLE_LAB pilot LGD state code (config constant — not a place name).
 * Authoritative copy also lives in `templates/.../pilot-state/manifest.json`.
 */
export const SAMPLE_LAB_PILOT_LGD_STATE_CODE = 'LGD-S-01' as const;

/** Catalogue-facing policy facts: SAMPLE_LAB sample parameters (configurable per tenant). */
export const SAMPLE_LAB_DUMMY_POLICY_FACTS: PolicyFacts = {
  // Fee/SLA keep citizen-scannable `SAMPLE_LAB sample · …` shape; pilot LGD is in source + overlays.
  fee: 'SAMPLE_LAB sample · ₹9.99 (configurable per tenant)',
  service_time: 'SAMPLE_LAB sample · 15 working days (configurable per tenant)',
  eligibility: 'SAMPLE_LAB sample parameters (configurable) — eligibility; pilot LGD-S-01',
  evidence: 'SAMPLE_LAB sample parameters (configurable) — evidence; pilot LGD-S-01',
  source:
    'templates/certificate-packs/sample-lab-dummy/pilot-state/LGD-S-01.json (SAMPLE_LAB_DUMMY; CMP-052 tenant-overridable; clone for new LGD states)',
};

export interface SampleLabPilotStateManifest {
  policy_kind: typeof SAMPLE_LAB_DUMMY_KIND;
  pilot_lgd_state_code: string;
  overlay_ref: string;
  not_for_production?: true;
  not_statutory?: true;
  certified?: false;
  g6?: false;
}

/** Pilot-state overlay keyed by LGD state code (fee / eligibility / evidence / SLA + scope). */
export interface SampleLabPilotStateOverlay {
  policy_kind: typeof SAMPLE_LAB_DUMMY_KIND;
  lgd_state_code: string;
  honesty_stamp?: string;
  jurisdiction: SampleLabJurisdictionOverlay & {
    allowed_states: string[];
    allowed_districts: string[];
    allowed_municipalities: string[];
  };
  legal_basis?: Record<string, unknown>;
  eligibility: Record<string, unknown>;
  evidence: Record<string, unknown>;
  fee: Record<string, unknown>;
  service_time: Record<string, unknown>;
  [key: string]: unknown;
}

export type SampleLabDummyDefaults = Record<string, unknown> & {
  policy_kind: typeof SAMPLE_LAB_DUMMY_KIND;
  not_for_production: true;
  not_statutory: true;
  certified: false;
  g6: false;
};

export interface SampleLabJurisdictionOverlay {
  pilot_state_or_jurisdiction?: string;
  issuing_authority_designation?: string;
  /** LGD-like state codes allowed for this tenant+offering (not display names). */
  allowed_states?: string[];
  /** LGD-like district codes allowed for this tenant+offering (not display names). */
  allowed_districts?: string[];
  /** LGD local-body / ULB (municipality) codes allowed for this tenant+offering. */
  allowed_municipalities?: string[];
}

export interface SampleLabTenantOverlay {
  tenant_id: string;
  catalogue_id: string;
  tenant_service_binding_id?: string;
  jurisdiction_code?: string;
  environment_label?: typeof SAMPLE_LAB_ENVIRONMENT;
  jurisdiction?: SampleLabJurisdictionOverlay;
  legal_basis?: Record<string, unknown>;
  eligibility?: Record<string, unknown>;
  evidence?: Record<string, unknown>;
  fee?: Record<string, unknown>;
  service_time?: Record<string, unknown>;
  credential?: Record<string, unknown>;
  notifications?: Record<string, unknown>;
  access?: Record<string, unknown>;
}

export interface PerIdOwnerConfigOverlay {
  catalogue_id: string;
  defaults_ref: string;
  policy_kind: typeof SAMPLE_LAB_DUMMY_KIND;
  not_for_production: true;
  not_statutory: true;
  credential?: Record<string, unknown>;
  notifications?: Record<string, unknown>;
  [key: string]: unknown;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Deep-merge plain objects; arrays and scalars from `patch` replace. */
export function deepMerge<T extends Record<string, unknown>>(
  base: T,
  ...patches: Array<Record<string, unknown> | undefined | null>
): T {
  const out: Record<string, unknown> = { ...base };
  for (const patch of patches) {
    if (!patch) continue;
    for (const [key, value] of Object.entries(patch)) {
      if (key === '_comment') continue;
      const prev = out[key];
      if (isPlainObject(prev) && isPlainObject(value)) {
        out[key] = deepMerge(prev, value);
      } else {
        out[key] = value;
      }
    }
  }
  return out as T;
}

/** True when this environment may consume SAMPLE_LAB sample parameters. */
export function sampleLabDummyAllowed(environmentLabel: string | undefined | null): boolean {
  return environmentLabel === SAMPLE_LAB_ENVIRONMENT;
}

/**
 * Fail-closed gate: SAMPLE_LAB sample parameters must not leak into UAT/PREPROD/PRODUCTION.
 */
export function assertSampleLabDummyAllowed(environmentLabel: string | undefined | null): void {
  if (!sampleLabDummyAllowed(environmentLabel)) {
    throw new Error(
      'SAMPLE_LAB_DUMMY policy refused outside SAMPLE_LAB (fail-closed; not for production)',
    );
  }
}

/** True when catalogue policy facts are SAMPLE_LAB sample parameters (not POLICY_INPUT_REQUIRED). */
export function usesSampleLabDummyPolicy(template: CertificateTemplate): boolean {
  const { fee, service_time, eligibility, evidence, source } = template.policy;
  // Accept prior "SAMPLE_LAB DUMMY" copy and current "SAMPLE_LAB sample" wording.
  return [fee, service_time, eligibility, evidence, source].some(
    (v) =>
      v.includes('SAMPLE_LAB DUMMY') ||
      v.includes('SAMPLE_LAB sample') ||
      v.includes(SAMPLE_LAB_DUMMY_KIND),
  );
}
