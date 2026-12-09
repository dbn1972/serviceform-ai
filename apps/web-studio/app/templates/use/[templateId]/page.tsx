import { AppShell, Alert } from '@serviceform/ui-ux4g';
import { buildTemplateClonePlan, listTemplates } from '@serviceform/service-templates';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StudioNav } from '../../../../components/StudioNav';
import { TemplateUseWizard } from '../../../../components/TemplateUseWizard';

type Props = {
  params: Promise<{ templateId: string }>;
};

export function generateStaticParams() {
  return listTemplates().map((t) => ({ templateId: t.template_id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const plan = buildTemplateClonePlan((await params).templateId, {
    environmentLabel: 'SAMPLE_LAB',
  });
  return {
    title: `${plan?.name ?? 'Template'} - Use template - Service Design Studio`,
  };
}

export default async function UseTemplatePage({ params }: Props) {
  const templateId = (await params).templateId;
  const plan = buildTemplateClonePlan(templateId, { environmentLabel: 'SAMPLE_LAB' });
  if (!plan) notFound();

  return (
    <AppShell
      surface="service_studio"
      title="Service Design Studio"
      environmentLabel="SAMPLE_LAB"
      nav={<StudioNav />}
    >
      <section className="sf-page-hero">
        <nav aria-label="Breadcrumb">
          <ol className="sf-breadcrumb sf-breadcrumb-light">
            <li>
              <Link href="/templates">Template library</Link>
            </li>
            <li>
              <Link href={`/templates/${plan.template_id}`}>{plan.name}</Link>
            </li>
            <li>
              <span aria-current="page">Use template</span>
            </li>
          </ol>
        </nav>
        <h1 className="ux4g-heading-2xl-strong">Use template · {plan.name}</h1>
        <p className="ux4g-body-m-default">
          Pull this pack into editable drafts in order: forms → workflow → rules. Customize desks,
          SLA and fee via overlays. Publish only through maker-checker TSB pin.
        </p>
        <div className="sf-tag-row">
          <span className="ux4g-tag-outline-warning">Sample lab</span>
          <span className="ux4g-tag-tonal-neutral">Shared case-sequencing workflow</span>
          <span className="ux4g-tag-outline-warning">No auto-PUBLISH</span>
        </div>
      </section>

      {plan.catalogue_id === 'IND-SOC-002' ? (
        <Alert variant="info" title="Residence is the published golden">
          Prefer cloning a Licence or non-Residence certificate pack for new lab demos. Residence
          remains the sole production-style PUBLISHED golden unless the owner already published
          another.
        </Alert>
      ) : null}

      <TemplateUseWizard plan={plan} />
    </AppShell>
  );
}
