/**
 * Capture SAMPLE_LAB G5 / resilience / TSB seal JSON results for evidence packs.
 * CERTIFIED=false. G6=false. DigiLocker binding DEFERRED.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runSampleLabG5Harness } from '../../tests/performance/m10/g5-lab-harness.ts';
import { runSampleLabBackupRollbackDrill } from '../../tests/resilience/m10/backup-rollback-lab-harness.ts';
import {
  SAMPLE_LAB_TSB_SEAL_CATALOGUE,
  proveLabTsbEngSeal,
} from '../../packages/m10-sample-lab/src/tsb-seal-catalogue.ts';

const outDir = process.argv[2] ?? 'evidence/SF-114-G5-RESILIENCE-TSB/results';
mkdirSync(outDir, { recursive: true });

const g5 = runSampleLabG5Harness({ soak_seconds: 5 });
writeFileSync(join(outDir, 'g5-lab-result.json'), `${JSON.stringify(g5, null, 2)}\n`);

const resilience = runSampleLabBackupRollbackDrill({ now: new Date().toISOString() });
writeFileSync(
  join(outDir, 'resilience-lab-result.json'),
  `${JSON.stringify(resilience, null, 2)}\n`,
);

const target = SAMPLE_LAB_TSB_SEAL_CATALOGUE.targets[0];
if (!target) throw new Error('missing SAMPLE_LAB seal target');
const att = proveLabTsbEngSeal({
  environment: 'CI',
  now: new Date().toISOString(),
  binding: {
    binding_id: target.tenant_service_binding_id,
    catalogue_id: target.catalogue_id,
    binding_key: target.binding_key,
    offering_ref: target.offering_ref,
    metadata_bundle_ref: target.metadata_bundle_ref,
    status: 'PUBLISHED',
    pins: target.pins,
    artifact_hash: target.artifact_hash,
  },
});
writeFileSync(join(outDir, 'tsb-lab-seal-attestation.json'), `${JSON.stringify(att, null, 2)}\n`);

const summary = {
  CERTIFIED: false,
  g6: false,
  g6_issued: false,
  self_certified: false,
  digilocker_binding: 'DEFERRED',
  g5_pass: g5.pass,
  resilience_pass: resilience.pass,
  lab_eng_sealed: att.lab_eng_sealed,
  lab_publish_path_sealed: att.lab_publish_path_sealed,
  tsb_immutability_sealed: att.tsb_immutability_sealed,
};
writeFileSync(join(outDir, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`);

if (!g5.pass || !resilience.pass || !att.lab_eng_sealed || !att.lab_publish_path_sealed) {
  console.error('SAMPLE_LAB capture failed', summary);
  process.exit(1);
}
console.log('SAMPLE_LAB capture ok', summary);
