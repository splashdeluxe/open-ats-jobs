import { describe, it, expect } from 'vitest';
import { SYSTEM_PROMPT, RESULT_SCHEMA, buildBatchPrompt } from '../src/enrich/prompts.js';

describe('buildBatchPrompt', () => {
  it('numbers each posting and includes its title', () => {
    const out = buildBatchPrompt([
      { index: 0, title: 'Engineer', text: 'Build things.' },
      { index: 1, title: 'Designer', text: 'Draw things.' },
    ]);
    expect(out).toContain('--- POSTING 0 ---');
    expect(out).toContain('Title: Engineer');
    expect(out).toContain('--- POSTING 1 ---');
    expect(out).toContain('Title: Designer');
  });
  it('truncates a posting body at 6000 characters', () => {
    const out = buildBatchPrompt([{ index: 0, title: 'T', text: 'x'.repeat(7000) }]);
    expect(out).not.toContain('x'.repeat(6001));
    expect(out).toContain('x'.repeat(6000));
  });
  it('an empty batch produces an empty prompt', () => {
    expect(buildBatchPrompt([])).toBe('');
  });
});

describe('prompt contract', () => {
  it('the system prompt forbids inventing requirements', () => {
    expect(SYSTEM_PROMPT).toContain('Do not invent requirements');
  });
  it('the result schema requires one complete result per posting', () => {
    expect(RESULT_SCHEMA.required).toEqual(['results']);
    const item = RESULT_SCHEMA.properties.results.items;
    expect(item.required).toEqual(['index', 'key_skills', 'core_responsibilities', 'requirements_summary']);
    expect(item.additionalProperties).toBe(false);
  });
});
