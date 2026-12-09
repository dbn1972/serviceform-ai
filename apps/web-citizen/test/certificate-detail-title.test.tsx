import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { applicationServiceTitle } from '../components/CertificateDetail';
import { CitizenPageHeader } from '../components/CitizenPageHeader';
import { serviceName } from '../lib/portal/forms';

/**
 * UAT-TL-1: citizen /certificates/{id} H1 must come from pack/service metadata,
 * never hard-coded "Residence Certificate" for Income / Trade Licence / other packs.
 */
describe('Certificate detail title (UAT-TL-1)', () => {
  it('resolves pack titles from catalogue metadata via serviceName', () => {
    expect(serviceName('IND-SOC-031')).toBe('Income Certificate (individual)');
    expect(serviceName('IND-BTP-001')).toBe('Trade Licence');
    expect(serviceName('IND-SOC-002')).toBe('Residence Certificate');
  });

  it('applicationServiceTitle prefers service_name and never defaults to Residence', () => {
    expect(applicationServiceTitle({ service_name: 'Income Certificate (individual)' })).toBe(
      'Income Certificate (individual)',
    );
    expect(applicationServiceTitle({ service_name: 'Trade Licence' })).toBe('Trade Licence');
    expect(applicationServiceTitle({ service_name: '  ' })).toBe('Application');
    expect(applicationServiceTitle({ service_name: null })).toBe('Application');
    expect(applicationServiceTitle({})).toBe('Application');
  });

  it('renders H1 from metadata for Income and Trade Licence', () => {
    const incomeTitle = applicationServiceTitle({ service_name: serviceName('IND-SOC-031') });
    const income = renderToStaticMarkup(
      <CitizenPageHeader
        crumbs={[{ href: '/certificates', label: 'My applications' }, { label: 'Ref C667967D' }]}
        title={incomeTitle}
        lead="Application reference C667967D."
        meta={<span className="ux4g-tag-tonal-neutral">IND-SOC-031</span>}
      />,
    );
    expect(income).toContain(`>${incomeTitle}</h1>`);
    expect(income).toContain('IND-SOC-031');
    expect(income).not.toContain('Residence Certificate');

    const trade = renderToStaticMarkup(
      <CitizenPageHeader
        crumbs={[{ href: '/certificates', label: 'My applications' }, { label: 'Ref A75A02CE' }]}
        title={applicationServiceTitle({ service_name: serviceName('IND-BTP-001') })}
        lead="Application reference A75A02CE."
        meta={<span className="ux4g-tag-tonal-neutral">IND-BTP-001</span>}
      />,
    );
    expect(trade).toContain('>Trade Licence</h1>');
    expect(trade).not.toContain('Residence Certificate');
  });

  it('certificate detail page does not hard-code Residence Certificate', () => {
    const pageSrc = readFileSync(join(__dirname, '../app/certificates/[id]/page.tsx'), 'utf8');
    expect(pageSrc).not.toContain('Residence Certificate');
    expect(pageSrc).toContain('CertificateDetail');
  });
});
