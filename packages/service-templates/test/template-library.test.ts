import { describe, expect, it } from 'vitest';
import {
  TEMPLATE_LIBRARY_CLONE_ORDER,
  TEMPLATE_LIBRARY_LAB_DEMO_CATALOGUE_ID,
  TEMPLATE_LIBRARY_WORKFLOW_TEMPLATE_ID,
  buildTemplateClonePlan,
  buildTemplateLibraryLabDemo,
  listTemplates,
  summariseForTemplateLibrary,
  templateByCatalogueId,
  templateLibraryHonesty,
  templateLibraryRole,
  templateOfferRole,
} from '../src/index';

// REQ: SF-123 Studio template library — library vs offer, clone order, no auto-PUBLISH.
describe('template library', () => {
  it('classifies Residence as golden published and stubs as template library', () => {
    const residence = templateByCatalogueId('IND-SOC-002');
    const trade = templateByCatalogueId('IND-BTP-001');
    if (!residence || !trade) throw new Error('missing templates');
    expect(templateLibraryRole(residence)).toBe('GOLDEN_PUBLISHED');
    expect(templateLibraryRole(trade)).toBe('TEMPLATE_LIBRARY');
    expect(templateOfferRole(residence, { environmentLabel: 'SAMPLE_LAB' })).toBe(
      'CITIZEN_OFFERED_PUBLISHED',
    );
    expect(templateOfferRole(trade, { environmentLabel: 'SAMPLE_LAB' })).toBe('LAB_OFFERED_DUMMY');
    expect(templateOfferRole(trade, { placementBound: false })).toBe('NOT_OFFERED');
  });

  it('builds a clone plan in forms → workflow → rules order without auto-publish', () => {
    const plan = buildTemplateClonePlan('IND-BTP-001', { environmentLabel: 'SAMPLE_LAB' });
    expect(plan).not.toBeNull();
    if (!plan) return;
    expect(plan.auto_publish).toBe(false);
    expect(plan.honesty.auto_publish).toBe(false);
    expect(plan.honesty.certified).toBe(false);
    expect(plan.honesty.g6).toBe(false);
    expect(plan.workflow_template_id).toBe(TEMPLATE_LIBRARY_WORKFLOW_TEMPLATE_ID);
    expect(plan.steps.map((s) => s.id)).toEqual([...TEMPLATE_LIBRARY_CLONE_ORDER]);
    expect(plan.steps[0]?.id).toBe('forms');
    expect(plan.steps[1]?.id).toBe('workflow');
    expect(plan.steps[2]?.id).toBe('rules');
    expect(plan.steps[0]?.href).toContain('/forms/designer?template=');
    expect(plan.steps[1]?.href).toContain(`template=${TEMPLATE_LIBRARY_WORKFLOW_TEMPLATE_ID}`);
    expect(plan.steps[4]?.href).toContain('/publication');
    expect(plan.sample_lab_dummy).toBe(true);
    expect(plan.honesty.stamp).toMatch(/never auto-PUBLISH/);
    expect(plan.honesty.library_label).toMatch(/Template · library/);
    expect(plan.honesty.offer_label).toMatch(/SAMPLE_LAB_DUMMY/);
  });

  it('summarises the full catalogue as a browsable template library', () => {
    const templates = listTemplates();
    expect(templates.length).toBe(214);
    const summaries = templates.map((t) =>
      summariseForTemplateLibrary(t, { environmentLabel: 'SAMPLE_LAB' }),
    );
    expect(summaries.filter((s) => s.library_role === 'GOLDEN_PUBLISHED')).toHaveLength(1);
    expect(summaries.filter((s) => s.library_role === 'TEMPLATE_LIBRARY')).toHaveLength(213);
    expect(summaries.every((s) => s.library_label.length > 0)).toBe(true);
    const income = summaries.find((s) => s.catalogue_id === 'IND-SOC-031');
    expect(income?.offer_role).toBe('LAB_OFFERED_DUMMY');
    const incomeTemplate = templateByCatalogueId('IND-SOC-031');
    expect(incomeTemplate).not.toBeNull();
    if (!incomeTemplate) return;
    expect(templateLibraryHonesty(incomeTemplate).auto_publish).toBe(false);
  });

  it('lab demo clones Trade Licence, customizes workflow, publishes only to SAMPLE_LAB', () => {
    const demo = buildTemplateLibraryLabDemo();
    expect(demo.catalogue_id).toBe(TEMPLATE_LIBRARY_LAB_DEMO_CATALOGUE_ID);
    expect(demo.plan.output_type).toBe('Licence');
    expect(demo.plan.catalogue_id).not.toBe('IND-SOC-002');
    expect(demo.customize_step).toBe('workflow');
    expect(demo.auto_publish).toBe(false);
    expect(demo.citizen_offerable_without_tsb).toBe(false);
    expect(demo.publish_target).toBe('SAMPLE_LAB');
    expect(demo.plan.steps.find((s) => s.id === 'workflow')?.href).toContain('case-sequencing');
  });

  it('refuses unknown catalogue ids', () => {
    expect(buildTemplateClonePlan('NOT-A-SERVICE')).toBeNull();
  });
});
