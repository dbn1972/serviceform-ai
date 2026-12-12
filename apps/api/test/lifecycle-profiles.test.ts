import Fastify from 'fastify';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  LAB_LIFECYCLE_CATALOGUE,
  isSampleLabLifecycleEnvironment,
  lifecycleBindingForCatalogue,
  loadLifecycleProfiles,
  registerLabLifecycleProfileRoutes,
} from '../src/platform/lifecycle-profiles.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const LAB_DIR = join(ROOT, 'fixtures/lab/platform');

describe('SAMPLE_LAB lifecycle profile lab routes (C7 / ADR-0009)', () => {
  it('loads fixture with licence@1.0.0 NEW_LINKED_CASE renewal', () => {
    const catalogue = loadLifecycleProfiles(LAB_DIR);
    expect(catalogue.certified).toBe(false);
    expect(catalogue.g6).toBe(false);
    expect(catalogue.profiles.licence.document_key).toBe('licence@1.0.0');
    expect(catalogue.profiles.licence.renewal.mode).toBe('NEW_LINKED_CASE');
    expect(catalogue.profiles.licence.expiry.validity_period).toBeNull();
    expect(lifecycleBindingForCatalogue('IND-BTP-001', catalogue)?.lifecycle_profile_ref).toBe(
      'licence@1.0.0',
    );
  });

  it('lists profiles in LOCAL and refuses PRODUCTION', async () => {
    expect(isSampleLabLifecycleEnvironment('LOCAL')).toBe(true);
    expect(isSampleLabLifecycleEnvironment('PRODUCTION')).toBe(false);

    const app = Fastify();
    registerLabLifecycleProfileRoutes(app, {
      environment: 'LOCAL',
      catalogue: LAB_LIFECYCLE_CATALOGUE,
    });
    const ok = await app.inject({ method: 'GET', url: '/v1/lab/lifecycle-profiles' });
    expect(ok.statusCode).toBe(200);
    const body = ok.json() as {
      certified: boolean;
      g6: boolean;
      digilocker_mode: string;
      catalogue: { profiles: { licence: { renewal: { mode: string } } } };
    };
    expect(body.certified).toBe(false);
    expect(body.g6).toBe(false);
    expect(body.digilocker_mode).toBe('SIMULATED');
    expect(body.catalogue.profiles.licence.renewal.mode).toBe('NEW_LINKED_CASE');
    await app.close();

    const prod = Fastify();
    registerLabLifecycleProfileRoutes(prod, {
      environment: 'PRODUCTION',
      catalogue: LAB_LIFECYCLE_CATALOGUE,
    });
    const denied = await prod.inject({ method: 'GET', url: '/v1/lab/lifecycle-profiles' });
    expect(denied.statusCode).toBe(403);
    await prod.close();
  });

  it('returns Trade Licence binding + licence profile', async () => {
    const app = Fastify();
    registerLabLifecycleProfileRoutes(app, {
      environment: 'CI',
      catalogue: LAB_LIFECYCLE_CATALOGUE,
    });
    const res = await app.inject({
      method: 'GET',
      url: '/v1/lab/lifecycle-profiles/IND-BTP-001',
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as {
      binding: { lifecycle_profile_ref: string };
      profile: { renewal: { mode: string } };
    };
    expect(body.binding.lifecycle_profile_ref).toBe('licence@1.0.0');
    expect(body.profile.renewal.mode).toBe('NEW_LINKED_CASE');
    await app.close();
  });
});
