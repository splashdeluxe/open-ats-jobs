import { describe, it, expect } from 'vitest';
import { CITY_LOOKUP, COUNTRY_LOOKUP, STATE_LOOKUP, ALL_STATE_NAMES, normalizeToken } from '../src/normalize/geo.js';

describe('normalizeToken', () => {
  it('lowercases and trims', () => {
    expect(normalizeToken('  Berlin ')).toBe('berlin');
  });
});

describe('country lookup', () => {
  it('resolves canonical names, ISO codes and aliases to one country', () => {
    expect(COUNTRY_LOOKUP.get(normalizeToken('Germany'))).toBe('Germany');
    expect(COUNTRY_LOOKUP.get(normalizeToken('DE'))).toBe('Germany');
    expect(COUNTRY_LOOKUP.get(normalizeToken('Deutschland'))).toBe('Germany');
    expect(COUNTRY_LOOKUP.get(normalizeToken('USA'))).toBe('United States');
    expect(COUNTRY_LOOKUP.get(normalizeToken('UK'))).toBe('United Kingdom');
  });
  it('does not know fictional countries', () => {
    expect(COUNTRY_LOOKUP.get(normalizeToken('Narnia'))).toBeUndefined();
  });
});

describe('city lookup', () => {
  it('carries admin, country and coordinates for a known hub', () => {
    const berlin = CITY_LOOKUP.get(normalizeToken('Berlin'));
    expect(berlin?.country).toBe('Germany');
    expect(berlin?.lat).toBeCloseTo(52.52);
    expect(berlin?.lng).toBeCloseTo(13.405);
  });
  it('every city record points at a country the country table knows', () => {
    for (const record of CITY_LOOKUP.values()) {
      expect(COUNTRY_LOOKUP.get(normalizeToken(record.country))).toBe(record.country);
    }
  });
});

describe('state lookup', () => {
  it('maps two-letter codes to full state names that the name set knows', () => {
    expect(STATE_LOOKUP.get('md')).toBe('Maryland');
    expect(STATE_LOOKUP.get('ca')).toBe('California');
    for (const full of STATE_LOOKUP.values()) {
      expect(ALL_STATE_NAMES.has(normalizeToken(full))).toBe(true);
    }
  });
});
