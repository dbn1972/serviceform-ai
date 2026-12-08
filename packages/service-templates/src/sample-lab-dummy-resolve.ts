/**
 * Node-only SAMPLE_LAB sample-parameter resolve (reads owner-config JSON from disk).
 * Do not import from Next.js client bundles — use `@serviceform/service-templates/sample-lab-dummy-resolve`.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SAMPLE_LAB_DUMMY_KIND,
  SAMPLE_LAB_ENVIRONMENT,
  SAMPLE_LAB_PILOT_LGD_STATE_CODE,
  assertSampleLabDummyAllowed,
  deepMerge,
  type PerIdOwnerConfigOverlay,
  type SampleLabDummyDefaults,
  type SampleLabPilotStateManifest,
  type SampleLabPilotStateOverlay,
  type SampleLabTenantOverlay,
} from './sample-lab-dummy';
import {
  extractJurisdictionScope,
  isLgdLikeCode,
  resolveJurisdictionScope,
  type JurisdictionScope,
} from './jurisdiction-scope';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const DEFAULTS_PATH = join(ROOT, 'templates/certificate-packs/sample-lab-dummy/defaults.json');
const PILOT_STATE_DIR = join(ROOT, 'templates/certificate-packs/sample-lab-dummy/pilot-state');
const PILOT_MANIFEST_PATH = join(PILOT_STATE_DIR, 'manifest.json');
const TENANT_OVERLAY_ROOT = join(ROOT, 'fixtures/lab/platform/tenant-overlays');

export function loadSampleLabDummyDefaults(): SampleLabDummyDefaults {
  const raw = JSON.parse(readFileSync(DEFAULTS_PATH, 'utf8')) as SampleLabDummyDefaults;
  if (raw.policy_kind !== SAMPLE_LAB_DUMMY_KIND) {
    throw new Error(`defaults.json policy_kind must be ${SAMPLE_LAB_DUMMY_KIND}`);
  }
  return raw;
}

export function loadPilotStateManifest(): SampleLabPilotStateManifest {
  const raw = JSON.parse(readFileSync(PILOT_MANIFEST_PATH, 'utf8')) as SampleLabPilotStateManifest;
  if (raw.policy_kind !== SAMPLE_LAB_DUMMY_KIND) {
    throw new Error(`pilot-state manifest policy_kind must be ${SAMPLE_LAB_DUMMY_KIND}`);
  }
  if (!isLgdLikeCode(raw.pilot_lgd_state_code)) {
    throw new Error(`pilot_lgd_state_code must be LGD-like: ${raw.pilot_lgd_state_code}`);
  }
  return raw;
}

function pilotOverlayPath(lgdStateCode: string): string {
  return join(PILOT_STATE_DIR, `${lgdStateCode.toUpperCase()}.json`);
}

/** Load a SAMPLE_LAB pilot-state overlay by LGD state code (no place names). */
export function loadPilotStateOverlay(lgdStateCode: string): SampleLabPilotStateOverlay | null {
  const code = lgdStateCode.trim().toUpperCase();
  if (!isLgdLikeCode(code)) {
    throw new Error(`Invalid LGD-like state code: ${lgdStateCode}`);
  }
  const path = pilotOverlayPath(code);
  if (!existsSync(path)) return null;
  const raw = JSON.parse(readFileSync(path, 'utf8')) as SampleLabPilotStateOverlay;
  if (raw.policy_kind !== SAMPLE_LAB_DUMMY_KIND) {
    throw new Error(`pilot overlay ${code} policy_kind must be ${SAMPLE_LAB_DUMMY_KIND}`);
  }
  if (raw.lgd_state_code.toUpperCase() !== code) {
    throw new Error(`pilot overlay lgd_state_code ${raw.lgd_state_code} !== ${code}`);
  }
  return raw;
}

