import { labOfferVersion, isSampleLabRepresentative } from './lab-offer';
import { usesSampleLabDummyPolicy } from './sample-lab-dummy';
import type { CertificateTemplate, TemplateVersion } from './types';

/**
 * Studio template library (SF-123).
 *
 * The 214 SAMPLE_LAB packs are a **template library**: browseable as DRAFT metadata.
 * Citizen offer requires a tenant TSB pin + maker-checker publish. SAMPLE_LAB_DUMMY never
 * auto-PUBLISHes outside lab rules. Residence remains the sole production-style PUBLISHED
 * golden unless the owner already published another. No invented statute.
 */

/** Shared CMP-016 case-sequencing graph used when cloning any pack workflow. */
export const TEMPLATE_LIBRARY_WORKFLOW_TEMPLATE_ID = 'case-sequencing' as const;

/** Owner-preferred clone order: forms → workflow → rules, then overlays, then publish desk. */
export const TEMPLATE_LIBRARY_CLONE_ORDER = [
  'forms',
  'workflow',
  'rules',
  'overlays',
  'publish',
] as const;

export type TemplateLibraryCloneStepId = (typeof TEMPLATE_LIBRARY_CLONE_ORDER)[number];

/** How Studio presents a pack in the library (not the citizen portal). */
export type TemplateLibraryRole = 'TEMPLATE_LIBRARY' | 'GOLDEN_PUBLISHED';

/**
 * Citizen-facing offer honesty — independent of library browse.
 * LAB_OFFERED = SAMPLE_LAB placement may bind a DUMMY DRAFT; not production PUBLISH.
 */
export type TemplateOfferRole = 'NOT_OFFERED' | 'LAB_OFFERED_DUMMY' | 'CITIZEN_OFFERED_PUBLISHED';

export interface TemplateLibraryHonesty {
  library_label: string;
  offer_label: string;
  policy_kind: 'SAMPLE_LAB_DUMMY' | 'CONFIGURED' | 'PUBLISHED_SAMPLE';
  auto_publish: false;
  not_statutory: boolean;
  certified: false;
  g6: false;
  digilocker_mode: 'SIMULATED';
  stamp: string;
}

export interface TemplateLibraryCloneStep {
  id: TemplateLibraryCloneStepId;
  title: string;
  description: string;
  /** Studio designer deep-link (draft-only; never publishes). */
  href: string;
  required: boolean;
}

export interface TemplateLibraryClonePlan {
  template_id: string;
  catalogue_id: string;
  name: string;
  output_type: string;
  authoring_path: string | null;
  library_role: TemplateLibraryRole;
  offer_role: TemplateOfferRole;
  source_version: string;
  source_status: TemplateVersion['status'];
  workflow_template_id: typeof TEMPLATE_LIBRARY_WORKFLOW_TEMPLATE_ID;
  /** Always false — publish only via maker-checker TSB pin. */
  auto_publish: false;
  sample_lab_dummy: boolean;
  honesty: TemplateLibraryHonesty;
  steps: readonly TemplateLibraryCloneStep[];
}

export interface TemplateLibrarySummary {
  template_id: string;
  catalogue_id: string;
  name: string;
  summary: string;
  category: string;
  output_type: string;
  maturity: CertificateTemplate['maturity'];
  library_role: TemplateLibraryRole;
  offer_role: TemplateOfferRole;
  library_label: string;
  offer_label: string;
  latest_status: TemplateVersion['status'];
  published_version: string | null;
  sample_lab_dummy: boolean;
}

const LIBRARY_LABEL: Record<TemplateLibraryRole, string> = {
  TEMPLATE_LIBRARY: 'Template · library (DRAFT)',
  GOLDEN_PUBLISHED: 'Published golden · SAMPLE_LAB',
};

const OFFER_LABEL: Record<TemplateOfferRole, string> = {
  NOT_OFFERED: 'Not offered to citizens',
  LAB_OFFERED_DUMMY: 'Lab offer · SAMPLE_LAB_DUMMY (not statute)',
  CITIZEN_OFFERED_PUBLISHED: 'Citizen offered · PUBLISHED pin',
};

function latest(template: CertificateTemplate): TemplateVersion {
  const last = template.versions[template.versions.length - 1];
  if (!last) throw new Error(`Template ${template.template_id} has no versions`);
  return last;
}

function published(template: CertificateTemplate): TemplateVersion | null {
  return [...template.versions].reverse().find((v) => v.status === 'PUBLISHED') ?? null;
}

export function templateLibraryRole(template: CertificateTemplate): TemplateLibraryRole {
  return template.maturity === 'SAMPLE_LAB_PUBLISHED' ? 'GOLDEN_PUBLISHED' : 'TEMPLATE_LIBRARY';
}

