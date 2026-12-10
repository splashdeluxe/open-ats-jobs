import { describe, it, expect } from 'vitest';
import { parseInput } from '../src/input.js';

describe('parseInput', () => {
  it('applies the documented defaults to an empty input', () => {
    const input = parseInput({});
    expect(input.timeRange).toBe('7d');
    expect(input.maxJobs).toBe(1000);
    expect(input.companies).toEqual([]);
    expect(input.includeDescription).toBe(true);
    expect(input.includeContactInfo).toBe(false);
    expect(input.enrichWithAI).toBe(false);
    expect(input.stateStoreName).toBe('open-ats-jobs-state');
    expect(input.enableSmartRecruiters).toBe(false);
  });
  it('accepts undefined as empty input', () => {
    expect(parseInput(undefined).maxJobs).toBe(1000);
  });
  it('keeps caller values and resolves company pairs untouched', () => {
    const input = parseInput({ companies: ['greenhouse:gitlab'], maxJobs: 50, timeRange: '24h' });
    expect(input.companies).toEqual(['greenhouse:gitlab']);
    expect(input.maxJobs).toBe(50);
    expect(input.timeRange).toBe('24h');
  });
  it('rejects out-of-range numbers with a readable error', () => {
    expect(() => parseInput({ maxJobs: 0 })).toThrow(/Invalid Actor input/);
    expect(() => parseInput({ maxJobs: 999999 })).toThrow(/maxJobs/);
  });
  it('rejects an unknown platform and an unknown time range', () => {
    expect(() => parseInput({ platforms: ['myspace'] })).toThrow(/Invalid Actor input/);
    expect(() => parseInput({ timeRange: '3d' })).toThrow(/Invalid Actor input/);
  });
});