/** Default SAMPLE_LAB pilot overlay (manifest.pilot_lgd_state_code, currently LGD-S-01). */
export function loadDefaultPilotStateOverlay(): SampleLabPilotStateOverlay {
  const manifest = loadPilotStateManifest();
  const overlay = loadPilotStateOverlay(manifest.pilot_lgd_state_code);
  if (!overlay) {
    throw new Error(
      `Default pilot overlay missing for ${manifest.pilot_lgd_state_code} (SAMPLE_LAB_DUMMY)`,
    );
  }
  return overlay;
}

/** Policy slots pulled from a pilot overlay into resolve / tenant stamp (no meta fields). */
export function pilotOverlayPolicyFields(
  pilot: SampleLabPilotStateOverlay,
): Record<string, unknown> {
  const {
    policy_kind: _pk,
    lgd_state_code: _lgd,
    honesty_stamp: _hs,
    not_for_production: _nfp,
    not_statutory: _ns,
    certified: _c,
    g6: _g6,
    self_certified: _sc,
    _comment: _cm,
    ...fields
  } = pilot as SampleLabPilotStateOverlay & Record<string, unknown>;
  return fields;
}

const HANDCRAFTED_OWNER_CONFIG: Record<string, string> = {
  'IND-SOC-031': 'templates/income-certificate/owner-config.json',
};

export function loadPerIdOwnerConfig(catalogueId: string): PerIdOwnerConfigOverlay | null {
  const relative =
    HANDCRAFTED_OWNER_CONFIG[catalogueId] ??
    `templates/certificate-packs/${catalogueId.toLowerCase()}/owner-config.json`;
  const path = join(ROOT, relative);
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, 'utf8')) as PerIdOwnerConfigOverlay;
}

function overlayPath(tenantId: string, catalogueId: string): string {
  return join(TENANT_OVERLAY_ROOT, tenantId, `${catalogueId.toUpperCase()}.json`);
}

/** Load a persisted SAMPLE_LAB tenant/TSB overlay (any catalogue offering id). */
export function loadTenantOverlay(
  tenantId: string,
  catalogueId: string,
): SampleLabTenantOverlay | null {
  const path = overlayPath(tenantId, catalogueId);
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, 'utf8')) as SampleLabTenantOverlay;
}

/**
 * Persist a SAMPLE_LAB tenant/TSB overlay for any catalogue offering
 * (Certificate, Licence, Permit, Registration, …). Fail-closed outside SAMPLE_LAB.
 */
export function saveTenantOverlay(overlay: SampleLabTenantOverlay): SampleLabTenantOverlay {
  assertSampleLabDummyAllowed(overlay.environment_label ?? SAMPLE_LAB_ENVIRONMENT);
  if (!/^[0-9a-f-]{36}$/i.test(overlay.tenant_id)) {
    throw new Error('tenant_id must be a UUID');
  }
  if (!/^IND-[A-Z]{3}-[0-9]{3}$/.test(overlay.catalogue_id)) {
    throw new Error('catalogue_id must match IND-XXX-000');
  }
  const dir = join(TENANT_OVERLAY_ROOT, overlay.tenant_id);
  mkdirSync(dir, { recursive: true });
  const stored: SampleLabTenantOverlay = {
    ...overlay,
    catalogue_id: overlay.catalogue_id.toUpperCase(),
    environment_label: SAMPLE_LAB_ENVIRONMENT,
  };
  writeFileSync(
    overlayPath(overlay.tenant_id, stored.catalogue_id),
    `${JSON.stringify(stored, null, 2)}\n`,
  );
  return stored;
}

