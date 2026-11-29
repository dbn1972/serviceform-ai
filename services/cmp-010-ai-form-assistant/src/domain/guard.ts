import {
  assertAssistiveCode,
  assertAssistiveText,
  AssistiveBoundaryError,
  namesBindingOutcome,
} from '@serviceform/ai-assistants';
import { Cmp010Error } from '../errors.js';
import { isAssistKind, type AssistKind } from './kinds.js';

const FIELD_CODE = /^[A-Z][A-Z0-9_]{1,63}$/;
const FORM_VERSION = /^[A-Za-z0-9._-]{1,128}$/;

export function parseAssistKind(value: string): AssistKind {
  if (!isAssistKind(value)) {
    throw new Cmp010Error('SF-SYS-003', {
      details: [{ code: 'INVALID_ASSIST_KIND', pointer: '/assist_kind' }],
    });
  }
  if (namesBindingOutcome(value)) {
    throw new Cmp010Error('SF-AI-001', {
      statusCode: 422,
      details: [{ code: 'STATUTORY_KIND_PROHIBITED', pointer: '/assist_kind' }],
    });
  }
  return value;
}

export function assertFieldCode(code: string): void {
  if (!FIELD_CODE.test(code) || namesBindingOutcome(code)) {
    throw new Cmp010Error('SF-SYS-003', {
      details: [{ code: 'INVALID_FIELD_CODE', pointer: '/field_code' }],
    });
  }
}

export function assertFormVersionRef(ref: string): void {
  if (!FORM_VERSION.test(ref)) {
    throw new Cmp010Error('SF-SYS-003', {
      details: [{ code: 'INVALID_FORM_VERSION_REF', pointer: '/form_version_ref' }],
    });
  }
}

export function enforceAssistiveOutput(text: string, suggestionCode?: string): void {
  try {
    assertAssistiveText(text);
    if (suggestionCode) assertAssistiveCode(suggestionCode);
  } catch (err) {
    if (err instanceof AssistiveBoundaryError) {
      throw new Cmp010Error('SF-AI-001', {
        statusCode: 422,
        details: [{ code: err.code, message: err.message }],
      });
    }
    throw err;
  }
}
