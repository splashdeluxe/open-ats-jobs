import { describe, it, expect } from 'vitest';
import { makeFilter, timeRangeToDate } from '../src/filters.js';
import type { NormalizedJob } from '../src/normalize/schema.js';

const job = (over: Partial<NormalizedJob> = {}): NormalizedJob => ({
  id: '1',
  title: 'Senior Product Manager',
  organization: 'Acme',
  url: 'https://example.com/jobs/1',
  apply_url: null,
  date_posted: '2026-08-10T00:00:00.000Z',
  date_created: null,
  date_first_seen: '2026-08-18T00:00:00.000Z',
  locations_raw: ['Berlin, Germany'],
  locations_derived: [{ city: 'Berlin', admin: null, country: 'Germany' }],
  cities_derived: ['Berlin'],
  regions_derived: [],
  countries_derived: ['Germany'],
  lats_derived: [],
  lngs_derived: [],
  location_type: null,
  description_text: 'We are hiring a product manager with B2B SaaS experience.',
  description_html: null,
  salary_raw: null,
  employment_type: null,
  department: null,
  source: 'greenhouse',
  source_domain: 'example.com',
  domain_derived: null,
  ai_salary_currency: null,
  ai_salary_min_value: null,
  ai_salary_max_value: null,
  ai_salary_unit_text: null,
  ai_employment_type: 'FULL_TIME',
  ai_work_arrangement: 'Remote OK',
  ai_work_arrangement_office_days: null,
  ai_experience_level: '5-10',
  ai_visa_sponsorship: null,
  ai_job_language: 'en',
  ai_taxonomies_a: [],
  ai_key_skills: null,
  ai_core_responsibilities: null,
  ai_requirements_summary: null,
  ...over,
});

describe('makeFilter: term matching', () => {
  it('matches whole words in the title, case-insensitively', () => {
    expect(makeFilter({ titleSearch: ['product'] })(job())).toBe(true);
    expect(makeFilter({ titleSearch: ['PRODUCT MANAGER'] })(job())).toBe(true);
    expect(makeFilter({ titleSearch: ['engineer'] })(job())).toBe(false);
  });
  it('does not match a term inside a longer word', () => {
    expect(makeFilter({ titleSearch: ['manage'] })(job())).toBe(false);
  });
  it('treats a trailing :* as a prefix match', () => {
    expect(makeFilter({ titleSearch: ['manage:*'] })(job())).toBe(true);
  });
  it('applies exclusions to title, location and organization', () => {
    expect(makeFilter({ titleExclusionSearch: ['senior'] })(job())).toBe(false);
    expect(makeFilter({ locationExclusionSearch: ['berlin'] })(job())).toBe(false);
    expect(makeFilter({ organizationSearch: ['acme'] })(job())).toBe(true);
    expect(makeFilter({ organizationSearch: ['other'] })(job())).toBe(false);
  });
  it('searches the description together with the title', () => {
    expect(makeFilter({ descriptionSearch: ['saas'] })(job())).toBe(true);
    expect(makeFilter({ descriptionSearch: ['senior'] })(job())).toBe(true);
    expect(makeFilter({ descriptionExclusionSearch: ['saas'] })(job())).toBe(false);
  });
});

describe('makeFilter: structured criteria', () => {
  it('filters on derived countries, case-insensitively', () => {
    expect(makeFilter({ countries: ['germany'] })(job())).toBe(true);
    expect(makeFilter({ countries: ['France'] })(job())).toBe(false);
  });
  it('filters on employment type, arrangement, level and language', () => {
    expect(makeFilter({ employmentTypes: ['FULL_TIME'] })(job())).toBe(true);
    expect(makeFilter({ employmentTypes: ['PART_TIME'] })(job())).toBe(false);
    expect(makeFilter({ workArrangements: ['Remote OK'] })(job())).toBe(true);
    expect(makeFilter({ experienceLevels: ['0-2'] })(job())).toBe(false);
    expect(makeFilter({ languages: ['en'] })(job())).toBe(true);
    expect(makeFilter({ languages: ['de'] })(job())).toBe(false);
  });
  it('hasSalary requires a derived salary value', () => {
    expect(makeFilter({ hasSalary: true })(job())).toBe(false);
    expect(makeFilter({ hasSalary: true })(job({ ai_salary_min_value: 80000 }))).toBe(true);
  });
  it('visaSponsorship requires an explicit true', () => {
    expect(makeFilter({ visaSponsorship: true })(job())).toBe(false);
    expect(makeFilter({ visaSponsorship: true })(job({ ai_visa_sponsorship: true }))).toBe(true);
  });
});

describe('makeFilter: listingOnly and dates', () => {
  it('listingOnly skips every description-based criterion', () => {
    const cfg = { descriptionSearch: ['nonexistent'], employmentTypes: ['PART_TIME'] };
    expect(makeFilter(cfg)(job())).toBe(false);
    expect(makeFilter(cfg, { listingOnly: true })(job())).toBe(true);
  });
  it('datePostedAfter drops older jobs but keeps undated ones', () => {
    const f = makeFilter({ datePostedAfter: '2026-08-15' });
    expect(f(job())).toBe(false);
    expect(f(job({ date_posted: '2026-08-17T00:00:00.000Z' }))).toBe(true);
    expect(f(job({ date_posted: null }))).toBe(true);
  });
  it('an empty config keeps everything', () => {
    expect(makeFilter({})(job())).toBe(true);
  });
});

describe('timeRangeToDate', () => {
  const NOW = new Date('2026-08-18T12:00:00.000Z');
  it('maps the known ranges', () => {
    expect(timeRangeToDate('24h', NOW)).toBe('2026-08-17T12:00:00.000Z');
    expect(timeRangeToDate('7d', NOW)).toBe('2026-08-11T12:00:00.000Z');
    expect(timeRangeToDate('30d', NOW)).toBe('2026-07-19T12:00:00.000Z');
  });
  it('returns null for unknown ranges', () => {
    expect(timeRangeToDate('90d', NOW)).toBeNull();
  });
});
