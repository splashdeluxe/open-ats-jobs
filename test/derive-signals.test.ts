import { describe, it, expect } from 'vitest';
import {
  deriveWorkArrangement, deriveExperienceLevel, detectLanguage,
  deriveVisaSponsorship, deriveTaxonomies, deriveDomain,
} from '../src/normalize/derive.js';
import type { RawJob } from '../src/normalize/schema.js';

const job = (patch: Partial<RawJob>): RawJob => ({
  sourceId: '1', title: 'Engineer', organization: 'Acme',
  url: 'https://example.com/jobs/1', locationsRaw: [], source: 'greenhouse',
  sourceDomain: 'example.com', companySlug: 'acme', ...patch,
});

describe('deriveWorkArrangement', () => {
  it('classifies hybrid and counts office days', () => {
    const r = deriveWorkArrangement(job({}), 'Hybrid role, 3 days per week in the office.', false, false);
    expect(r.arrangement).toBe('Hybrid');
    expect(r.officeDays).toBe(3);
  });
  it('fully remote with no premises mention is Remote Solely', () => {
    const r = deriveWorkArrangement(job({ remoteFlag: true }), 'Fully remote, work from anywhere.', false, true);
    expect(r.arrangement).toBe('Remote Solely');
    expect(r.locationType).toBe('TELECOMMUTE');
  });
  it('remote with an office mentioned is Remote OK, not Solely', () => {
    const r = deriveWorkArrangement(job({ remoteFlag: true }), 'Fully remote, with quarterly gatherings at our headquarters.', false, true);
    expect(r.arrangement).toBe('Remote OK');
  });
  it('a physical location with no other signal is On-site', () => {
    const r = deriveWorkArrangement(job({}), 'Join the Berlin team.', true, false);
    expect(r.arrangement).toBe('On-site');
  });
  it('no signal at all returns nulls', () => {
    const r = deriveWorkArrangement(job({}), 'Build things.', false, false);
    expect(r).toEqual({ arrangement: null, officeDays: null, locationType: null });
  });
});

describe('deriveExperienceLevel', () => {
  it('reads seniority from the title first', () => {
    expect(deriveExperienceLevel('Junior Designer', '')).toBe('0-2');
    expect(deriveExperienceLevel('Senior Engineer', '')).toBe('5-10');
    expect(deriveExperienceLevel('Director of Engineering', '')).toBe('10+');
  });
  it('falls back to a years-of-experience statement', () => {
    expect(deriveExperienceLevel('Engineer', 'You bring 3 years of experience in support.')).toBe('2-5');
    expect(deriveExperienceLevel('Engineer', 'Requires 12+ years experience leading teams.')).toBe('10+');
  });
  it('returns null without a signal', () => {
    expect(deriveExperienceLevel('Engineer', 'Build things with us.')).toBeNull();
  });
});

describe('detectLanguage', () => {
  it('detects English and German from stopwords', () => {
    const en = 'You will work with the team and you are responsible for our platform and the tools we use with your peers for the roadmap and you will own your work.';
    const de = 'Du arbeitest mit dem Team und wir suchen eine Person, die das Produkt mit uns und für unsere Kunden weiterentwickelt, und die sie dabei unterstützt.';
    expect(detectLanguage(en)).toBe('English');
    expect(detectLanguage(de)).toBe('German');
  });
  it('returns null for short samples', () => {
    expect(detectLanguage('the and you')).toBeNull();
  });
});

describe('deriveVisaSponsorship', () => {
  it('detects an explicit no-sponsorship statement as false', () => {
    expect(deriveVisaSponsorship('Please note: no visa sponsorship is available for this role.')).toBe(false);
  });
  it('detects an offered sponsorship as true', () => {
    expect(deriveVisaSponsorship('Visa sponsorship is available for the right candidate.')).toBe(true);
  });
  it('returns null when sponsorship is never mentioned', () => {
    expect(deriveVisaSponsorship('A great role with a small team.')).toBeNull();
  });
});

describe('deriveTaxonomies', () => {
  it('lets the title decide instead of description boilerplate', () => {
    const hits = deriveTaxonomies('Security Engineer', null, 'Our finance, sales and marketing teams are growing.');
    expect(hits).toContain('Security & Safety');
    expect(hits).not.toContain('Sales');
  });
  it('caps the weak body fallback at two categories', () => {
    const hits = deriveTaxonomies('Team Member', null, 'sales marketing finance legal operations consulting energy retail hospitality');
    expect(hits.length).toBeLessThanOrEqual(2);
  });
});

describe('deriveDomain', () => {
  it('returns the employer domain for a careers-site URL', () => {
    expect(deriveDomain('https://www.acme.com/jobs/1')).toBe('acme.com');
  });
  it('returns null for ATS-hosted URLs and invalid URLs', () => {
    expect(deriveDomain('https://boards.greenhouse.io/acme/jobs/1')).toBeNull();
    expect(deriveDomain('not a url')).toBeNull();
  });
});