/**
 * Offer role for honesty labels. Placement binding is resolved by the portal;
 * here we classify from catalogue maturity + DUMMY + representative lab-offer set.
 */
export function templateOfferRole(
  template: CertificateTemplate,
  opts: { environmentLabel?: string | null; placementBound?: boolean } = {},
): TemplateOfferRole {
  if (
    opts.placementBound !== false &&
    template.maturity === 'SAMPLE_LAB_PUBLISHED' &&
    published(template)
  ) {
    return 'CITIZEN_OFFERED_PUBLISHED';
  }
  const env = opts.environmentLabel ?? 'SAMPLE_LAB';
  if (env === 'SAMPLE_LAB' && opts.placementBound !== false) {
    const lab = labOfferVersion(template, { environmentLabel: env });
    if (lab && isSampleLabRepresentative(template.catalogue_id)) {
      return usesSampleLabDummyPolicy(template) ? 'LAB_OFFERED_DUMMY' : 'CITIZEN_OFFERED_PUBLISHED';
    }
  }
  return 'NOT_OFFERED';
}

export function templateLibraryHonesty(
  template: CertificateTemplate,
  opts: { environmentLabel?: string | null; placementBound?: boolean } = {},
): TemplateLibraryHonesty {
  const library_role = templateLibraryRole(template);
  const offer_role = templateOfferRole(template, opts);
  const dummy = usesSampleLabDummyPolicy(template);
  const policy_kind =
    library_role === 'GOLDEN_PUBLISHED'
      ? 'PUBLISHED_SAMPLE'
      : dummy
        ? 'SAMPLE_LAB_DUMMY'
        : 'CONFIGURED';
  return {
    library_label: LIBRARY_LABEL[library_role],
    offer_label: OFFER_LABEL[offer_role],
    policy_kind,
    auto_publish: false,
    not_statutory: dummy || library_role === 'TEMPLATE_LIBRARY',
    certified: false,
    g6: false,
    digilocker_mode: 'SIMULATED',
    stamp:
      policy_kind === 'SAMPLE_LAB_DUMMY'
        ? 'SAMPLE_LAB_DUMMY · template library · never auto-PUBLISH · DigiLocker SIMULATED · CERTIFIED=false · G6=false'
        : 'SAMPLE_LAB · template library · maker-checker TSB pin required · DigiLocker SIMULATED · CERTIFIED=false · G6=false',
  };
}

function designerHref(
  step: TemplateLibraryCloneStepId,
  template: CertificateTemplate,
  version: TemplateVersion,
): string {
  const tid = encodeURIComponent(template.template_id);
  const v = encodeURIComponent(version.version);
  const returnTo = encodeURIComponent(`/templates/use/${template.template_id}`);
  switch (step) {
    case 'forms':
      return `/forms/designer?template=${tid}&v=${v}&wizard=1&return=${returnTo}`;
    case 'workflow':
      return `/workflows/designer?template=${TEMPLATE_LIBRARY_WORKFLOW_TEMPLATE_ID}&wizard=1&return=${returnTo}&catalogue=${encodeURIComponent(template.catalogue_id)}`;
    case 'rules':
      return `/rules/designer?template=residence-period&wizard=1&return=${returnTo}&catalogue=${encodeURIComponent(template.catalogue_id)}`;
    case 'overlays':
      return `/fees/designer?template=ind-soc-031-dummy&wizard=1&return=${returnTo}&catalogue=${encodeURIComponent(template.catalogue_id)}`;
    case 'publish':
      return `/publication?wizard=1&catalogue=${encodeURIComponent(template.catalogue_id)}`;
  }
}

function stepMeta(
  id: TemplateLibraryCloneStepId,
  template: CertificateTemplate,
  version: TemplateVersion,
): TemplateLibraryCloneStep {
  const href = designerHref(id, template, version);
  switch (id) {
    case 'forms':
      return {
        id,
        title: 'Forms',
        description:
          'Clone the pack form into a CMP-033 draft. Extend fields; freeze only when ready. Never auto-publishes.',
        href,
        required: true,
      };
    case 'workflow':
      return {
        id,
        title: 'Workflow',
        description:
          'Start from the shared application case-sequencing graph. Customize desks via role_code / org / jurisdiction overlays — no named officers, no Camunda second runtime.',
        href,
        required: true,
      };
    case 'rules':
      return {
        id,
        title: 'Rules',
        description:
          'Author advisory GoRules / decision tables against the form. Deterministic only; no LLM statutory decision.',
        href,
        required: true,
      };
    case 'overlays':
      return {
        id,
        title: 'Policy overlays',
        description:
          'Clone or edit SAMPLE_LAB_DUMMY fee / SLA / evidence / pilot LGD-S-01 overlays. Codes only — no place names in domain logic.',
        href,
        required: false,
      };
    case 'publish':
      return {
        id,
        title: 'Maker-checker publish',
        description:
          'Create a TenantServiceBinding draft and submit a CMP-051 request. A different officer approves and publishes. SAMPLE_LAB_DUMMY never auto-PUBLISHes.',
        href,
        required: true,
      };
  }
}