export interface ClonePilotStateOverlayInput {
  /** Source pilot LGD state code (defaults to manifest pilot). */
  fromLgdStateCode?: string;
  /** Target pilot LGD state code for the clone (required). */
  toLgdStateCode: string;
  /** Override allowed districts on the clone (LGD codes). */
  allowedDistricts?: string[];
  /** Override allowed municipalities / ULBs on the clone (LGD codes). */
  allowedMunicipalities?: string[];
  /** Optional fee / eligibility / evidence / SLA patches after clone. */
  fee?: Record<string, unknown>;
  eligibility?: Record<string, unknown>;
  evidence?: Record<string, unknown>;
  service_time?: Record<string, unknown>;
  legal_basis?: Record<string, unknown>;
  /** When set, stamp tenant overlays for every catalogue under this tenant (skip Residence). */
  applyTenantId?: string;
  /** Catalogue ids to stamp; default = all existing overlays under applyTenantId, else certificate stubs needing overlays. */
  catalogueIds?: string[];
  /** Overwrite existing target pilot file (default false). */
  overwrite?: boolean;
  environmentLabel?: string | null;
}

export interface ClonePilotStateOverlayResult {
  from_lgd_state_code: string;
  to_lgd_state_code: string;
  pilot_overlay_path: string;
  pilot_overlay: SampleLabPilotStateOverlay;
  tenant_overlays_written: number;
  honesty_stamp: string;
  certified: false;
  g6: false;
  not_statutory: true;
}

function rewritePilotLabels(value: unknown, fromCode: string, toCode: string): unknown {
  if (typeof value === 'string') {
    return value
      .split(fromCode)
      .join(toCode)
      .split(fromCode.replace(/-/g, '_'))
      .join(toCode.replace(/-/g, '_'));
  }
  if (Array.isArray(value)) {
    return value.map((item) => rewritePilotLabels(item, fromCode, toCode));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = rewritePilotLabels(v, fromCode, toCode);
    }
    return out;
  }
  return value;
}

/**
 * Clone/pull a SAMPLE_LAB pilot-state overlay to a new LGD state code, then optionally
 * stamp tenant overlays. No jurisdiction *names* — codes only. No new backend per state.
 */
