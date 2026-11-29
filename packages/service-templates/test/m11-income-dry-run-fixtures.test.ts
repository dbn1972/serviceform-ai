import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { policyInputsPending, templateByCatalogueId, usesSampleLabDummyPolicy } from '../src/index';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const M11 = join(ROOT, 'fixtures/m11/ind-soc-031');

// REQ: SF-33 SAMPLE_LAB closed — owner-authorized DUMMY package; DRAFT; statutory still blocked.
describe('M11 Income SF-33 SAMPLE_LAB policy package', () => {
  it('keeps IND-SOC-031 DRAFT stub with SAMPLE_LAB DUMMY (not PUBLISHED)', () => {
    const t = templateByCatalogueId('IND-SOC-031');
    expect(t?.maturity).toBe('SAMPLE_LAB_STUB');
    expect(t?.versions.every((v) => v.status === 'DRAFT')).toBe(true);
    expect(t && usesSampleLabDummyPolicy(t)).toBe(true);
    expect(t && policyInputsPending(t)).toBe(false);
    expect(t?.authoring_path).toBe('templates/income-certificate/');
  });

  it('ships owner-authorized SAMPLE_LAB DUMMY policy package without inventing statute', () => {
    for (const name of [
      'README.md',
      'OWNER_AUTHORIZATION.md',
      'POLICY_INPUT_REQUIRED.md',
      'path-checklist.md',
      'tsb-dry-run-fixture.json',
      'maker-checker-dry-run.yaml',
      'tenant-overlay.sample-lab-dummy.yaml',
      'SF33_PUBLISH_BLOCKER.md',
      'sf33-publish-gate.json',
      'sf33-sample-lab-policy-package.json',
      'PLATFORM_REUSE_GAP_LIST.md',
    ]) {
      expect(existsSync(join(M11, name)), name).toBe(true);
    }
    expect(
      existsSync(
        join(ROOT, 'fixtures/catalogue/certificate-packs/ind-soc-031.SAMPLE_LAB_DUMMY.md'),
      ),
    ).toBe(true);

    const tsb = JSON.parse(readFileSync(join(M11, 'tsb-dry-run-fixture.json'), 'utf8')) as {
      tsb: { version_status: string; publication_state: string; catalogue_id: string };
      _non_claims: { certified: boolean; g6: boolean; citizen_offerable_published: boolean };
      publish_gate_requirements: {
        sf33_owner_policy_inputs_supplied: boolean;
        sf33_sample_lab_gate: string;
        statutory_publish_allowed: boolean;
      };
    };
    expect(tsb.tsb.catalogue_id).toBe('IND-SOC-031');
    expect(tsb.tsb.version_status).toBe('DRAFT');
    expect(tsb.tsb.publication_state).toMatch(/SAMPLE_LAB_POLICY_RESOLVED_DUMMY/);
    expect(tsb._non_claims.certified).toBe(false);
    expect(tsb._non_claims.g6).toBe(false);
    expect(tsb._non_claims.citizen_offerable_published).toBe(false);
    expect(tsb.publish_gate_requirements.sf33_owner_policy_inputs_supplied).toBe(true);
    expect(tsb.publish_gate_requirements.sf33_sample_lab_gate).toBe('CLOSED');
    expect(tsb.publish_gate_requirements.statutory_publish_allowed).toBe(false);

    const policy = readFileSync(join(M11, 'POLICY_INPUT_REQUIRED.md'), 'utf8');
    expect(policy).toMatch(/SF-33 SAMPLE_LAB status: CLOSED/);
    expect(policy).toMatch(/SAMPLE_LAB DUMMY/);
    expect(policy).toMatch(/\*\*RESOLVED\*\* \(DUMMY\)/);
    expect(policy).not.toMatch(/CERTIFIED=true|G6=true/);

    const auth = readFileSync(join(M11, 'OWNER_AUTHORIZATION.md'), 'utf8');
    expect(auth).toMatch(/Debabrata/);
    expect(auth).toMatch(/SAMPLE_LAB DUMMY/);
    expect(auth).not.toMatch(/CERTIFIED=true|G6=true/);
  });

  // REQ: SF-33 SAMPLE_LAB closed; statutory PUBLISH still blocked without inventing Act.
  it('closes SF-33 SAMPLE_LAB while keeping statutory PUBLISH blocked (no statute invented)', () => {
    const gate = JSON.parse(readFileSync(join(M11, 'sf33-publish-gate.json'), 'utf8')) as {
      catalogue_id: string;
      version_status: string;
      maturity: string;
      sf33_sample_lab_gate: string;
      sf33_sample_lab_policy_supplied: boolean;
      statutory_publish: string;
      publish_blocker: string;
      statute_invented: boolean;
      income_marked_published: boolean;
      certified: boolean;
      g6: boolean;
      self_certified: boolean;
      digilocker_real_out_of_scope: boolean;
    };
    expect(gate.catalogue_id).toBe('IND-SOC-031');
    expect(gate.version_status).toBe('DRAFT');
    expect(gate.maturity).toBe('SAMPLE_LAB_STUB');
    expect(gate.sf33_sample_lab_gate).toBe('CLOSED');
    expect(gate.sf33_sample_lab_policy_supplied).toBe(true);
    expect(gate.statutory_publish).toBe('BLOCKED');
    expect(gate.publish_blocker).toBe('OWNER_REAL_STATUTE');
    expect(gate.statute_invented).toBe(false);
    expect(gate.income_marked_published).toBe(false);
    expect(gate.certified).toBe(false);
    expect(gate.g6).toBe(false);
    expect(gate.self_certified).toBe(false);
    expect(gate.digilocker_real_out_of_scope).toBe(true);

    const pkg = JSON.parse(
      readFileSync(join(M11, 'sf33-sample-lab-policy-package.json'), 'utf8'),
    ) as {
      policy_kind: string;
      sf33_sample_lab_gate: string;
      owner_authorized: boolean;
      statute_invented: boolean;
      digilocker: string;
      resolved_slots: {
        evidence_requirements: string;
        fee_schedule: { amount_minor_units: number };
      };
    };
    expect(pkg.policy_kind).toBe('SAMPLE_LAB_DUMMY');
    expect(pkg.sf33_sample_lab_gate).toBe('CLOSED');
    expect(pkg.owner_authorized).toBe(true);
    expect(pkg.statute_invented).toBe(false);
    expect(pkg.digilocker).toBe('SIMULATED');
    expect(pkg.resolved_slots.evidence_requirements).toBe('SAMPLE_LAB_DUMMY_EVIDENCE_ANY');
    expect(pkg.resolved_slots.fee_schedule.amount_minor_units).toBe(999);

    const blocker = readFileSync(join(M11, 'SF33_PUBLISH_BLOCKER.md'), 'utf8');
    expect(blocker).toMatch(/SF-33 SAMPLE_LAB closed/);
    expect(blocker).toMatch(/CLOSED/);
    expect(blocker).toMatch(/BLOCKED/);
    expect(blocker).not.toMatch(/CERTIFIED=true|G6=true|PUBLISHED statutory/);

    const gaps = readFileSync(join(M11, 'PLATFORM_REUSE_GAP_LIST.md'), 'utf8');
    expect(gaps).toMatch(/No new `services\/\*\*` Income Certificate backend/);
    expect(gaps).toMatch(/SF-33 SAMPLE_LAB is closed/);
    expect(gaps).toMatch(
      /remaining blocker to statutory \*\*PUBLISH\*\* is owner \*\*real statute\*\*/,
    );
  });
});
