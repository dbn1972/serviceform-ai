import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';

/**
 * SAMPLE_LAB lifecycle profile catalogue routes (C7 / ADR-0009).
 * Mirrors packages/m10-sample-lab + fixtures/lab/platform/lifecycle-profiles.json.
 * licence@1.0.0: renewal = NEW_LINKED_CASE; expiry windows null until owner statute.
 * CERTIFIED=false · G6=false · DigiLocker SIMULATED · not statute.
 */

export type LifecycleProfileRef = 'certificate@1.0.0' | 'licence@1.0.0';

export type SampleLabLifecycleBinding = {
  catalogue_id: string;
  name: string;
  output_type: 'Licence' | 'Certificate' | 'Permit';
  lifecycle_profile_ref: LifecycleProfileRef;
  policy_kind: 'SAMPLE_LAB_DUMMY';
  citizen_offerable: false;
  note: string;
};

export type SampleLabLicenceLifecycleProfile = {
  profile_id: 'licence';
  version: '1.0.0';
  document_key: 'licence@1.0.0';
  case_machine_ref: 'certificate@1.0.0';
  carriage: 'WORKFLOW_METADATA';
  statute: false;
  policy_kind: 'SAMPLE_LAB_DUMMY';
  certified: false;
  g6: false;
  self_certified: false;
  digilocker_mode: 'SIMULATED';
  renewal: {
    mode: 'NEW_LINKED_CASE';
    link_kind: 'RENEWAL_OF';
    mute_original_case: false;
    require_prior_credential_ref: true;
    require_prior_application_id: true;
    silent_repoint_forbidden: true;
    policy_kind: 'SAMPLE_LAB_DUMMY';
    note: string;
  };
  expiry: {
    credential_status_hooks: readonly ('ACTIVE' | 'RENEWAL_DUE' | 'EXPIRED')[];
    renewal_notice_window: string | null;
    grace_period: string | null;
    validity_period: string | null;
    enforcement: 'NONE';
    policy_kind: 'SAMPLE_LAB_DUMMY';
    note: string;
  };
};

export type SampleLabLifecycleCatalogue = {
  source: 'SAMPLE_LAB';
  environment_label: 'SAMPLE_LAB';
  statute: false;
  policy_kind: 'SAMPLE_LAB_DUMMY';
  certified: false;
  g6: false;
  self_certified: false;
  digilocker_mode: 'SIMULATED';
  owner_decision_ref: string;
  adr_ref: string;
  ccr_ref: string;
  profiles: {
    certificate: Record<string, unknown>;
    licence: SampleLabLicenceLifecycleProfile;
  };
  bindings: readonly SampleLabLifecycleBinding[];
};

export const LAB_LIFECYCLE_CATALOGUE: SampleLabLifecycleCatalogue = {
  source: 'SAMPLE_LAB',
  environment_label: 'SAMPLE_LAB',
  statute: false,
  policy_kind: 'SAMPLE_LAB_DUMMY',
  certified: false,
  g6: false,
  self_certified: false,
  digilocker_mode: 'SIMULATED',
  owner_decision_ref: 'docs/decisions/C7-case-lifecycle-profiles.md',
  adr_ref: 'docs/adr/ADR-0009-licence-lifecycle-profile-first.md',
  ccr_ref: 'docs/change-requests/CCR-C7-001-lifecycle-profile-carriage.md',
  profiles: {
    certificate: {
      profile_id: 'certificate',
      version: '1.0.0',
      document_key: 'certificate@1.0.0',
      case_machine_ref: 'certificate@1.0.0',
      carriage: 'WORKFLOW_METADATA',
      statute: false,
      policy_kind: 'SAMPLE_LAB_DUMMY',
      certified: false,
      g6: false,
      self_certified: false,
      digilocker_mode: 'SIMULATED',
      renewal: null,
      expiry: null,
    },
    licence: {
      profile_id: 'licence',
      version: '1.0.0',
      document_key: 'licence@1.0.0',
      case_machine_ref: 'certificate@1.0.0',
      carriage: 'WORKFLOW_METADATA',
      statute: false,
      policy_kind: 'SAMPLE_LAB_DUMMY',
      certified: false,
      g6: false,
      self_certified: false,
      digilocker_mode: 'SIMULATED',
      renewal: {
        mode: 'NEW_LINKED_CASE',
        link_kind: 'RENEWAL_OF',
        mute_original_case: false,
        require_prior_credential_ref: true,
        require_prior_application_id: true,
        silent_repoint_forbidden: true,
        policy_kind: 'SAMPLE_LAB_DUMMY',
        note: 'Renewal opens a new application linked to the prior case/credential. No silent repoint.',
      },
      expiry: {
        credential_status_hooks: ['ACTIVE', 'RENEWAL_DUE', 'EXPIRED'],
        renewal_notice_window: null,
        grace_period: null,
        validity_period: null,
        enforcement: 'NONE',
        policy_kind: 'SAMPLE_LAB_DUMMY',
        note: 'SAMPLE_LAB_DUMMY — owner supplies validity / notice / grace before enforcement. Not CMP-015 states.',
      },
    },
  },
  bindings: [
    {
      catalogue_id: 'IND-SOC-002',
      name: 'Residence Certificate',
      output_type: 'Certificate',
      lifecycle_profile_ref: 'certificate@1.0.0',
      policy_kind: 'SAMPLE_LAB_DUMMY',
      citizen_offerable: false,
      note: 'Golden certificate stays on certificate@1.0.0.',
    },
    {
      catalogue_id: 'IND-BTP-001',
      name: 'Trade Licence',
      output_type: 'Licence',
      lifecycle_profile_ref: 'licence@1.0.0',
      policy_kind: 'SAMPLE_LAB_DUMMY',
      citizen_offerable: false,
      note: 'First licence renew/expiry profile binding (SAMPLE_LAB_DUMMY).',
    },
    {
      catalogue_id: 'IND-LAB-019',
      name: 'Factory Registration / Licence',
      output_type: 'Licence',
      lifecycle_profile_ref: 'licence@1.0.0',
      policy_kind: 'SAMPLE_LAB_DUMMY',
      citizen_offerable: false,
      note: 'Second licence demo on licence@1.0.0; no invented statute.',
    },
  ],
};

