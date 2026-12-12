/**
 * C7 / ADR-0009 — SAMPLE_LAB versioned lifecycle profiles.
 *
 * `certificate@1.0.0` remains the CMP-015 compiled-machine snapshot (owned by cmp-015).
 * `licence@1.0.0` is the first new profile: same case machine for now; renewal = new linked case;
 * expiry/renewal windows are SAMPLE_LAB_DUMMY nulls until the owner supplies statute.
 *
 * CERTIFIED=false · G6=false · DigiLocker SIMULATED · not statute.
 */

export const CERTIFICATE_PROFILE_REF = 'certificate@1.0.0' as const;
export const LICENCE_PROFILE_REF = 'licence@1.0.0' as const;

export type LifecycleProfileRef = typeof CERTIFICATE_PROFILE_REF | typeof LICENCE_PROFILE_REF;

export type RenewalMode = 'NEW_LINKED_CASE';

export type CredentialLifecycleHookStatus = 'ACTIVE' | 'RENEWAL_DUE' | 'EXPIRED';

/**
 * Expiry / renewal windows are owner-supplied. Null means no enforcement and no invented statute.
 * These hooks are credential/lifecycle overlays — not new CMP-015 authoritative states.
 */
export interface LicenceExpiryHooks {
  /** Overlay statuses for credential/lifecycle UX; never stored as CMP-015 case state. */
  credential_status_hooks: readonly CredentialLifecycleHookStatus[];
  /** ISO-8601 duration or null until owner supplies a window. */
  renewal_notice_window: string | null;
  grace_period: string | null;
  validity_period: string | null;
  enforcement: 'NONE' | 'ADVISORY_WHEN_CONFIGURED' | 'HARD_BLOCK_WHEN_CONFIGURED';
  policy_kind: 'SAMPLE_LAB_DUMMY';
  note: string;
}

export interface LicenceRenewalPolicy {
  mode: RenewalMode;
  link_kind: 'RENEWAL_OF';
  /** Prior case / credential stay on their own pin graph; renewal opens a new application. */
  mute_original_case: false;
  require_prior_credential_ref: true;
  require_prior_application_id: true;
  /** In-flight pins on the original case are never silently repointed (Constitution #35). */
  silent_repoint_forbidden: true;
  policy_kind: 'SAMPLE_LAB_DUMMY';
  note: string;
}

export interface SampleLabLifecycleProfile {
  profile_id: 'certificate' | 'licence';
  version: '1.0.0';
  document_key: LifecycleProfileRef;
  environment_label: 'SAMPLE_LAB';
  statute: false;
  policy_kind: 'SAMPLE_LAB_DUMMY';
  certified: false;
  g6: false;
  self_certified: false;
  digilocker_mode: 'SIMULATED';
  /** Case machine base; licence reuses certificate until a CCR adds states. */
  case_machine_ref: typeof CERTIFICATE_PROFILE_REF;
  /** Workflow-carried ref (CCR-C7-001); not a thirteenth SF-CON-VERSION-PINNING key yet. */
  carriage: 'WORKFLOW_METADATA';
  owner_decision_ref: string;
  adr_ref: string;
}

export interface SampleLabCertificateLifecycleProfile extends SampleLabLifecycleProfile {
  profile_id: 'certificate';
  document_key: typeof CERTIFICATE_PROFILE_REF;
  renewal: null;
  expiry: null;
}

export interface SampleLabLicenceLifecycleProfile extends SampleLabLifecycleProfile {
  profile_id: 'licence';
  document_key: typeof LICENCE_PROFILE_REF;
  renewal: LicenceRenewalPolicy;
  expiry: LicenceExpiryHooks;
}

export interface SampleLabLifecycleBinding {
  catalogue_id: string;
  name: string;
  output_type: 'Licence' | 'Certificate' | 'Permit';
  lifecycle_profile_ref: LifecycleProfileRef;
  policy_kind: 'SAMPLE_LAB_DUMMY';
  citizen_offerable: false;
  note: string;
}

export interface SampleLabLifecycleCatalogue {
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
    certificate: SampleLabCertificateLifecycleProfile;
    licence: SampleLabLicenceLifecycleProfile;
  };
  bindings: readonly SampleLabLifecycleBinding[];
}

export const SAMPLE_LAB_CERTIFICATE_LIFECYCLE_PROFILE: SampleLabCertificateLifecycleProfile = {
  profile_id: 'certificate',
  version: '1.0.0',
  document_key: CERTIFICATE_PROFILE_REF,
  environment_label: 'SAMPLE_LAB',
  statute: false,
  policy_kind: 'SAMPLE_LAB_DUMMY',
  certified: false,
  g6: false,
  self_certified: false,
  digilocker_mode: 'SIMULATED',
  case_machine_ref: CERTIFICATE_PROFILE_REF,
  carriage: 'WORKFLOW_METADATA',
  owner_decision_ref: 'docs/decisions/C7-case-lifecycle-profiles.md',
  adr_ref: 'docs/adr/ADR-0009-licence-lifecycle-profile-first.md',
  renewal: null,
  expiry: null,
};

