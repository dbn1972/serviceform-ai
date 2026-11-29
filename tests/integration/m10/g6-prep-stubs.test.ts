/**
 * Workstream 5 / SF-113 — REAL connector config stubs must stay OWNER_REQUIRED (no invented secrets).
 * Does not claim DigiLocker/SMS/Payment REAL complete. Does not claim G6 or CERTIFIED.
 * ADR-0007/0008 owner-directed ACCEPTED (29 Nov 2026 Asia/Calcutta) is asserted, not invented.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const HERE = dirname(fileURLToPath(import.meta.url));
const STUB_DIR = join(HERE, '../../../docs/verification/g6-prep/config-stubs');

const STUB_FILES = [
  'digilocker.real.env.stub',
  'sms-otp.real.env.stub',
  'payment.real.env.stub',
  'trusted-proxy.adr0008.env.stub',
] as const;

describe('M10 G6 prep config stubs (no invented credentials)', () => {
  it('stub directory lists expected REAL switch stubs', () => {
    const names = readdirSync(STUB_DIR);
    for (const file of STUB_FILES) {
      expect(names, file).toContain(file);
    }
  });

  it.each([...STUB_FILES])('%s keeps OWNER_REQUIRED and no fake secret values', (file) => {
    const text = readFileSync(join(STUB_DIR, file), 'utf8');
    expect(text).toContain('OWNER_REQUIRED');
    expect(text).toMatch(/G6=false|G6=false\./);
    // Refuse accidental committed secrets / sample keys.
    expect(text).not.toMatch(/(sk_live|sk_test|Bearer |AIza|AKIA)[A-Za-z0-9_-]/i);
    expect(text).not.toMatch(/password\s*=\s*[^\s#]+/i);
    expect(text).not.toMatch(/api[_-]?key\s*=\s*[^\s#OWNER_REQUIRED]+/i);
  });

  it('ADR readiness notes record owner-directed ACCEPTED with DigiLocker still out of scope', () => {
    const adrNote = readFileSync(
      join(HERE, '../../../docs/verification/g6-prep/ADR-0007-0008-OWNER-ACCEPT-READINESS.md'),
      'utf8',
    );
    expect(adrNote).toMatch(/Status of both ADRs:\s*ACCEPTED/);
    expect(adrNote).toMatch(/non-DigiLocker complete-all/);
    expect(adrNote).toMatch(/No policy invented/);
    expect(adrNote).toMatch(/DigiLocker REAL=false|Do not claim DigiLocker REAL/);
    expect(adrNote).toMatch(/N-3.*PROPOSED|still PROPOSED/);
  });

  it('ADR source files Status is ACCEPTED with audit authority', () => {
    const adr7 = readFileSync(
      join(HERE, '../../../docs/adr/ADR-0007-citizen-tenant-context-and-portal-session.md'),
      'utf8',
    );
    const adr8 = readFileSync(
      join(HERE, '../../../docs/adr/ADR-0008-trusted-bff-proxy-for-rate-limits.md'),
      'utf8',
    );
    expect(adr7).toMatch(/\|\s*Status\s*\|\s*\*\*ACCEPTED\*\*/);
    expect(adr8).toMatch(/\|\s*Status\s*\|\s*\*\*ACCEPTED\*\*/);
    expect(adr7).toMatch(/Debabrata Nayak/);
    expect(adr8).toMatch(/Debabrata Nayak/);
    expect(adr7).toMatch(/29 November 2026/);
    expect(adr8).toMatch(/29 November 2026/);
  });

  it('owner blocker list clears OB-01, keeps DigiLocker OB-03 uncleared', () => {
    const blockers = readFileSync(
      join(HERE, '../../../docs/verification/g6-prep/OWNER-BLOCKERS.md'),
      'utf8',
    );
    expect(blockers).toContain('OB-01');
    expect(blockers).toMatch(/OB-01[\s\S]*?\|\s*\*\*Yes\*\*/);
    expect(blockers).toContain('OB-03');
    expect(blockers).toMatch(/OB-03[\s\S]*?\|\s*\*\*No\*\*/);
    expect(blockers).toContain('DigiLocker/SMS/Payment REAL=false');
    expect(blockers).toMatch(/Do not claim DigiLocker|DigiLocker REAL/);
  });
});
