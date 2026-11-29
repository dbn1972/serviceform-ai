import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { DenyAllAuthz, SimulatedAllowAllAuthz } from '../../src/authz.js';
import { assertNoTenantIdentifyingHeaders } from '../../src/context.js';
import { Cmp010Error } from '../../src/errors.js';
import { parseAssistKind } from '../../src/domain/guard.js';

describe('CMP-010 security / INT-012 boundary', () => {
  it('DenyAllAuthz is fail-closed', async () => {
    const authz = new DenyAllAuthz();
    expect(
      await authz.authorize({
        tenant_id: 't',
        actor_id: 'a',
        actor_type: 'CITIZEN',
        action: 'FORM_ASSIST_CREATE',
      }),
    ).toBe(false);
  });

  it('routes default to DenyAllAuthz', () => {
    const src = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), '../../src/routes.ts'),
      'utf8',
    );
    expect(src).toMatch(/opts\.authz\s*\?\?\s*new\s+DenyAllAuthz\s*\(/);
    expect(src).not.toMatch(/opts\.authz\s*\?\?\s*new\s+SimulatedAllowAllAuthz\s*\(/);
  });

  it('rejects tenant-identifying headers', () => {
    expect(() => assertNoTenantIdentifyingHeaders({ 'x-tenant-id': 't1' })).toThrow(Cmp010Error);
    expect(() => assertNoTenantIdentifyingHeaders({ 'x-roles': 'admin' })).toThrow(Cmp010Error);
  });

  it('refuses statutory assist kinds at the gate', () => {
    expect(() => parseAssistKind('REJECT')).toThrow(Cmp010Error);
    expect(() => parseAssistKind('ELIGIBLE')).toThrow(Cmp010Error);
  });

  it('allow-all is only for simulated harnesses', async () => {
    const authz = new SimulatedAllowAllAuthz();
    expect(
      await authz.authorize({
        tenant_id: 'any',
        actor_id: 'any',
        actor_type: 'SYSTEM',
        action: 'FORM_ASSIST_READ',
      }),
    ).toBe(true);
  });

  it('migration encodes INT-012 hard CHECKs', () => {
    const migration = readFileSync(
      join(
        dirname(fileURLToPath(import.meta.url)),
        '../../../../db/migrations/1762400000000_cmp-010-ai-form-assistant.sql',
      ),
      'utf8',
    );
    expect(migration).toContain('FORCE ROW LEVEL SECURITY');
    expect(migration).toContain('sf_cmp010_rw');
    expect(migration).toMatch(/NOLOGIN/);
    expect(migration).toContain('NOT statutory_decision');
  });
});
