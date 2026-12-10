import { describe, it, expect } from 'vitest';
import { stripHtml, normalizeEmploymentType, deriveEmploymentType } from '../src/normalize/derive.js';

describe('stripHtml', () => {
  it('turns block tags into line breaks and drops inline tags', () => {
    expect(stripHtml('<p>Hello</p><p>World</p>').split('\n').map((l) => l.trim())).toEqual(['Hello', 'World']);
  });
  it('removes script and style blocks with their contents', () => {
    const out = stripHtml('<style>.a{}</style><p>Keep</p><script>var x=1;</script>');
    expect(out).toBe('Keep');
  });
  it('decodes the common entities', () => {
    expect(stripHtml('Fish &amp; Chips &lt;3')).toBe('Fish & Chips <3');
  });
  it('treats null and undefined as empty', () => {
    expect(stripHtml(null)).toBe('');
    expect(stripHtml(undefined)).toBe('');
  });
});

describe('normalizeEmploymentType', () => {
  it('maps separator variants of full-time to one value', () => {
    for (const raw of ['full_time', 'FullTime', 'Full-time', 'FULL TIME']) {
      expect(normalizeEmploymentType(raw)).toBe('FULL_TIME');
    }
  });
  it('maps German and French contract words', () => {
    expect(normalizeEmploymentType('Vollzeit')).toBe('FULL_TIME');
    expect(normalizeEmploymentType('Teilzeit')).toBe('PART_TIME');
    expect(normalizeEmploymentType('CDI')).toBe('FULL_TIME');
    expect(normalizeEmploymentType('Praktikum')).toBe('INTERN');
  });
  it('returns OTHER for a stated value it cannot map, null for none', () => {
    expect(normalizeEmploymentType('gig-based moonlighting')).toBe('OTHER');
    expect(normalizeEmploymentType(null)).toBeNull();
    expect(normalizeEmploymentType('')).toBeNull();
  });
});

describe('deriveEmploymentType', () => {
  it('prefers the platform-supplied field over free text', () => {
    expect(deriveEmploymentType('part_time', 'Full-time Engineer', null, 'full-time role')).toBe('PART_TIME');
  });
  it('reads a schema.org employmentType from the HTML', () => {
    const html = '<script type="application/ld+json">{"employmentType":"CONTRACTOR"}</script>';
    expect(deriveEmploymentType(null, 'Engineer', html, '')).toBe('CONTRACTOR');
  });
  it('does not call an Internal Auditor an intern (word boundaries)', () => {
    expect(deriveEmploymentType(null, 'Internal Auditor', null, 'You will audit internal controls and report findings to the board.')).toBeNull();
  });
  it('finds a labelled field in the text', () => {
    expect(deriveEmploymentType(null, 'Engineer', null, 'Employment type: Part-time\nApply now.')).toBe('PART_TIME');
  });
  it('returns null when nothing says anything', () => {
    expect(deriveEmploymentType(null, 'Engineer', null, 'Build things with a small team.')).toBeNull();
  });
});