export const SAMPLE_LAB_LICENCE_LIFECYCLE_PROFILE: SampleLabLicenceLifecycleProfile = {
  profile_id: 'licence',
  version: '1.0.0',
  document_key: LICENCE_PROFILE_REF,
  environment_label: 'SAMPLE_LAB',
  statute: false,
  policy_kind: 'SAMPLE_LAB_DUMMY',
  certified: false,
  g6: false,
  self_certified: false,
  digilocker_mode: 'SIMULATED',
  case_machine_ref: CERTIFICATE_PROFILE_REF,
  carriage: 'WORKFLOW_METADATA',
  owner_decision_ref: 'docs/decisions/C7-case-lifecycle-profiles.md',
  adr_ref: 'docs/adr/ADR-0009-licence-lifecycle-profile-first.md',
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
};

/** Smallest SAMPLE_LAB bindings: licence pin demos only. Permit/registration wait for later C7 slices. */
const BINDINGS: readonly SampleLabLifecycleBinding[] = [
  {
    catalogue_id: 'IND-SOC-002',
    name: 'Residence Certificate',
    output_type: 'Certificate',
    lifecycle_profile_ref: CERTIFICATE_PROFILE_REF,
    policy_kind: 'SAMPLE_LAB_DUMMY',
    citizen_offerable: false,
    note: 'Golden certificate stays on certificate@1.0.0.',
  },
  {
    catalogue_id: 'IND-BTP-001',
    name: 'Trade Licence',
    output_type: 'Licence',
    lifecycle_profile_ref: LICENCE_PROFILE_REF,
    policy_kind: 'SAMPLE_LAB_DUMMY',
    citizen_offerable: false,
    note: 'First licence renew/expiry profile binding (SAMPLE_LAB_DUMMY).',
  },
  {
    catalogue_id: 'IND-LAB-019',
    name: 'Factory Registration / Licence',
    output_type: 'Licence',
    lifecycle_profile_ref: LICENCE_PROFILE_REF,
    policy_kind: 'SAMPLE_LAB_DUMMY',
    citizen_offerable: false,
    note: 'Second licence demo on licence@1.0.0; no invented statute.',
  },
] as const;

export const SAMPLE_LAB_LIFECYCLE_CATALOGUE: SampleLabLifecycleCatalogue = {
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
    certificate: SAMPLE_LAB_CERTIFICATE_LIFECYCLE_PROFILE,
    licence: SAMPLE_LAB_LICENCE_LIFECYCLE_PROFILE,
  },
  bindings: BINDINGS,
};

export function lifecycleProfileForCatalogue(
  catalogueId: string,
  catalogue: SampleLabLifecycleCatalogue = SAMPLE_LAB_LIFECYCLE_CATALOGUE,
): SampleLabCertificateLifecycleProfile | SampleLabLicenceLifecycleProfile {
  const binding = catalogue.bindings.find((b) => b.catalogue_id === catalogueId);
  if (!binding || binding.lifecycle_profile_ref === CERTIFICATE_PROFILE_REF) {
    return catalogue.profiles.certificate;
  }
  return catalogue.profiles.licence;
}

export function lifecycleBindingForCatalogue(
  catalogueId: string,
  catalogue: SampleLabLifecycleCatalogue = SAMPLE_LAB_LIFECYCLE_CATALOGUE,
): SampleLabLifecycleBinding | null {
  return catalogue.bindings.find((b) => b.catalogue_id === catalogueId) ?? null;
}

export function licenceExpiryConfigured(profile: SampleLabLicenceLifecycleProfile): boolean {
  return (
    profile.expiry.validity_period !== null ||
    profile.expiry.renewal_notice_window !== null ||
    profile.expiry.grace_period !== null
  );
}

/** Renewal must always be a new linked case per ADR-0009 D-3 / C7-5. */
export function assertRenewalIsNewLinkedCase(
  profile: SampleLabLicenceLifecycleProfile = SAMPLE_LAB_LICENCE_LIFECYCLE_PROFILE,
): void {
  if (profile.renewal.mode !== 'NEW_LINKED_CASE') {
    throw new Error('licence@1.0.0 renewal.mode must be NEW_LINKED_CASE');
  }
  if (profile.renewal.mute_original_case !== false) {
    throw new Error('licence@1.0.0 must not mute the original case');
  }
  if (profile.renewal.silent_repoint_forbidden !== true) {
    throw new Error('licence@1.0.0 must forbid silent repoint');
  }
}
