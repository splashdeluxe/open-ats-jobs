import { describe, it, expect } from 'vitest';
import { PLATFORM_IDS, WORK_ARRANGEMENTS, EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, derivedLocationSchema, normalizedJobSchema } from '../src/normalize/schema.js';

describe('schema constants', () => {
  it('knows the wave-1 platforms', () => {
    for (const id of ['greenhouse', 'lever', 'ashby', 'workday', 'workable', 'personio']) {
      expect(PLATFORM_IDS).toContain(id);
    }
  });
  it('has no duplicate platform ids', () => {
    expect(new Set(PLATFORM_IDS).size).toBe(PLATFORM_IDS.length);
  });
  it('pins the arrangement, employment and experience vocabularies', () => {
    expect(WORK_ARRANGEMENTS).toEqual(['On-site', 'Hybrid', 'Remote OK', 'Remote Solely']);
    expect(EMPLOYMENT_TYPES).toContain('FULL_TIME');
    expect(EXPERIENCE_LEVELS).toEqual(['0-2', '2-5', '5-10', '10+']);
  });
});

describe('derivedLocationSchema', () => {
  it('accepts a full location and an all-null one', () => {
    expect(derivedLocationSchema.parse({ city: 'Berlin', admin: 'Berlin', country: 'Germany' }).city).toBe('Berlin');
    expect(derivedLocationSchema.parse({ city: null, admin: null, country: null }).country).toBeNull();
  });
  it('rejects a missing slot', () => {
    expect(derivedLocationSchema.safeParse({ city: 'Berlin' }).success).toBe(false);
  });
});

describe('normalizedJobSchema', () => {
  it('rejects an empty object: the schema is not all-optional', () => {
    expect(normalizedJobSchema.safeParse({}).success).toBe(false);
  });
});
