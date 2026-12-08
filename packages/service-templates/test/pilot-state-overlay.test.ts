import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import {
  SAMPLE_LAB_PILOT_LGD_STATE_CODE,
  assertSampleLabDummyAllowed,
} from '../src/sample-lab-dummy';
import {
  clonePilotStateOverlay,
  loadDefaultPilotStateOverlay,
  loadPilotStateManifest,
  loadPilotStateOverlay,
  resolveSampleLabOwnerConfig,
} from '../src/sample-lab-dummy-resolve';

const ROOT = join(fileURLToPath(new URL('../../..', import.meta.url)));
const CLONE_CODE = 'LGD-S-99';
const CLONE_PATH = join(
  ROOT,
  'templates/certificate-packs/sample-lab-dummy/pilot-state',
  `${CLONE_CODE}.json`,
);

afterEach(() => {
  if (existsSync(CLONE_PATH)) rmSync(CLONE_PATH);
});

describe('SAMPLE_LAB pilot-state overlays (SF-122)', () => {
  it('manifest pins one pilot LGD state code (no place names)', () => {
    const manifest = loadPilotStateManifest();
    expect(manifest.pilot_lgd_state_code).toBe(SAMPLE_LAB_PILOT_LGD_STATE_CODE);
    expect(manifest.pilot_lgd_state_code).toBe('LGD-S-01');
    expect(manifest.policy_kind).toBe('SAMPLE_LAB_DUMMY');
  });

  it('default pilot overlay finalizes fee / eligibility / evidence / SLA for LGD-S-01', () => {
    const pilot = loadDefaultPilotStateOverlay();
    expect(pilot.lgd_state_code).toBe('LGD-S-01');
    expect(pilot.jurisdiction.allowed_states).toEqual(['LGD-S-01']);
    expect(pilot.jurisdiction.allowed_districts).toEqual(['LGD-D-0101', 'LGD-D-0102']);
    expect(pilot.jurisdiction.allowed_municipalities).toEqual(['LGD-U-010101', 'LGD-U-010102']);
    expect((pilot.fee as { amount_minor_units: number }).amount_minor_units).toBe(999);
    expect(
      (pilot.service_time as { processing_days_working: number }).processing_days_working,
    ).toBe(15);
    expect(String((pilot.eligibility as { summary: string }).summary)).toMatch(/SAMPLE_LAB_DUMMY/);
    expect(
      (pilot.evidence as { mandatory_documents: unknown[] }).mandatory_documents.length,
    ).toBeGreaterThanOrEqual(2);
    expect(pilot.honesty_stamp).toMatch(/SAMPLE_LAB_DUMMY/);
    expect(pilot.certified).toBe(false);
    expect(pilot.g6).toBe(false);
    expect(pilot.not_statutory).toBe(true);
  });

  it('resolve merges pilot into certificate pack owner-config; fail-closed outside SAMPLE_LAB', () => {
    const resolved = resolveSampleLabOwnerConfig('IND-SOC-003');
    expect(resolved['pilot_lgd_state_code']).toBe('LGD-S-01');
    expect(
      (resolved['jurisdiction'] as { pilot_state_or_jurisdiction: string })
        .pilot_state_or_jurisdiction,
    ).toBe('LGD-S-01');
    expect(
      (resolved['evidence'] as { mandatory_documents: { document_code: string }[] })
        .mandatory_documents[0]?.document_code,
    ).toMatch(/LGD_S_01/);
    expect(() => assertSampleLabDummyAllowed('PRODUCTION')).toThrow(/fail-closed/);
    expect(() => resolveSampleLabOwnerConfig('IND-SOC-003', null, 'PRODUCTION')).toThrow(
      /fail-closed/,
    );
  });

  it('clonePilotStateOverlay pulls pilot and remaps LGD codes without backend per state', () => {
    const result = clonePilotStateOverlay({
      fromLgdStateCode: 'LGD-S-01',
      toLgdStateCode: CLONE_CODE,
      allowedDistricts: ['LGD-D-9901'],
      allowedMunicipalities: ['LGD-U-990101'],
      fee: { currency: 'INR', amount_minor_units: 1500 },
      service_time: { processing_days_working: 10, clock_start_event: 'APPLICATION_SUBMITTED' },
      overwrite: true,
      environmentLabel: 'SAMPLE_LAB',
    });
    expect(result.to_lgd_state_code).toBe(CLONE_CODE);
    expect(result.certified).toBe(false);
    expect(result.g6).toBe(false);
    expect(result.not_statutory).toBe(true);
    expect(result.pilot_overlay.jurisdiction.allowed_states).toEqual([CLONE_CODE]);
    expect(result.pilot_overlay.jurisdiction.allowed_districts).toEqual(['LGD-D-9901']);
    expect((result.pilot_overlay.fee as { amount_minor_units: number }).amount_minor_units).toBe(
      1500,
    );
    expect(
      (result.pilot_overlay.service_time as { processing_days_working: number })
        .processing_days_working,
    ).toBe(10);
    expect(String((result.pilot_overlay.eligibility as { summary: string }).summary)).toContain(
      CLONE_CODE,
    );
    expect(existsSync(CLONE_PATH)).toBe(true);
    const onDisk = loadPilotStateOverlay(CLONE_CODE);
    expect(onDisk?.lgd_state_code).toBe(CLONE_CODE);
    expect(JSON.parse(readFileSync(CLONE_PATH, 'utf8')).honesty_stamp).toMatch(
      /cloned from LGD-S-01/,
    );
  });
});
