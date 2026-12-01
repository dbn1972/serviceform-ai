import { applyJurisdictionScopeToFormSchema } from '@serviceform/service-templates';
import { labelForCode } from '@serviceform/service-templates/code-labels';
import {
  SAMPLE_LAB_PRIVACY_SCOPE_TEMPLATES,
  retentionEligibilityLabel,
  retentionKindLabel,
  scopeTemplateLabel,
} from '@serviceform/m10-sample-lab/privacy-catalogue';
import { describe, expect, it } from 'vitest';

// UAT A16: citizens see labels, not internal codes.
describe('human labels for codes', () => {
  it('labels the legacy sample states and LGD codes', () => {
    expect(labelForCode('OD')).toBe('Sample state');
    expect(labelForCode('XX')).toBe('Other (sample)');
    expect(labelForCode('LGD-S-03')).toBe('Sample state 03');
    expect(labelForCode('LGD-D-0101')).toBe('Sample district 0101');
    expect(labelForCode('UNKNOWN-1')).toBe('UNKNOWN-1');
  });

  it('keeps OD/XX out of the state dropdown after the jurisdiction overlay', () => {
    const schema = {
      type: 'object',
      properties: {
        state_code: {
          type: 'string',
          enum: ['OD', 'XX'],
          semanticElementId: 'SF-SEM-ADDR-STATE-CODE',
          'x-ux4g': { enum_labels: { OD: 'OD', XX: 'XX (other sample)' } },
        },
      },
    } as never;
    const scoped = applyJurisdictionScopeToFormSchema(schema, {
      allowed_states: ['LGD-S-01'],
      allowed_districts: [],
      allowed_municipalities: [],
    }) as { properties: { state_code: { 'x-ux4g': { enum_labels: Record<string, string> } } } };
    expect(scoped.properties.state_code['x-ux4g'].enum_labels).toEqual({
      OD: 'Sample state',
      XX: 'Other (sample)',
    });
  });

  it('privacy centre labels carry no component ids or enum codes', () => {
    for (const t of SAMPLE_LAB_PRIVACY_SCOPE_TEMPLATES) expect(t.label).not.toMatch(/CMP-\d+/);
    expect(scopeTemplateLabel('CMP-999', 'x')).toBe('Other personal data');
    expect(retentionKindLabel('ApplicationCase')).toBe('Your applications');
    expect(retentionEligibilityLabel('ACTIVE_ONLY_UNTIL_OWNER_PERIOD')).not.toMatch(/_/);
  });
});
