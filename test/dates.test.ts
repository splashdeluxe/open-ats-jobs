import { describe, it, expect } from 'vitest';
import { parseRelativeDate, toIso } from '../src/normalize/dates.js';

// Fixed run time, mid-day UTC, so the start-of-day flooring is observable.
const NOW = new Date('2026-08-18T12:34:56Z');

describe('parseRelativeDate: units beyond days', () => {
  it('resolves hours', () => {
    expect(parseRelativeDate('Posted 5 Hours Ago', NOW)).toBe('2026-08-18T00:00:00.000Z');
  });
  it('resolves weeks', () => {
    expect(parseRelativeDate('Posted 2 Weeks Ago', NOW)).toBe('2026-08-04T00:00:00.000Z');
  });
  it('resolves months as 30 days', () => {
    expect(parseRelativeDate('Posted 1 Month Ago', NOW)).toBe('2026-07-19T00:00:00.000Z');
  });
  it('resolves years as 365 days', () => {
    expect(parseRelativeDate('Posted 1 Year Ago', NOW)).toBe('2025-08-18T00:00:00.000Z');
  });
  it('resolves "Just posted" like today', () => {
    expect(parseRelativeDate('Just posted', NOW)).toBe('2026-08-18T00:00:00.000Z');
  });
  it('resolves yesterday', () => {
    expect(parseRelativeDate('Posted Yesterday', NOW)).toBe('2026-08-17T00:00:00.000Z');
  });
  it('returns null for empty and unparseable input', () => {
    expect(parseRelativeDate('', NOW)).toBeNull();
    expect(parseRelativeDate('Posted a while back', NOW)).toBeNull();
  });
});

describe('toIso', () => {
  it('passes an ISO string through as ISO', () => {
    expect(toIso('2026-08-01T10:00:00Z')).toBe('2026-08-01T10:00:00.000Z');
  });
  it('treats a small epoch number as seconds', () => {
    expect(toIso(1755000000)).toBe(new Date(1755000000 * 1000).toISOString());
  });
  it('treats a large epoch number as milliseconds', () => {
    expect(toIso(1755000000000)).toBe(new Date(1755000000000).toISOString());
  });
  it('accepts a numeric string epoch', () => {
    expect(toIso('1755000000')).toBe(new Date(1755000000 * 1000).toISOString());
  });
  it('routes relative prose to parseRelativeDate', () => {
    expect(toIso('Posted 3 Days Ago', NOW)).toBe('2026-08-15T00:00:00.000Z');
  });
  it('returns null for null, undefined, blanks and garbage', () => {
    expect(toIso(null)).toBeNull();
    expect(toIso(undefined)).toBeNull();
    expect(toIso('')).toBeNull();
    expect(toIso('not a date')).toBeNull();
  });
});
