import { describe, it, expect } from 'vitest';
import { descriptionHash, trimCache, type EnrichmentCache } from '../src/enrich/cache.js';

const entry = { ai_key_skills: [], ai_core_responsibilities: null, ai_requirements_summary: null };

describe('descriptionHash', () => {
  it('is stable, 32 hex chars, and ignores surrounding whitespace', () => {
    expect(descriptionHash('build things')).toBe(descriptionHash('  build things  '));
    expect(descriptionHash('build things')).toMatch(/^[0-9a-f]{32}$/);
  });
  it('differs when the text differs', () => {
    expect(descriptionHash('build things')).not.toBe(descriptionHash('build other things'));
  });
});

describe('trimCache', () => {
  it('returns the cache untouched when it fits', () => {
    const cache: EnrichmentCache = { a: entry, b: entry };
    expect(trimCache(cache, 5)).toEqual(cache);
  });
  it('keeps the most recent entries when over the limit', () => {
    const cache: EnrichmentCache = { a: entry, b: entry, c: entry, d: entry };
    expect(Object.keys(trimCache(cache, 2))).toEqual(['c', 'd']);
  });
  it('handles an empty cache', () => {
    expect(trimCache({}, 3)).toEqual({});
  });
});
