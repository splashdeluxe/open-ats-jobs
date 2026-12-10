import { describe, it, expect } from 'vitest';
import { decodeEntities, safeJson, asArray, str, cleanLocations } from '../src/connectors/util.js';

describe('decodeEntities', () => {
  it('decodes named and numeric entities', () => {
    expect(decodeEntities('&lt;p&gt;Fish &amp; Chips&lt;/p&gt;')).toBe('<p>Fish & Chips</p>');
    expect(decodeEntities('&#65;&#x42;')).toBe('AB');
    expect(decodeEntities('&quot;hi&quot; &apos;there&apos;')).toBe('"hi" \'there\'');
  });
  it('does not double-decode an encoded ampersand sequence', () => {
    expect(decodeEntities('&amp;lt;')).toBe('&lt;');
  });
});

describe('safeJson', () => {
  it('parses valid JSON and returns null instead of throwing on bad input', () => {
    expect(safeJson('{"a":1}')).toEqual({ a: 1 });
    expect(safeJson('not json')).toBeNull();
    expect(safeJson('')).toBeNull();
  });
});

describe('small guards', () => {
  it('asArray passes arrays through and coerces anything else to empty', () => {
    expect(asArray([1, 2])).toEqual([1, 2]);
    expect(asArray('nope')).toEqual([]);
    expect(asArray(null)).toEqual([]);
  });
  it('str trims real strings and rejects blanks and non-strings', () => {
    expect(str('  Berlin ')).toBe('Berlin');
    expect(str('   ')).toBeNull();
    expect(str(42)).toBeNull();
    expect(str(null)).toBeNull();
  });
  it('cleanLocations drops empties, trims, and dedupes without reordering', () => {
    expect(cleanLocations([' Berlin ', null, 'Berlin', '', 'Munich', undefined])).toEqual(['Berlin', 'Munich']);
    expect(cleanLocations([])).toEqual([]);
  });
});
