import { describe, it, expect } from 'vitest';
import { parseLocationString, buildLocationBundle } from '../src/normalize/location.js';

describe('parseLocationString: order does not matter', () => {
  it('parses "City, Country"', () => {
    const hit = parseLocationString('Bengaluru, India');
    expect(hit.loc.country).toBe('India');
    expect(hit.loc.city).toBe('Bengaluru');
    expect(hit.remote).toBe(false);
  });
  it('parses "Country, City" the same way (the Workday order)', () => {
    const hit = parseLocationString('India, Bengaluru');
    expect(hit.loc.country).toBe('India');
    expect(hit.loc.city).toBe('Bengaluru');
  });
  it('resolves a known city and fills country and coordinates from it', () => {
    const hit = parseLocationString('Berlin');
    expect(hit.loc.city).toBe('Berlin');
    expect(hit.loc.country).toBe('Germany');
    expect(hit.lat).not.toBeNull();
    expect(hit.lng).not.toBeNull();
  });
  it('"Berlin, Maryland" is not plotted in Germany', () => {
    // The state name resolves, and because it disagrees with the Berlin city
    // record's admin, the country is not backfilled from that record and its
    // German coordinates are not trusted: this Berlin is the Maryland one.
    const hit = parseLocationString('Berlin, Maryland');
    expect(hit.loc.city).toBe('Berlin');
    expect(hit.loc.admin).toBe('Maryland');
    expect(hit.loc.country).toBeNull();
    expect(hit.lat).toBeNull();
    expect(hit.lng).toBeNull();
  });
  it('"Paris, Texas" likewise gets no French coordinates', () => {
    const hit = parseLocationString('Paris, Texas');
    expect(hit.loc.city).toBe('Paris');
    expect(hit.loc.admin).toBe('Texas');
    expect(hit.loc.country).toBeNull();
    expect(hit.lat).toBeNull();
  });
});

describe('parseLocationString: remote markers and noise', () => {
  it('flags remote and keeps the place', () => {
    const hit = parseLocationString('Remote - Berlin, Germany');
    expect(hit.remote).toBe(true);
    expect(hit.loc.city).toBe('Berlin');
    expect(hit.loc.country).toBe('Germany');
  });
  it('flags a pure remote marker as remote and yields no city', () => {
    // "fully remote" is stripped as one marker (longest first), so no
    // leftover token remains to be misread as a city.
    const hit = parseLocationString('Fully Remote');
    expect(hit.remote).toBe(true);
    expect(hit.loc).toEqual({ city: null, admin: null, country: null });
    expect(hit.lat).toBeNull();
  });
  it('strips "remote-first" as one marker, not as bare "remote"', () => {
    const hit = parseLocationString('Remote-first - Berlin, Germany');
    expect(hit.remote).toBe(true);
    expect(hit.loc.city).toBe('Berlin');
  });
  it('drops noise tokens like "Multiple locations"', () => {
    const hit = parseLocationString('Multiple locations');
    expect(hit.loc).toEqual({ city: null, admin: null, country: null });
  });
  it('returns the empty result for empty input', () => {
    expect(parseLocationString('')).toEqual({
      loc: { city: null, admin: null, country: null },
      lat: null, lng: null, remote: false,
    });
  });
  it('keeps an unknown place as an unresolved city instead of dropping it', () => {
    const hit = parseLocationString('Smalltown, Germany');
    expect(hit.loc.city).toBe('Smalltown');
    expect(hit.loc.country).toBe('Germany');
    expect(hit.lat).toBeNull();
  });
});

describe('buildLocationBundle', () => {
  it('aggregates cities, countries, coordinates and the remote flag', () => {
    const bundle = buildLocationBundle(['Berlin, Germany', 'Remote - Munich, Germany']);
    expect(bundle.cities_derived).toEqual(expect.arrayContaining(['Berlin', 'Munich']));
    expect(bundle.countries_derived).toEqual(['Germany']);
    expect(bundle.anyRemote).toBe(true);
    expect(bundle.lats_derived).toHaveLength(2);
  });
  it('dedupes repeated places', () => {
    const bundle = buildLocationBundle(['Berlin', 'Berlin, Germany']);
    expect(bundle.cities_derived).toEqual(['Berlin']);
    expect(bundle.countries_derived).toEqual(['Germany']);
  });
  it('handles an empty list', () => {
    const bundle = buildLocationBundle([]);
    expect(bundle.locations_derived).toEqual([]);
    expect(bundle.anyRemote).toBe(false);
  });
});
