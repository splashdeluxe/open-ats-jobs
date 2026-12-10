import { describe, it, expect } from 'vitest';
import { companyKey, jobHash, boardHash, computeExpired, pruneExpired, pruneOld, type RunState } from '../src/state.js';

const state = (seen: RunState['seen']): RunState => ({ lastRunAt: null, seen, etags: {} });

describe('hashes and keys', () => {
  it('companyKey joins platform and slug', () => {
    expect(companyKey('greenhouse', 'acme')).toBe('greenhouse:acme');
  });
  it('jobHash canonicalises case, query, fragment and trailing slash', () => {
    const a = jobHash('https://Example.com/Jobs/1/?utm=x#top');
    const b = jobHash('https://example.com/jobs/1');
    expect(a).toBe(b);
    expect(a).toHaveLength(32);
  });
  it('jobHash differs for different jobs, boardHash for different bodies', () => {
    expect(jobHash('https://example.com/jobs/1')).not.toBe(jobHash('https://example.com/jobs/2'));
    expect(boardHash('abc')).not.toBe(boardHash('abd'));
    expect(boardHash('abc')).toBe(boardHash('abc'));
  });
});

describe('computeExpired', () => {
  const seen = {
    h1: { t: '2026-12-01T00:00:00Z', c: 'greenhouse:acme' },
    h2: { t: '2026-12-01T00:00:00Z', c: 'greenhouse:acme' },
    h3: { t: '2026-12-01T00:00:00Z', c: 'lever:beta' },
  };
  it('reports only jobs from crawled companies that were not observed', () => {
    const gone = computeExpired(state(seen), new Set(['greenhouse:acme']), new Set(['h1']));
    expect(gone).toEqual([{ hash: 'h2', company: 'greenhouse:acme', firstSeen: '2026-12-01T00:00:00Z' }]);
  });
  it('never expires a company that was not crawled this run', () => {
    expect(computeExpired(state(seen), new Set(), new Set())).toEqual([]);
  });
});

describe('pruning', () => {
  it('pruneExpired deletes exactly the given hashes', () => {
    const s = state({ h1: { t: '2026-12-01T00:00:00Z', c: 'a' }, h2: { t: '2026-12-01T00:00:00Z', c: 'a' } });
    pruneExpired(s, new Set(['h1']));
    expect(Object.keys(s.seen)).toEqual(['h2']);
  });
  it('pruneOld removes entries past the retention window and counts them', () => {
    const now = new Date('2026-12-10T00:00:00Z');
    const s = state({
      old: { t: '2026-01-01T00:00:00Z', c: 'a' },
      fresh: { t: '2026-12-09T00:00:00Z', c: 'a' },
      broken: { t: 'not-a-date', c: 'a' },
    });
    expect(pruneOld(s, 90, now)).toBe(1);
    expect(Object.keys(s.seen).sort()).toEqual(['broken', 'fresh']);
  });
});
