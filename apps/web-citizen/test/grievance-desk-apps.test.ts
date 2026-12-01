import { describe, expect, it } from 'vitest';

/**
 * A1: GET /api/portal/applications returns `{ id, catalogue_id, status }`.
 * GrievanceDesk must map that shape without reading undefined `.slice`.
 */
function applicationOptionId(a: {
  id?: string;
  application_id?: string;
}): string | null {
  const id = a.id ?? a.application_id;
  return typeof id === 'string' && id.length > 0 ? id : null;
}

function applicationOptions(
  apps: { id?: string; application_id?: string; catalogue_id?: string; status?: string }[],
) {
  return apps.flatMap((a) => {
    const id = applicationOptionId(a);
    if (!id) return [];
    return [
      {
        value: id,
        label:
          (a.catalogue_id ?? 'Application') +
          ' · ' +
          id.slice(0, 8) +
          (a.status ? ` · ${a.status}` : ''),
      },
    ];
  });
}

describe('A1 grievance application option mapping', () => {
  it('maps the real portal applications list shape (id, not application_id)', () => {
    const options = applicationOptions([
      {
        id: '1caf1331-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        catalogue_id: 'IND-SOC-002',
        status: 'ISSUED',
      },
    ]);
    expect(options).toHaveLength(1);
    expect(options[0]?.value).toBe('1caf1331-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
    expect(options[0]?.label).toContain('1caf1331');
    expect(options[0]?.label).toContain('IND-SOC-002');
  });

  it('tolerates legacy application_id and skips empty rows', () => {
    expect(
      applicationOptions([
        { application_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', status: 'SUBMITTED' },
        {},
      ]),
    ).toEqual([
      {
        value: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        label: 'Application · bbbbbbbb · SUBMITTED',
      },
    ]);
  });
});
