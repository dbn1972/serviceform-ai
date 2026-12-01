import {
  SearchIndexConsumer,
  SimulatedProjectionRules,
  type IndexOutcome,
  type ProjectionRule,
  type SearchStore,
} from '@serviceform/cmp-035-search-indexing';
import {
  CASE_EVENTS_TOPIC,
  STATE_CHANGED_EVENT,
  type StateChangedEnvelope,
} from './outbox-drain.js';

/**
 * SAMPLE_LAB INT-013 SIMULATED projection rule: CMP-015 `ApplicationStateChanged` -> one CMP-035
 * document per application with opaque facets only (no PII, no working data). `application_ref`
 * mirrors the application id the portals show; `case_state` is the new authoritative state.
 */
export const LAB_CASE_PROJECTION_RULE: ProjectionRule = {
  rule_id: '0d15ba00-0035-4000-8000-0d15ba0a5e01',
  rule_version: 1,
  status: 'PUBLISHED',
  source_cmp_id: 'CMP-015',
  topic: CASE_EVENTS_TOPIC,
  aggregate_type: 'ApplicationCase',
  upsert_event_types: [STATE_CHANGED_EVENT],
  remove_event_types: [],
  facets: [
    { name: 'application_ref', path: 'application_id', required: true },
    { name: 'case_state', path: 'to_state', required: true },
    { name: 'tenant_service_binding_id', path: 'tenant_service_binding_id', required: false },
  ],
};

export interface LabCaseSearchIndexer {
  name: string;
  handle(envelope: StateChangedEnvelope): Promise<IndexOutcome>;
}

/** CMP-035 consumer for the in-process lab outbox drain (CMP-038 stand-in; no Kafka). */
export function createLabCaseSearchIndexer(params: {
  store: SearchStore;
  indexerActorId: string;
  environment: string;
}): LabCaseSearchIndexer {
  const consumer = new SearchIndexConsumer({
    store: params.store,
    rules: new SimulatedProjectionRules([LAB_CASE_PROJECTION_RULE]),
    indexerActorId: params.indexerActorId,
    config: { environment: params.environment as 'LOCAL' | 'CI' },
  });
  return {
    name: 'CMP035',
    handle: (envelope) => consumer.ingest({ topic: CASE_EVENTS_TOPIC, envelope }),
  };
}