export function clonePilotStateOverlay(
  input: ClonePilotStateOverlayInput,
): ClonePilotStateOverlayResult {
  assertSampleLabDummyAllowed(input.environmentLabel ?? SAMPLE_LAB_ENVIRONMENT);
  const manifest = loadPilotStateManifest();
  const fromCode = (input.fromLgdStateCode ?? manifest.pilot_lgd_state_code).trim().toUpperCase();
  const toCode = input.toLgdStateCode.trim().toUpperCase();
  if (!isLgdLikeCode(fromCode) || !isLgdLikeCode(toCode)) {
    throw new Error('from/to LGD state codes must be LGD-like identifiers');
  }
  if (fromCode === toCode && !input.overwrite) {
    throw new Error(
      `Clone target ${toCode} matches source; pass overwrite or a different --to code`,
    );
  }
  const source = loadPilotStateOverlay(fromCode);
  if (!source) {
    throw new Error(`Source pilot overlay not found for ${fromCode}`);
  }
  const targetPath = pilotOverlayPath(toCode);
  // Avoid existsSync→writeFileSync TOCTOU (CodeQL js/file-system-race): use exclusive create
  // when overwrite is false; truncate-write when overwrite is true.
  const writeFlag = input.overwrite || fromCode === toCode ? 'w' : 'wx';

  const districts =
    input.allowedDistricts && input.allowedDistricts.length > 0
      ? input.allowedDistricts.map((c) => c.trim().toUpperCase())
      : source.jurisdiction.allowed_districts;
  const municipalities =
    input.allowedMunicipalities && input.allowedMunicipalities.length > 0
      ? input.allowedMunicipalities.map((c) => c.trim().toUpperCase())
      : source.jurisdiction.allowed_municipalities;
  for (const code of [...districts, ...municipalities, toCode]) {
    if (!isLgdLikeCode(code)) {
      throw new Error(`Invalid LGD-like code in clone: ${code}`);
    }
  }

  const rewritten = rewritePilotLabels(source, fromCode, toCode) as SampleLabPilotStateOverlay;
  const legalBasis = input.legal_basis
    ? deepMerge((rewritten.legal_basis ?? {}) as Record<string, unknown>, input.legal_basis)
    : rewritten.legal_basis;
  const cloned: SampleLabPilotStateOverlay = {
    ...rewritten,
    policy_kind: SAMPLE_LAB_DUMMY_KIND,
    lgd_state_code: toCode,
    not_for_production: true,
    not_statutory: true,
    certified: false,
    g6: false,
    self_certified: false,
    honesty_stamp: `SAMPLE_LAB_DUMMY · pilot ${toCode} · cloned from ${fromCode} · not real Act/Rules · DigiLocker SIMULATED`,
    jurisdiction: {
      ...rewritten.jurisdiction,
      pilot_state_or_jurisdiction: toCode,
      allowed_states: [toCode],
      allowed_districts: districts,
      allowed_municipalities: municipalities,
    },
    fee: input.fee ? deepMerge(rewritten.fee ?? {}, input.fee) : rewritten.fee,
    eligibility: input.eligibility
      ? deepMerge(rewritten.eligibility ?? {}, input.eligibility)
      : rewritten.eligibility,
    evidence: input.evidence
      ? deepMerge(rewritten.evidence ?? {}, input.evidence)
      : rewritten.evidence,
    service_time: input.service_time
      ? deepMerge(rewritten.service_time ?? {}, input.service_time)
      : rewritten.service_time,
    ...(legalBasis ? { legal_basis: legalBasis } : {}),
  };

  mkdirSync(PILOT_STATE_DIR, { recursive: true });
  try {
    writeFileSync(targetPath, `${JSON.stringify(cloned, null, 2)}\n`, { flag: writeFlag });
  } catch (err) {
    const code = err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
    if (code === 'EEXIST') {
      throw new Error(
        `Pilot overlay already exists for ${toCode} (pass overwrite=true to replace)`,
      );
    }
    throw err;
  }

  let tenant_overlays_written = 0;
  if (input.applyTenantId) {
    const tenantId = input.applyTenantId;
    const catalogueIds =
      input.catalogueIds && input.catalogueIds.length > 0
        ? input.catalogueIds.map((id) => id.toUpperCase())
        : listTenantOverlayCatalogueIds(tenantId);
    for (const catalogueId of catalogueIds) {
      // Residence (IND-SOC-002) keeps its separate PUBLISHED SAMPLE_LAB package — do not stamp.
      if (catalogueId === 'IND-SOC-002') continue;
      const policy = pilotOverlayPolicyFields(cloned);
      const legal = policy['legal_basis'] as Record<string, unknown> | undefined;
      saveTenantOverlay({
        tenant_id: tenantId,
        catalogue_id: catalogueId,
        environment_label: SAMPLE_LAB_ENVIRONMENT,
        jurisdiction_code: toCode,
        jurisdiction: cloned.jurisdiction,
        fee: policy['fee'] as Record<string, unknown>,
        eligibility: policy['eligibility'] as Record<string, unknown>,
        evidence: policy['evidence'] as Record<string, unknown>,
        service_time: policy['service_time'] as Record<string, unknown>,
        ...(legal ? { legal_basis: legal } : {}),
      });
      tenant_overlays_written += 1;
    }
  }

  return {
    from_lgd_state_code: fromCode,
    to_lgd_state_code: toCode,
    pilot_overlay_path: `templates/certificate-packs/sample-lab-dummy/pilot-state/${toCode}.json`,
    pilot_overlay: cloned,
    tenant_overlays_written,
    honesty_stamp: cloned.honesty_stamp ?? `SAMPLE_LAB_DUMMY · pilot ${toCode}`,
    certified: false,
    g6: false,
    not_statutory: true,
  };
}

function listTenantOverlayCatalogueIds(tenantId: string): string[] {
  const dir = join(TENANT_OVERLAY_ROOT, tenantId);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => /^IND-[A-Z]{3}-[0-9]{3}\.json$/.test(name))
    .map((name) => name.replace(/\.json$/, ''));
}

