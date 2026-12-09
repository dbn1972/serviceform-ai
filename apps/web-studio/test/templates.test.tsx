import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TemplateCatalogue } from '../components/TemplateCatalogue';
import { TemplateFormPreview } from '../components/TemplateFormPreview';
import { TemplateUseWizard } from '../components/TemplateUseWizard';
import { templateLibrarySummaries } from '../lib/template-library';
import { shortHash } from '../lib/templates';
import { buildTemplateClonePlan, templateById } from '@serviceform/service-templates';

// REQ: SF-123 Studio template library (browse, library vs offer, Use template wizard).
describe('Studio template library', () => {
  it('summarises every template with library and offer honesty labels', () => {
    const summaries = templateLibrarySummaries();
    expect(summaries[0]?.catalogue_id).toBe('IND-SOC-002');
    expect(summaries.length).toBe(214);
    expect(summaries[0]).toMatchObject({
      library_role: 'GOLDEN_PUBLISHED',
      offer_role: 'CITIZEN_OFFERED_PUBLISHED',
      published_version: '1.0.0',
    });
    expect(summaries.slice(1).every((s) => s.library_role === 'TEMPLATE_LIBRARY')).toBe(true);
    expect(summaries.filter((s) => s.offer_role === 'LAB_OFFERED_DUMMY').length).toBeGreaterThan(
      200,
    );
    expect(shortHash(`sha256:${'a'.repeat(64)}`)).toBe(`sha256:aaaaaaaa…aaaaaa`);
  });

  it('renders cards with Open template and Use template links', () => {
    const summaries = templateLibrarySummaries();
    const html = renderToStaticMarkup(<TemplateCatalogue templates={summaries} />);
    expect(html.match(/<article class="sf-template-card"/g)).toHaveLength(summaries.length);
    expect(html).toContain('href="/templates/ind-soc-031.income-certificate"');
    expect(html).toContain('href="/templates/use/ind-soc-031.income-certificate"');
    expect(html).toContain('Use template');
    expect(html).toContain('Template · library (DRAFT)');
    expect(html).toContain('Lab offer · SAMPLE_LAB_DUMMY (not statute)');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain(`${summaries.length} of ${summaries.length} templates`);
  });

  it('renders the Use template wizard in forms → workflow → rules order', () => {
    const plan = buildTemplateClonePlan('ind-btp-001.trade-licence', {
      environmentLabel: 'SAMPLE_LAB',
    });
    if (!plan) throw new Error('missing plan');
    const html = renderToStaticMarkup(<TemplateUseWizard plan={plan} />);
    expect(html).toContain('data-testid="template-use-wizard"');
    expect(html).toContain('data-testid="wizard-step-forms"');
    expect(html).toContain('data-testid="wizard-step-workflow"');
    expect(html).toContain('data-testid="wizard-step-rules"');
    expect(html).toContain('never auto-PUBLISH');
    expect(html).toContain('Clone pilot overlay');
    expect(html).toContain('/forms/designer?template=');
    expect(html).toContain('template=case-sequencing');
  });

  it('previews a version through the UX4G renderer with its sample data', () => {
    const version = templateById('ind-soc-002.residence-certificate')?.versions[0];
    if (!version) throw new Error('missing version');
    const html = renderToStaticMarkup(
      <TemplateFormPreview form={version.form} sample={version.sample_data} />,
    );
    expect(html).toContain('for="preview-applicant_name"');
    expect(html).toContain('value="SAMPLE Lab Citizen"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('Preview only');
  });
});
