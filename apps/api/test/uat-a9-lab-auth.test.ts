import { describe, expect, it, vi } from 'vitest';
import Fastify from 'fastify';
import { registerLabM08Routes, type LabM08OpsCatalogue } from '../src/platform/m08-ops.js';
import { registerLabSchedulerRoutes } from '../src/platform/scheduler.js';

const emptyCatalogue = {
  workload: { actor_id: '00800800-0000-4000-8000-008008008008', roles: [] as string[] },
  catalogue_version_id: '0d15ba00-0c08-4000-8000-0d15ba000c08',
  jurisdiction_code: 'IN-OD-SAMPLE-LAB',
  search_documents: [],
  metric_definitions: [],
  ops_samples: {},
  discovery_services: [],
} as unknown as LabM08OpsCatalogue;

describe('A9 lab routes require a session', () => {
  it('refuses M08 OpenSearch routes with 401 when no session', async () => {
    const app = Fastify({ logger: false });
    registerLabM08Routes(app, {
      catalogue: emptyCatalogue,
      seeder: { ensureCatalogueSeeded: async () => ({ seeded: true }) } as never,
      opensearchMirror: {
        status: () => ({ mode: 'SIMULATED', enabled: true }),
        syncFromSeeds: () => ({ upserted: 0 }),
        query: () => [],
      } as never,
      tenantId: '0d15ba00-0001-4000-8000-0d15ba0000d1',
      resolveContext: async () => null,
    });
    for (const url of [
      '/v1/lab/m08/opensearch',
      '/v1/lab/m08/opensearch/sync',
      '/v1/lab/m08/opensearch/query',
      '/v1/lab/m08/catalogue',
    ] as const) {
      const method = url.endsWith('/sync') || url.endsWith('/query') ? 'POST' : 'GET';
      const res =
        method === 'POST'
          ? await app.inject({ method: 'POST', url, payload: {} })
          : await app.inject({ method: 'GET', url });
      expect(res.statusCode, url).toBe(401);
      expect(res.json()).toMatchObject({ error_code: 'SF-AUTH-001' });
    }
    await app.close();
  });

  it('refuses appointments/mine without session and blocks citizen spoofed participant_ref', async () => {
    const listByParticipantRef = vi.fn(async () => ({
      status: 200,
      body: { appointments: [] },
    }));
    const app = Fastify({ logger: false });
    registerLabSchedulerRoutes(app, {
      catalogue: {
        appointment_types: [],
        slot_templates: [],
        wait_bindings: [],
        workload: { actor_id: 'x', roles: [] },
      } as never,
      seeder: { ensureCatalogueSeeded: async () => ({ seeded: true }) } as never,
      service: { listByParticipantRef } as never,
      resolveContext: async () => null,
    });
    const unauth = await app.inject({ method: 'GET', url: '/v1/lab/appointments/mine' });
    expect(unauth.statusCode).toBe(401);
    expect(unauth.json()).toMatchObject({ error_code: 'SF-AUTH-001' });
    await app.close();

    const citizenApp = Fastify({ logger: false });
    registerLabSchedulerRoutes(citizenApp, {
      catalogue: {
        appointment_types: [],
        slot_templates: [],
        wait_bindings: [],
        workload: { actor_id: 'x', roles: [] },
      } as never,
      seeder: { ensureCatalogueSeeded: async () => ({ seeded: true }) } as never,
      service: { listByParticipantRef } as never,
      resolveContext: async () =>
        ({
          actor: { id: 'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1', type: 'CITIZEN' },
          tenant_id: '0d15ba00-0001-4000-8000-0d15ba0000d1',
        }) as never,
    });
    const spoof = await citizenApp.inject({
      method: 'GET',
      url: '/v1/lab/appointments/mine?participant_ref=participant:citizen:other-person',
    });
    expect(spoof.statusCode).toBe(403);
    expect(spoof.json()).toMatchObject({ error_code: 'SF-AUTH-002' });
    expect(listByParticipantRef).not.toHaveBeenCalled();
    await citizenApp.close();

    const aid = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
    const getApplication = vi.fn(async () => ({
      status: 200,
      body: { application: { application_id: aid } },
    }));
    const ownedApp = Fastify({ logger: false });
    registerLabSchedulerRoutes(ownedApp, {
      catalogue: {
        appointment_types: [],
        slot_templates: [],
        wait_bindings: [],
        workload: { actor_id: 'x', roles: [] },
      } as never,
      seeder: { ensureCatalogueSeeded: async () => ({ seeded: true }) } as never,
      service: { listByParticipantRef } as never,
      resolveContext: async () =>
        ({
          actor: { id: 'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1', type: 'CITIZEN' },
          tenant_id: '0d15ba00-0001-4000-8000-0d15ba0000d1',
        }) as never,
      cases: { getApplication, listTransitions: vi.fn(), executeCommand: vi.fn() },
    });
    const linked = await ownedApp.inject({
      method: 'GET',
      url: `/v1/lab/appointments/mine?participant_ref=participant:application:${aid}`,
    });
    expect(linked.statusCode).toBe(200);
    expect(getApplication).toHaveBeenCalledOnce();
    expect(listByParticipantRef).toHaveBeenCalledWith(
      expect.anything(),
      `participant:application:${aid}`,
    );
    await ownedApp.close();
  });
});
