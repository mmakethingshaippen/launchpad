// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { mapRoleCard, mapRoleDetail } from './supabaseMap';
import { buildMapData } from './mapMarkers';

/* eslint-disable @typescript-eslint/no-explicit-any */

const rawRow = (title: string): any => ({
  id: 'r1',
  slug: 'acme-quant-intern',
  company_id: 'c1',
  external_job_id: 'x1',
  title,
  field: 'Technology',
  seasons: ['Summer'],
  cohort_year: 2027,
  city: 'New York',
  state: 'NY',
  country: 'USA',
  work_arrangement: 'Onsite',
  degree_levels: ['Undergraduate'],
  opportunity_type: 'Internship',
  work_schedule: 'Full-time',
  compensation_status: 'Not disclosed',
  pay_min: null,
  pay_max: null,
  pay_currency: null,
  pay_period: null,
  duration: null,
  application_deadline: null,
  apply_url: 'https://jobs.example.test/1',
  description: null,
  source: 'aggregator',
  source_url: null,
  listing_status: 'Active',
  last_verified_at: new Date().toISOString(),
  companies: { id: 'c1', slug: 'acme', name: 'Acme', logo_url: null, website_url: null, careers_url: null,
    description: null, fields: [], company_type: 'Startup', startup_stage: null, employee_count_range: null,
    founding_year: null, degree_levels: [], last_verified_at: null },
});

describe('listing titles are cleaned at the display mappers', () => {
  it('removes a trailing (N/A) on role cards', () => {
    expect(mapRoleCard(rawRow('Quantitative Research Intern (N/A)')).title).toBe('Quantitative Research Intern');
  });

  it('removes a trailing (N/A) on the role detail view', () => {
    const t = 'Architecture Research Engineer Intern - Agentic AI Workload Characterization (N/A)';
    expect(mapRoleDetail(rawRow(t)).title).toBe('Architecture Research Engineer Intern - Agentic AI Workload Characterization');
  });

  it('keeps a real season suffix', () => {
    expect(mapRoleCard(rawRow('Software Engineering Intern (Summer 2026)')).title).toBe('Software Engineering Intern (Summer 2026)');
  });

  it('cleans titles used for map markers', () => {
    const data = buildMapData([{
      hqCity: 'New York', hqState: 'NY', id: 'r1', slug: 'acme-quant-intern', title: 'Quantitative Research Intern (N/A)',
      seasons: ['Summer'], cohortYear: 2027, locationString: 'New York, NY', locationCity: 'New York', locationState: 'NY',
      workArrangement: 'Onsite', companyId: 'c1', companyName: 'Acme', companySlug: 'acme', companyWebsiteUrl: null,
      companyLogoUrl: null, latitude: 40.71, longitude: -74.0, hqLatitude: 40.71, hqLongitude: -74.0,
    } as any]);
    const titles = [...data.markers.flatMap((m) => m.roles.map((r) => r.title)), ...data.unmappedRoles.map((r) => r.title)];
    expect(titles).toContain('Quantitative Research Intern');
    expect(titles.some((t) => t.includes('(N/A)'))).toBe(false);
  });
});
