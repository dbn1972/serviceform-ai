#!/usr/bin/env node
/**
 * Expand SAMPLE_LAB citizen lab offers to every Certificate + Birth + Licence + Permit
 * catalogue pack that already carries SAMPLE_LAB_DUMMY owner-config.
 *
 * Preserves handcrafted TSB / form / workflow pin IDs for existing offers.
 * New ids use deterministic UUIDs (sha256) — not statute. CERTIFIED=false · G6=false.
 *
 * Usage: node scripts/catalogue/generate-sample-lab-offers.mjs
 */
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const TENANT = '0d15ba00-0001-4000-8000-0d15ba0000d1';
const CERT_UNIVERSE = join(
  ROOT,
  'packages/service-templates/src/catalogue/certificate-universe.json',
);
const LP_UNIVERSE = join(
  ROOT,
  'packages/service-templates/src/catalogue/licence-permit-universe.json',
);
const IDS_OUT = join(
  ROOT,
  'packages/service-templates/src/catalogue/sample-lab-lab-offer-ids.json',
);
const PLACEMENT = join(ROOT, 'fixtures/lab/platform/placement.citizen.json');
const BINDINGS = join(ROOT, 'fixtures/lab/platform/published-bindings.json');
const ISSUANCE = join(ROOT, 'fixtures/lab/platform/issuance.json');
const OVERLAY_DIR = join(ROOT, 'fixtures/lab/platform/tenant-overlays', TENANT);

/** Handcrafted form version ids (Residence / Income / Domicile / Birth). */
const HANDCRAFTED_FORM_VERSION = {
  'IND-SOC-002': '0d15ba00-0010-4000-8000-0d15ba000010',
  'IND-SOC-031': '7e3a0031-0001-4000-8000-00000000031a',
  'IND-SOC-001': '7e3a0001-0001-4000-8000-00000000001a',
  'IND-CIV-001': '7e3ac001-0001-4000-8000-0000000c001a',
};

/** Shared SAMPLE_LAB pin refs (same as Residence TSB for policy artefacts). */
const SHARED_PINS = {
  rule_version_id: '0d15ba00-0011-4000-8000-0d15ba000011',
  // One shared case-sequencing workflow pin for all DUMMY offers (host seeds once).
  workflow_version_id: '0d15ba00-001d-4000-8000-0d15ba00001d',
  evidence_policy_version_id: '0d15ba00-0013-4000-8000-0d15ba000013',
  sla_policy_version_id: '0d15ba00-0014-4000-8000-0d15ba000014',
  fee_policy_version_id: '0d15ba00-0015-4000-8000-0d15ba000015',
  credential_template_version_id: '0d15ba00-0016-4000-8000-0d15ba000016',
  notification_version_id: '0d15ba00-0017-4000-8000-0d15ba000017',
  authorization_policy_version_id: '0d15ba00-0018-4000-8000-0d15ba000018',
};

const CREDENTIAL_TEMPLATE = {
  credential_template_version_id: '0d15ba00-0016-4000-8000-0d15ba000016',
  credential_template_id: '0d15ba00-0022-4000-8000-0d15ba000022',
  credential_template_version: 1,
  service_version_id: '0d15ba00-0020-4000-8000-0d15ba000020',
};

