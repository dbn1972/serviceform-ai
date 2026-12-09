import { Alert, AppShell, Card } from '@serviceform/ui-ux4g';
import {
  TEMPLATE_LIBRARY_LAB_DEMO_CATALOGUE_ID,
  templateByCatalogueId,
} from '@serviceform/service-templates';
import Link from 'next/link';
import { StudioNav } from '../../../components/StudioNav';

export default function NewServicePage() {
  const demo = templateByCatalogueId(TEMPLATE_LIBRARY_LAB_DEMO_CATALOGUE_ID);
  return (
    <AppShell
      surface="service_studio"
      title="Service Design Studio"
      environmentLabel="SAMPLE_LAB"
      nav={<StudioNav />}
    >
      <section className="sf-page-hero">
        <h1 className="ux4g-heading-2xl-strong">New service from template</h1>
        <p className="ux4g-body-m-default">
          Pull a pack from the template library, extend metadata in order (forms → workflow →
          rules), then publish only via maker-checker TSB pin. No bespoke backend for a normal
          service.
        </p>
        <div className="sf-tag-row">
          <span className="ux4g-tag-outline-warning">Sample lab</span>
          <span className="ux4g-tag-outline-warning">No auto-PUBLISH</span>
        </div>
      </section>

      <Alert variant="info" title="Library vs citizen offer">
        Browsing a template does not offer it to citizens. SAMPLE_LAB_DUMMY packs stay labeled and
        never auto-PUBLISH. Residence remains the sole production-style PUBLISHED golden unless
        already otherwise.
      </Alert>

      <Card
        title="Step 1 — Choose a template"
        subtitle="214 Certificate / Birth / Licence / Permit packs"
        footer={
          <div className="sf-actions">
            <Link className="ux4g-btn-primary ux4g-btn-m" href="/templates">
              Browse template library
            </Link>
            {demo ? (
              <Link
                className="ux4g-btn-outline-primary ux4g-btn-m"
                href={`/templates/use/${demo.template_id}`}
              >
                Lab demo · Use {demo.name}
              </Link>
            ) : null}
          </div>
        }
      >
        <p className="ux4g-body-m-default">
          Prefer a Licence or non-Residence certificate for new lab demos. The Use template wizard
          starts from the shared case-sequencing workflow and SAMPLE_LAB_DUMMY policy overlays
          (LGD-S-01 pilot pattern).
        </p>
      </Card>

      <Card
        title="Step 2 — Extend in order"
        subtitle="Forms → workflow → rules · then fee / SLA / evidence overlays"
        footer={
          <div className="sf-actions">
            <Link className="ux4g-btn-outline-primary ux4g-btn-m" href="/forms">
              Forms designer
            </Link>
            <Link className="ux4g-btn-outline-primary ux4g-btn-m" href="/workflows">
              Workflow designer
            </Link>
            <Link className="ux4g-btn-outline-neutral ux4g-btn-m" href="/rules">
              Rules designer
            </Link>
          </div>
        }
      >
        <p className="ux4g-body-m-default">
          Customize desks, SLA and fee via overlays — no hard-coded jurisdiction names in domain
          logic. DigiLocker remains SIMULATED.
        </p>
      </Card>

      <Card
        title="Step 3 — Maker-checker publication"
        subtitle="Published versions are immutable"
        footer={
          <div className="sf-actions">
            <Link className="ux4g-btn-outline-primary ux4g-btn-m" href="/publication">
              Open Publication desk
            </Link>
          </div>
        }
      >
        <p className="ux4g-body-m-default">
          Submit a publication request. A different officer approves; the maker cannot self-approve.
          Citizen offer appears only after the approved TSB pin.
        </p>
      </Card>
    </AppShell>
  );
}
