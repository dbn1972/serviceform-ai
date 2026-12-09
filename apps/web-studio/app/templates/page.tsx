import { Alert, AppShell } from '@serviceform/ui-ux4g';
import {
  TEMPLATE_CATALOGUE_VERSION,
  TEMPLATE_REGISTRY_SOURCE,
} from '@serviceform/service-templates';
import type { Metadata } from 'next';
import { StudioNav } from '../../components/StudioNav';
import { TemplateCatalogue } from '../../components/TemplateCatalogue';
import { templateLibrarySummaries } from '../../lib/template-library';

export const metadata: Metadata = {
  title: 'Template library - ServiceForm AI - Service Design Studio',
};

export default function TemplatesPage() {
  const templates = templateLibrarySummaries();
  return (
    <AppShell
      surface="service_studio"
      title="Service Design Studio"
      environmentLabel="SAMPLE_LAB"
      nav={<StudioNav />}
    >
      <section className="sf-page-hero">
        <h1 className="ux4g-heading-2xl-strong">Template library</h1>
        <p className="ux4g-body-m-default">
          Browse {templates.length} certificate, registration, licence and permit packs as a
          template library. Pull a template, extend forms → workflow → rules, then publish only via
          maker-checker TSB pin. Library browse is not a citizen offer.
        </p>
        <div className="sf-tag-row">
          <span className="ux4g-tag-tonal-primary">Catalogue {TEMPLATE_CATALOGUE_VERSION}</span>
          <span className="ux4g-tag-tonal-neutral">
            Registry v{TEMPLATE_REGISTRY_SOURCE.catalogue_version} · docs/catalogue
          </span>
          <span className="ux4g-tag-outline-warning">SAMPLE_LAB · G6 not issued</span>
        </div>
      </section>
      <Alert variant="info" title="Library vs offer">
        Templates stay DRAFT in the library. Citizens see an offer only after a tenant TSB pin and
        maker-checker publish. SAMPLE_LAB_DUMMY never auto-PUBLISHes. Residence remains the sole
        production-style PUBLISHED golden unless already otherwise.
      </Alert>
      <TemplateCatalogue templates={templates} />
    </AppShell>
  );
}