/**
 * Resolve owner-config for a catalogue id:
 * shared defaults → default pilot-state overlay → per-id overlay → optional tenant/TSB overlay.
 * Works for Certificate, Licence, Permit and other registry offerings.
 */
export function resolveSampleLabOwnerConfig(
  catalogueId: string,
  tenantOverlay?: SampleLabTenantOverlay | null,
  environmentLabel: string | undefined | null = SAMPLE_LAB_ENVIRONMENT,
  options?: { pilotLgdStateCode?: string | null },
): Record<string, unknown> {
  assertSampleLabDummyAllowed(environmentLabel);
  if (tenantOverlay && tenantOverlay.catalogue_id !== catalogueId) {
    throw new Error(`tenant overlay catalogue_id ${tenantOverlay.catalogue_id} !== ${catalogueId}`);
  }
  if (tenantOverlay?.environment_label) {
    assertSampleLabDummyAllowed(tenantOverlay.environment_label);
  }
  const defaults = loadSampleLabDummyDefaults();
  const pilotCode =
    options?.pilotLgdStateCode?.trim().toUpperCase() ||
    tenantOverlay?.jurisdiction_code?.trim().toUpperCase() ||
    loadPilotStateManifest().pilot_lgd_state_code ||
    SAMPLE_LAB_PILOT_LGD_STATE_CODE;
  const pilot = loadPilotStateOverlay(pilotCode) ?? loadDefaultPilotStateOverlay();
  const perId = loadPerIdOwnerConfig(catalogueId);
  const {
    tenant_id: _t,
    catalogue_id: _c,
    tenant_service_binding_id: _b,
    jurisdiction_code: _j,
    environment_label: _e,
    ...overlayFields
  } = tenantOverlay ?? {};
  const resolved = deepMerge(
    defaults as unknown as Record<string, unknown>,
    pilotOverlayPolicyFields(pilot),
    (perId ?? { catalogue_id: catalogueId }) as unknown as Record<string, unknown>,
    overlayFields as Record<string, unknown>,
  );
  return {
    ...resolved,
    catalogue_id: catalogueId,
    policy_kind: SAMPLE_LAB_DUMMY_KIND,
    not_for_production: true,
    not_statutory: true,
    certified: false,
    g6: false,
    self_certified: false,
    pilot_lgd_state_code: pilot.lgd_state_code,
    honesty_stamp:
      (typeof resolved['honesty_stamp'] === 'string' && resolved['honesty_stamp']) ||
      pilot.honesty_stamp ||
      `SAMPLE_LAB_DUMMY · pilot ${pilot.lgd_state_code}`,
    tenant_id: tenantOverlay?.tenant_id ?? null,
    tenant_service_binding_id: tenantOverlay?.tenant_service_binding_id ?? null,
    jurisdiction_code: tenantOverlay?.jurisdiction_code ?? pilot.lgd_state_code,
  };
}

/** Resolve jurisdiction.allowed_states / allowed_districts / allowed_municipalities for a tenant+offering. */
export function resolveTenantJurisdictionScope(input: {
  catalogueId: string;
  tenantId?: string | null;
  tenantOverlay?: SampleLabTenantOverlay | null;
  environmentLabel?: string | null;
}): JurisdictionScope {
  const overlay =
    input.tenantOverlay ??
    (input.tenantId ? loadTenantOverlay(input.tenantId, input.catalogueId) : null);
  const resolved = resolveSampleLabOwnerConfig(
    input.catalogueId,
    overlay,
    input.environmentLabel ?? SAMPLE_LAB_ENVIRONMENT,
  );
  return resolveJurisdictionScope(resolved, input.environmentLabel ?? SAMPLE_LAB_ENVIRONMENT);
}

export {
  extractJurisdictionScope,
  TENANT_OVERLAY_ROOT,
  PILOT_STATE_DIR,
  SAMPLE_LAB_PILOT_LGD_STATE_CODE,
};
