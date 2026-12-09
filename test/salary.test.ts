import { describe, it, expect } from 'vitest';
import { parseMoney, extractSalary } from '../src/normalize/salary.js';

describe('parseMoney: formats seen in real job ads', () => {
  it('parses plain and comma-grouped amounts', () => {
    expect(parseMoney('150000')).toBe(150000);
    expect(parseMoney('150,000')).toBe(150000);
  });
  it('parses K and M suffixes', () => {
    expect(parseMoney('211.4K')).toBe(211400);
    expect(parseMoney('1.2M')).toBe(1200000);
  });
  it('treats a dot plus exactly three digits as a European thousands separator', () => {
    expect(parseMoney('60.000')).toBe(60000);
    expect(parseMoney('80.000')).toBe(80000);
  });
  it('keeps cents on hourly rates instead of rounding them away', () => {
    expect(parseMoney('24.50')).toBe(24.5);
    expect(parseMoney('0.05')).toBe(0.05);
  });
  it('handles mixed separators by taking the last one as the decimal point', () => {
    expect(parseMoney('150.000,50')).toBe(150000.5);
    expect(parseMoney('150,000.50')).toBe(150000.5);
  });
  it('returns null for empty, non-numeric and non-positive input', () => {
    expect(parseMoney('')).toBeNull();
    expect(parseMoney('abc')).toBeNull();
    expect(parseMoney('0')).toBeNull();
  });
});

describe('extractSalary: prose ranges', () => {
  it('reads a USD K-range as yearly', () => {
    const hit = extractSalary(null, 'Salary: $211.4K – $290.6K per year');
    expect(hit).toMatchObject({ currency: 'USD', min: 211400, max: 290600, unitText: 'YEAR' });
  });
  it('reads a European-format EUR range', () => {
    const hit = extractSalary(null, 'Gehalt: €60.000 - €80.000');
    expect(hit).toMatchObject({ currency: 'EUR', min: 60000, max: 80000 });
  });
  it('reads a small hourly range as HOUR', () => {
    const hit = extractSalary(null, 'Pay: $24.50 – $26.00 / hour');
    expect(hit).toMatchObject({ currency: 'USD', min: 24.5, max: 26, unitText: 'HOUR' });
  });
  it('returns the empty result when nothing salary-shaped exists', () => {
    expect(extractSalary(null, 'We offer a great culture and free snacks.'))
      .toEqual({ currency: null, min: null, max: null, unitText: null });
    expect(extractSalary(null)).toEqual({ currency: null, min: null, max: null, unitText: null });
  });
});

describe('extractSalary: structured payloads', () => {
  it('reads min/max/currency/interval from a structured object', () => {
    const hit = extractSalary({
      compensation: { minValue: 90000, maxValue: 120000, currencyCode: 'EUR', interval: 'yearly' },
    });
    expect(hit).toMatchObject({ currency: 'EUR', min: 90000, max: 120000, unitText: 'YEAR' });
  });
  it('parses string amounts in structured data', () => {
    const hit = extractSalary({ salaryMin: '50K', salaryMax: '70K', currency: 'GBP' });
    expect(hit).toMatchObject({ currency: 'GBP', min: 50000, max: 70000 });
  });
  it('skips non-salary compensation components like equity', () => {
    const hit = extractSalary({
      components: [
        { compensationType: 'equity', minValue: 1000, maxValue: 2000 },
        { compensationType: 'salary', minValue: 80000, maxValue: 90000, currencyCode: 'USD' },
      ],
    });
    expect(hit).toMatchObject({ currency: 'USD', min: 80000, max: 90000 });
  });
  it('prefers structured data over prose in the description', () => {
    const hit = extractSalary(
      { minValue: 100000, maxValue: 110000, currencyCode: 'USD' },
      'Some ads mention $50.00 – $60.00 / hour for a different role.',
    );
    expect(hit).toMatchObject({ min: 100000, max: 110000, unitText: 'YEAR' });
  });
});