/**
 * Build a Studio "Use template" clone plan from a catalogue template.
 * Prefers forms → workflow → rules. `auto_publish` is always false.
 */
export function buildTemplateClonePlanFromTemplate(
  template: CertificateTemplate,
  opts: { environmentLabel?: string | null; placementBound?: boolean } = {},
): TemplateLibraryClonePlan {
  const version = latest(template);
  const honesty = templateLibraryHonesty(template, opts);
  const steps = TEMPLATE_LIBRARY_CLONE_ORDER.map((id) => stepMeta(id, template, version));
  return {
    template_id: template.template_id,
    catalogue_id: template.catalogue_id,
    name: template.name,
    output_type: template.output_type,
    authoring_path: template.authoring_path,
    library_role: templateLibraryRole(template),
    offer_role: templateOfferRole(template, opts),
    source_version: version.version,
    source_status: version.status,
    workflow_template_id: TEMPLATE_LIBRARY_WORKFLOW_TEMPLATE_ID,
    auto_publish: false,
    sample_lab_dummy: usesSampleLabDummyPolicy(template),
    honesty,
    steps,
  };
}

export function summariseForTemplateLibrary(
  template: CertificateTemplate,
  opts: { environmentLabel?: string | null; placementBound?: boolean } = {},
): TemplateLibrarySummary {
  const honesty = templateLibraryHonesty(template, opts);
  const latestVersion = latest(template);
  const publishedVersion = published(template);
  return {
    template_id: template.template_id,
    catalogue_id: template.catalogue_id,
    name: template.name,
    summary: template.summary,
    category: template.category,
    output_type: template.output_type,
    maturity: template.maturity,
    library_role: templateLibraryRole(template),
    offer_role: templateOfferRole(template, opts),
    library_label: honesty.library_label,
    offer_label: honesty.offer_label,
    latest_status: latestVersion.status,
    published_version: publishedVersion?.version ?? null,
    sample_lab_dummy: usesSampleLabDummyPolicy(template),
  };
}

/** Default lab demo pack: a Licence (not Residence) for pull → customize → SAMPLE_LAB publish path. */
export const TEMPLATE_LIBRARY_LAB_DEMO_CATALOGUE_ID = 'IND-BTP-001' as const;

export interface TemplateLibraryLabDemo {
  catalogue_id: typeof TEMPLATE_LIBRARY_LAB_DEMO_CATALOGUE_ID;
  plan: TemplateLibraryClonePlan;
  customize_step: TemplateLibraryCloneStepId;
  customize_note: string;
  publish_target: 'SAMPLE_LAB';
  auto_publish: false;
  citizen_offerable_without_tsb: false;
  honesty_stamp: string;
}

/**
 * Lab demo evidence shape: clone Trade Licence → customize workflow desks → publish only via
 * maker-checker to SAMPLE_LAB. Never production. Never auto-PUBLISH.
 */
export function buildTemplateLibraryLabDemoFromTemplate(
  template: CertificateTemplate,
): TemplateLibraryLabDemo {
  if (template.catalogue_id !== TEMPLATE_LIBRARY_LAB_DEMO_CATALOGUE_ID) {
    throw new Error(
      `Lab demo expects ${TEMPLATE_LIBRARY_LAB_DEMO_CATALOGUE_ID}, got ${template.catalogue_id}`,
    );
  }
  const plan = buildTemplateClonePlanFromTemplate(template, {
    environmentLabel: 'SAMPLE_LAB',
    placementBound: true,
  });
  return {
    catalogue_id: TEMPLATE_LIBRARY_LAB_DEMO_CATALOGUE_ID,
    plan,
    customize_step: 'workflow',
    customize_note:
      'Customize one HUMAN_TASK desk assignment (role_code / org / jurisdiction overlay) on the shared case-sequencing graph; keep SAMPLE_LAB_DUMMY honesty stamps.',
    publish_target: 'SAMPLE_LAB',
    auto_publish: false,
    citizen_offerable_without_tsb: false,
    honesty_stamp: plan.honesty.stamp,
  };
}
