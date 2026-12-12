import { describe, expect, it } from 'vitest';
import { SAMPLE_LAB_GRIEVANCE_ROUTING } from '../src/grievance-catalogue.js';

/** CMP-027 `isUuid` — opaque lab pins must be real UUIDs or FILE refuses SF-SYS-003. */
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

describe('SAMPLE_LAB grievance routing pins', () => {
  it('uses CMP-027-valid UUIDs for organisation and jurisdiction', () => {
    expect(SAMPLE_LAB_GRIEVANCE_ROUTING.organisation_id).toMatch(UUID_RE);
    expect(SAMPLE_LAB_GRIEVANCE_ROUTING.jurisdiction_id).toMatch(UUID_RE);
  });
});
