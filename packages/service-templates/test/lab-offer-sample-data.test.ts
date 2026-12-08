import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  buildSampleLabFormData,
  isSampleLabRepresentative,
  labOfferVersion,
  listTemplates,
  SAMPLE_LAB_REPRESENTATIVE_CATALOGUE_IDS,
  templateByCatalogueId,
  usesSampleLabDummyPolicy,
} from '../src/index';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');

describe('SAMPLE_LAB lab offer + sample form data', () => {
  it('lists Residence plus every Certificate/Licence/Permit SAMPLE_LAB lab offer', () => {
    // 158 Certificate + Birth Registration + 55 Licence/Permit
    expect(SAMPLE_LAB_REPRESENTATIVE_CATALOGUE_IDS).toHaveLength(214);
    expect(SAMPLE_LAB_REPRESENTATIVE_CATALOGUE_IDS).toHaveLength(listTemplates().length);
    expect(isSampleLabRepresentative('IND-SOC-002')).toBe(true);
    expect(isSampleLabRepresentative('IND-SOC-003')).toBe(true);
    expect(isSampleLabRepresentative('IND-BTP-001')).toBe(true);
    expect(isSampleLabRepresentative('IND-ULB-007')).toBe(true);
    expect(isSampleLabRepresentative('IND-SOC-014')).toBe(true);
    expect(isSampleLabRepresentative('IND-NOPE-000')).toBe(false);
  });

  it('placement + bindings cover every lab offer with matching form version pins', () => {
    const placement = JSON.parse(
      readFileSync(join(ROOT, 'fixtures/lab/platform/placement.citizen.json'), 'utf8'),
    ) as { offerings: { catalogue_id: string }[]; environment_label?: string };
    const bindingsDoc = JSON.parse(
      readFileSync(join(ROOT, 'fixtures/lab/platform/published-bindings.json'), 'utf8'),
    ) as {
      bindings: { catalogue_id: string; pins: { form_version_id: string } }[];
    };
    expect(placement.environment_label).toBe('SAMPLE_LAB');
    expect(placement.offerings.map((o) => o.catalogue_id)).toEqual([
      ...SAMPLE_LAB_REPRESENTATIVE_CATALOGUE_IDS,
    ]);
    expect(bindingsDoc.bindings).toHaveLength(214);
    for (const row of bindingsDoc.bindings) {
      const template = templateByCatalogueId(row.catalogue_id);
      expect(template, row.catalogue_id).toBeTruthy();
      const version = template && labOfferVersion(template, { environmentLabel: 'SAMPLE_LAB' });
      expect(version?.version_id, row.catalogue_id).toBe(row.pins.form_version_id);
      if (row.catalogue_id === 'IND-SOC-002') {
        expect(version?.status).toBe('PUBLISHED');
      } else {
        expect(version?.status).toBe('DRAFT');
      }
    }
  });

  it('labOfferVersion returns PUBLISHED for Residence; DRAFT stubs only in SAMPLE_LAB', () => {
    const residence = templateByCatalogueId('IND-SOC-002');
    const income = templateByCatalogueId('IND-SOC-031');
    const caste = templateByCatalogueId('IND-SOC-014');
    expect(residence && labOfferVersion(residence)?.status).toBe('PUBLISHED');
    expect(income && labOfferVersion(income, { environmentLabel: 'PRODUCTION' })).toBeNull();
    expect(income && labOfferVersion(income, { environmentLabel: 'SAMPLE_LAB' })?.status).toBe(
      'DRAFT',
    );
    expect(income && usesSampleLabDummyPolicy(income)).toBe(true);
    expect(caste && labOfferVersion(caste, { environmentLabel: 'SAMPLE_LAB' })?.status).toBe(
      'DRAFT',
    );
  });

  it.each(listTemplates().map((t) => [t.catalogue_id, t] as const))(
    '%s sample data is synthetic and covers required keys',
    (_id, template) => {
      const version = template.versions[template.versions.length - 1];
      expect(version, _id).toBeDefined();
      if (!version) return;
      const sample = version.sample_data ?? buildSampleLabFormData(version.form.json_schema);
      const required = version.form.json_schema.required ?? [];
      for (const key of required) {
        expect(sample[key], key).toBeDefined();
      }
      expect(JSON.stringify(sample)).not.toMatch(/[0-9]{12}/);
      const name = sample['applicant_name'] ?? sample['child_name'];
      if (typeof name === 'string') {
        expect(name).toMatch(/^(SAMPLE|Lab)/);
      }
    },
  );
});
