import { describe, it, expect } from 'vitest';
import { assembleJob, descriptionForEnrichment } from '../src/normalize/index.js';
import type { RawJob } from '../src/normalize/schema.js';

const raw = (patch: Partial<RawJob> = {}): RawJob => ({
  sourceId: '42', title: 'Senior Engineer', organization: 'Acme',
  url: 'https://acme.com/jobs/42', applyUrl: 'https://acme.com/apply/42',
  locationsRaw: ['Berlin, Germany'], descriptionText: 'Build things. Contact jobs@acme.com or +49 30 12345678.',
  descriptionHtml: '<p>Build things.</p>', employmentTypeRaw: 'full_time',
  source: 'greenhouse', sourceDomain: 'acme.com', companySlug: 'acme', ...patch,
});
const opts = { descriptionType: 'text' as const, includeContactInfo: false, firstSeen: '2026-12-10T00:00:00Z' };

describe('assembleJob', () => {
  it('builds the composite id and carries the raw fields through', () => {
    const job = assembleJob(raw(), null, opts);
    expect(job.id).toBe('greenhouse:acme:42');
    expect(job.title).toBe('Senior Engineer');
    expect(job.date_first_seen).toBe('2026-12-10T00:00:00Z');
    expect(job.ai_employment_type).toBe('FULL_TIME');
  });
  it('derives the Berlin location with coordinates', () => {
    const job = assembleJob(raw(), null, opts);
    expect(job.cities_derived).toEqual(['Berlin']);
    expect(job.countries_derived).toEqual(['Germany']);
    expect(job.lats_derived).toHaveLength(1);
  });
  it('redacts recruiter contact details by default', () => {
    const job = assembleJob(raw(), null, opts);
    expect(job.description_text).not.toContain('jobs@acme.com');
    expect(job.description_text).toContain('[redacted]');
  });
  it('keeps contact details only when explicitly asked', () => {
    const job = assembleJob(raw(), null, { ...opts, includeContactInfo: true });
    expect(job.description_text).toContain('jobs@acme.com');
  });
  it('honours descriptionType: html emits no text, both emits both', () => {
    expect(assembleJob(raw(), null, { ...opts, descriptionType: 'html' }).description_text).toBeNull();
    const both = assembleJob(raw(), null, { ...opts, descriptionType: 'both' });
    expect(both.description_text).not.toBeNull();
    expect(both.description_html).not.toBeNull();
  });
  it('passes enrichment through and defaults it to nulls', () => {
    const plain = assembleJob(raw(), null, opts);
    expect(plain.ai_key_skills).toBeNull();
    const enriched = assembleJob(raw(), { ai_key_skills: ['TypeScript'], ai_core_responsibilities: 'Build.', ai_requirements_summary: 'Know TS.' }, opts);
    expect(enriched.ai_key_skills).toEqual(['TypeScript']);
  });
});

describe('descriptionForEnrichment', () => {
  it('prefers supplied text and falls back to stripped HTML', () => {
    expect(descriptionForEnrichment(raw())).toContain('Build things.');
    expect(descriptionForEnrichment(raw({ descriptionText: '  ', descriptionHtml: '<p>From HTML</p>' }))).toBe('From HTML');
  });
});