/** Pilot LGD-S-01 SAMPLE_LAB_DUMMY params (clone via clone-pilot-state-overlay.mjs for new states). */
const PILOT_LGD = 'LGD-S-01';
const OVERLAY_FROM_PILOT = {
  jurisdiction_code: PILOT_LGD,
  jurisdiction: {
    pilot_state_or_jurisdiction: PILOT_LGD,
    issuing_authority_designation: 'SAMPLE_LAB_DUMMY_ISSUING_AUTHORITY_LGD_S_01',
    allowed_states: [PILOT_LGD],
    allowed_districts: ['LGD-D-0101', 'LGD-D-0102'],
    allowed_municipalities: ['LGD-U-010101', 'LGD-U-010102'],
  },
  fee: {
    currency: 'INR',
    amount_minor_units: 999,
    fee_schedule_ref: 'SAMPLE_LAB_DUMMY_FEE_SCHEDULE_LGD_S_01',
  },
  eligibility: {
    summary:
      'SAMPLE_LAB_DUMMY pilot eligibility for LGD-S-01 — applicant claims continuous residence in an allowed district/municipality under this tenant overlay (synthetic; editable per tenant)',
    applicant_scope: 'SAMPLE_LAB_DUMMY_APPLICANT_SCOPE_LGD_S_01',
    rule_pack_ref: 'SAMPLE_LAB_DUMMY_RULES_LGD_S_01',
    category_lists: [],
  },
  evidence: {
    mandatory_documents_min: 1,
    mandatory_documents: [
      {
        document_code: 'SAMPLE_LAB_DUMMY_EVIDENCE_ID_LGD_S_01',
        label: 'SAMPLE_LAB_DUMMY pilot evidence — identity proof (LGD-S-01; configurable)',
      },
      {
        document_code: 'SAMPLE_LAB_DUMMY_EVIDENCE_ADDRESS_LGD_S_01',
        label:
          'SAMPLE_LAB_DUMMY pilot evidence — address proof in allowed district (LGD-S-01; configurable)',
      },
    ],
    optional_documents: [
      {
        document_code: 'SAMPLE_LAB_DUMMY_EVIDENCE_OPTIONAL_LGD_S_01',
        label: 'SAMPLE_LAB_DUMMY optional supporting evidence (LGD-S-01)',
      },
    ],
  },
  service_time: {
    processing_days_working: 15,
    clock_start_event: 'APPLICATION_SUBMITTED',
    validity_period_days: 'SAMPLE_LAB_DUMMY_UNSPECIFIED_LGD_S_01',
  },
};