export function isSampleLabLifecycleEnvironment(environment: string): boolean {
  return environment === 'LOCAL' || environment === 'CI';
}

export function lifecycleBindingForCatalogue(
  catalogueId: string,
  catalogue: SampleLabLifecycleCatalogue = LAB_LIFECYCLE_CATALOGUE,
): SampleLabLifecycleBinding | null {
  return catalogue.bindings.find((b) => b.catalogue_id === catalogueId) ?? null;
}

export function loadLifecycleProfiles(labDir: string): SampleLabLifecycleCatalogue {
  try {
    const raw = JSON.parse(readFileSync(join(labDir, 'lifecycle-profiles.json'), 'utf8')) as {
      bindings?: SampleLabLifecycleBinding[];
      profiles?: SampleLabLifecycleCatalogue['profiles'];
    };
    if (!Array.isArray(raw.bindings) || raw.bindings.length === 0 || !raw.profiles?.licence) {
      return LAB_LIFECYCLE_CATALOGUE;
    }
    return {
      source: 'SAMPLE_LAB',
      environment_label: 'SAMPLE_LAB',
      statute: false,
      policy_kind: 'SAMPLE_LAB_DUMMY',
      certified: false,
      g6: false,
      self_certified: false,
      digilocker_mode: 'SIMULATED',
      owner_decision_ref: 'docs/decisions/C7-case-lifecycle-profiles.md',
      adr_ref: 'docs/adr/ADR-0009-licence-lifecycle-profile-first.md',
      ccr_ref: 'docs/change-requests/CCR-C7-001-lifecycle-profile-carriage.md',
      profiles: raw.profiles,
      bindings: raw.bindings,
    };
  } catch {
    return LAB_LIFECYCLE_CATALOGUE;
  }
}

export function registerLabLifecycleProfileRoutes(
  app: FastifyInstance,
  opts: {
    environment: string;
    catalogue: SampleLabLifecycleCatalogue;
  },
): void {
  const honesty = {
    source: 'SAMPLE_LAB',
    policy_kind: 'SAMPLE_LAB_DUMMY',
    certified: false,
    g6: false,
    g6_issued: false,
    self_certified: false,
    digilocker_mode: 'SIMULATED',
    statute: false,
  } as const;

  app.get('/v1/lab/lifecycle-profiles', async (_req, reply) => {
    if (!isSampleLabLifecycleEnvironment(opts.environment)) {
      return reply
        .code(403)
        .header('cache-control', 'no-store')
        .send({
          error_code: 'SF-LAB-001',
          message: 'Lifecycle profiles are SAMPLE_LAB LOCAL/CI only',
          ...honesty,
        });
    }
    return reply.header('cache-control', 'no-store').send({
      ...honesty,
      catalogue: opts.catalogue,
    });
  });

  app.get<{ Params: { catalogueId: string } }>(
    '/v1/lab/lifecycle-profiles/:catalogueId',
    async (request, reply) => {
      if (!isSampleLabLifecycleEnvironment(opts.environment)) {
        return reply
          .code(403)
          .header('cache-control', 'no-store')
          .send({
            error_code: 'SF-LAB-001',
            message: 'Lifecycle profiles are SAMPLE_LAB LOCAL/CI only',
            ...honesty,
          });
      }
      const binding = lifecycleBindingForCatalogue(request.params.catalogueId, opts.catalogue);
      if (!binding) {
        return reply
          .code(404)
          .header('cache-control', 'no-store')
          .send({
            error_code: 'SF-SYS-002',
            message: 'Lifecycle profile binding not found',
            ...honesty,
          });
      }
      const profile =
        binding.lifecycle_profile_ref === 'licence@1.0.0'
          ? opts.catalogue.profiles.licence
          : opts.catalogue.profiles.certificate;
      return reply.header('cache-control', 'no-store').send({
        ...honesty,
        binding,
        profile,
      });
    },
  );
}
