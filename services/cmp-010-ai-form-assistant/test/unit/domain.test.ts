import { describe, expect, it } from 'vitest';
import {
  assertFieldCode,
  enforceAssistiveOutput,
  parseAssistKind,
} from '../../src/domain/guard.js';
import { Cmp010Error } from '../../src/errors.js';

describe('CMP-010 domain guards', () => {
  it('accepts assistive kinds only', () => {
    expect(parseAssistKind('EXPLAIN_FIELD')).toBe('EXPLAIN_FIELD');
    expect(parseAssistKind('SUGGEST_VALUE')).toBe('SUGGEST_VALUE');
    expect(parseAssistKind('FORM_HELP')).toBe('FORM_HELP');
    expect(() => parseAssistKind('APPROVE')).toThrow(Cmp010Error);
    expect(() => parseAssistKind('ELIGIBILITY')).toThrow(Cmp010Error);
  });

  it('rejects binding field codes', () => {
    expect(() => assertFieldCode('RESIDENCE_ADDRESS')).not.toThrow();
    expect(() => assertFieldCode('APPROVE')).toThrow(Cmp010Error);
    expect(() => assertFieldCode('reject')).toThrow(Cmp010Error);
  });

  it('blocks statutory assistive output text', () => {
    expect(() => enforceAssistiveOutput('This field is your current address.')).not.toThrow();
    expect(() => enforceAssistiveOutput('The application is approved')).toThrow(Cmp010Error);
    expect(() => enforceAssistiveOutput('ok', 'REJECT')).toThrow(Cmp010Error);
  });
});
