import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../..');
const repoRoot = join(root, '../..');
const SCHEMA_MIGRATION = 'db/migrations/1762400000000_cmp-010-ai-form-assistant.sql';
const OUTBOX_MIGRATION = 'db/migrations/1762400000001_cmp-010-outbox.sql';

function json<T>(rel: string): T {
  return JSON.parse(readFileSync(join(root, rel), 'utf8')) as T;
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? sourceFiles(p) : [p];
  });
}

describe('CMP-010 component contracts', () => {
  it('OpenAPI exposes assist interfaces; AsyncAPI lists advisory events', () => {
    const openapi = json<{ paths: Record<string, unknown> }>('contracts/openapi.json');
    for (const p of [
      '/v1/form-assist/sessions',
      '/v1/form-assist/sessions/{id}',
      '/v1/form-assist/sessions/{id}/invoke',
    ]) {
      expect(openapi.paths[p]).toBeTruthy();
    }
    const asyncapi = json<{
      channels: Record<string, { messages: Record<string, unknown> }>;
    }>('contracts/asyncapi.json');
    const messages = Object.keys(
      asyncapi.channels['sf.aiformassist.events.v1']?.messages ?? {},
    ).sort();
    expect(messages).toEqual(
      ['FormAssistBlocked', 'FormAssistCompleted', 'FormAssistSessionCreated'].sort(),
    );
  });

  it('isolation entities declare FORCE RLS tables present in migration', () => {
    const iso = json<{ entities: { entity: string; isolation_class: string }[] }>(
      'contracts/isolation.json',
    );
    const migration = readFileSync(join(repoRoot, SCHEMA_MIGRATION), 'utf8');
    const outbox = readFileSync(join(repoRoot, OUTBOX_MIGRATION), 'utf8');
    for (const row of iso.entities) {
      if (row.isolation_class !== 'TENANT_SCOPED') continue;
      const table = row.entity;
      const blob = table.includes('outbox') || table.includes('inbox') ? outbox : migration;
      expect(blob).toContain(`ALTER TABLE ${table} FORCE ROW LEVEL SECURITY`);
    }
    expect(migration).toContain('CHECK (advisory_only)');
    expect(migration).toContain('CHECK (NOT statutory_decision)');
    expect(migration).toContain('authoritative_decision_by_this_component = false');
  });

  it('source tree has no direct provider SDK / model host clients', () => {
    const forbidden =
      /(openai|anthropic|bedrock|langchain|@ai-sdk|textract|cohere|vertexai|generative)/i;
    const files = sourceFiles(join(root, 'src')).filter((f) => f.endsWith('.ts'));
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      expect(text, file).not.toMatch(forbidden);
      expect(text, file).not.toMatch(/from ['"]@serviceform\/cmp-039/);
    }
  });

  it('depends on shared ai-assistants scaffold for gateway port', () => {
    const pkg = json<{ dependencies: Record<string, string> }>('package.json');
    expect(pkg.dependencies['@serviceform/ai-assistants']).toBe('workspace:*');
  });
});