function stubVersionId(catalogueId) {
  const h = createHash('sha256').update(`sf-stub:${catalogueId}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

function labUuid(role, catalogueId) {
  const h = createHash('sha256').update(`sf-lab-offer:${role}:${catalogueId}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

function orderedCatalogueIds() {
  const cert = JSON.parse(readFileSync(CERT_UNIVERSE, 'utf8'));
  const lp = JSON.parse(readFileSync(LP_UNIVERSE, 'utf8'));
  if (cert.filter?.equals !== 'Certificate') {
    throw new Error('certificate universe filter must be Certificate');
  }
  const certIds = cert.entries.map((e) => e['Canonical Service ID']);
  const lpIds = lp.entries.map((e) => e['Canonical Service ID']);
  // Match @serviceform/service-templates catalogue order.
  const head = ['IND-SOC-002', 'IND-SOC-031', 'IND-SOC-001', 'IND-CIV-001'];
  const headSet = new Set(head);
  const generatedCert = certIds.filter((id) => !headSet.has(id));
  return [...head, ...generatedCert, ...lpIds];
}

function main() {
  const ids = orderedCatalogueIds();
  if (ids.length !== 214) {
    throw new Error(
      `expected 214 lab-offer ids (158 Cert + Birth + 55 Lic/Perm); got ${ids.length}`,
    );
  }
  if (new Set(ids).size !== ids.length) {
    throw new Error('duplicate catalogue ids in lab-offer expansion');
  }

  const existingBindings = JSON.parse(readFileSync(BINDINGS, 'utf8'));
  const byExisting = new Map(existingBindings.bindings.map((b) => [b.catalogue_id, b]));

  const bindings = [];
  const offerings = [];
  const credentialTemplates = [];

  for (const catalogueId of ids) {
    const prior = byExisting.get(catalogueId);
    const tenant_service_binding_id =
      prior?.tenant_service_binding_id ?? labUuid('tsb', catalogueId);
    const service_id = prior?.service_id ?? labUuid('service', catalogueId);
    const form_version_id =
      prior?.pins?.form_version_id ??
      HANDCRAFTED_FORM_VERSION[catalogueId] ??
      stubVersionId(catalogueId);
    // Preserve IND-EDU-004 fee>0 SIM pin when present.
    const fee_policy_version_id =
      prior?.pins?.fee_policy_version_id ?? SHARED_PINS.fee_policy_version_id;

    const binding = {
      tenant_id: TENANT,
      catalogue_id: catalogueId,
      tenant_service_binding_id,
      service_id,
      status: 'PUBLISHED',
      pins: {
        tenant_service_binding_id,
        form_version_id,
        rule_version_id: SHARED_PINS.rule_version_id,
        workflow_version_id: SHARED_PINS.workflow_version_id,
        evidence_policy_version_id: SHARED_PINS.evidence_policy_version_id,
        sla_policy_version_id: SHARED_PINS.sla_policy_version_id,
        fee_policy_version_id,
        credential_template_version_id: SHARED_PINS.credential_template_version_id,
        notification_version_id: SHARED_PINS.notification_version_id,
        authorization_policy_version_id: SHARED_PINS.authorization_policy_version_id,
      },
    };
    bindings.push(binding);
    offerings.push({ catalogue_id: catalogueId, tenant_service_binding_id });
    credentialTemplates.push({
      tenant_service_binding_id,
      ...CREDENTIAL_TEMPLATE,
    });
  }

  writeFileSync(
    IDS_OUT,
    `${JSON.stringify(
      {
        generated_at_note:
          'SAMPLE_LAB lab-offer catalogue ids — all Certificate + Birth Registration + Licence + Permit packs with SAMPLE_LAB_DUMMY params. Not statute. Not CERTIFIED. G6=false. Residence remains the only PUBLISHED golden.',
        count: ids.length,
        certificate_universe: 158,
        birth_registration_exception: 1,
        licence_permit_universe: 55,
        published_golden: ['IND-SOC-002'],
        ids,
      },
      null,
      2,
    )}\n`,
  );

  const placement = JSON.parse(readFileSync(PLACEMENT, 'utf8'));
  // SF-CON-PORTAL-PLACEMENT forbids additionalProperties (no _note).
  delete placement._note;
  placement.offerings = offerings;
  writeFileSync(PLACEMENT, `${JSON.stringify(placement, null, 2)}\n`);

  writeFileSync(
    BINDINGS,
    `${JSON.stringify(
      {
        _note:
          'SAMPLE_LAB SIMULATED published-binding port data for the platform lab host (LOCAL/CI only; CMP-015 refuses SIMULATED ports in UAT/PREPROD/PRODUCTION). Residence uses PUBLISHED catalogue pins; other rows are SAMPLE_LAB lab-offer pins for DRAFT Certificate/Licence/Permit stubs with SAMPLE_LAB DUMMY policy (fail-closed outside SAMPLE_LAB). Full pack depth. Not statute. Not CERTIFIED. G6=false.',
        source_fixture: existingBindings.source_fixture,
        simulation: 'SIMULATED',
        bindings,
      },
      null,
      2,
    )}\n`,
  );

  const issuance = JSON.parse(readFileSync(ISSUANCE, 'utf8'));
  const tenant = issuance.tenants?.[0];
  if (!tenant) throw new Error('issuance.json missing tenants[0]');
  tenant.credential_templates = credentialTemplates;
  writeFileSync(ISSUANCE, `${JSON.stringify(issuance, null, 2)}\n`);

  mkdirSync(OVERLAY_DIR, { recursive: true });
  for (const catalogueId of ids) {
    if (catalogueId === 'IND-SOC-002') continue; // Residence keeps separate PUBLISHED SAMPLE_LAB package
    writeFileSync(
      join(OVERLAY_DIR, `${catalogueId}.json`),
      `${JSON.stringify(
        {
          tenant_id: TENANT,
          catalogue_id: catalogueId,
          environment_label: 'SAMPLE_LAB',
          ...OVERLAY_FROM_PILOT,
        },
        null,
        2,
      )}\n`,
    );
  }

  // JSON.stringify indent-2 differs from Prettier (short arrays collapse) — format before commit/CI.
  const prettier = spawnSync(
    'pnpm',
    ['exec', 'prettier', '--write', OVERLAY_DIR, ISSUANCE, IDS_OUT, PLACEMENT, BINDINGS],
    { cwd: ROOT, encoding: 'utf8', stdio: 'inherit' },
  );
  if (prettier.status !== 0) {
    throw new Error('prettier --write failed after SAMPLE_LAB lab-offer generation');
  }

  console.log(
    `SAMPLE_LAB lab offers: ${ids.length} (preserved ${byExisting.size} prior binding ids where present)`,
  );
}

main();
