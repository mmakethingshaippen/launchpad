import { describe, it, expect } from 'vitest';
import { cleanTitle } from './titleFormat';

describe('cleanTitle', () => {
  it('drops a trailing (N/A) placeholder and surrounding space', () => {
    expect(cleanTitle('Quantitative Research Intern (N/A)')).toBe('Quantitative Research Intern');
    expect(cleanTitle('Architecture Research Engineer Intern - Agentic AI Workload Characterization (N/A)'))
      .toBe('Architecture Research Engineer Intern - Agentic AI Workload Characterization');
  });

  it('drops other placeholder terms, case-insensitively', () => {
    expect(cleanTitle('Data Intern (Unknown)')).toBe('Data Intern');
    expect(cleanTitle('Data Intern (unknown)')).toBe('Data Intern');
    expect(cleanTitle('Data Intern (null)')).toBe('Data Intern');
    expect(cleanTitle('Data Intern (undefined)')).toBe('Data Intern');
    expect(cleanTitle('Data Intern (none)')).toBe('Data Intern');
    expect(cleanTitle('Data Intern (TBD)')).toBe('Data Intern');
    expect(cleanTitle('Data Intern ( )')).toBe('Data Intern');
    expect(cleanTitle('Data Intern ()')).toBe('Data Intern');
  });

  it('strips combined/placeholder-only groups and repeats for stacked groups', () => {
    expect(cleanTitle('Intern (N/A, Unknown)')).toBe('Intern');
    expect(cleanTitle('Intern (N/A) (Unknown)')).toBe('Intern');
  });

  it('keeps real season/term/year parentheticals', () => {
    expect(cleanTitle('Software Engineering Intern (Summer 2026)')).toBe('Software Engineering Intern (Summer 2026)');
    expect(cleanTitle('Data Co-op (Fall 2027)')).toBe('Data Co-op (Fall 2027)');
    expect(cleanTitle('Research Intern (Remote)')).toBe('Research Intern (Remote)');
  });

  it('does not strip parentheticals from the middle of a title', () => {
    expect(cleanTitle('Intern (AI) Program')).toBe('Intern (AI) Program');
    expect(cleanTitle('Intern (N/A) Program')).toBe('Intern (N/A) Program');
  });

  it('collapses extra whitespace and trims', () => {
    expect(cleanTitle('  Data   Intern   (N/A)  ')).toBe('Data Intern');
    expect(cleanTitle('Data Intern   ')).toBe('Data Intern');
  });

  it('handles null, undefined, and empty input', () => {
    expect(cleanTitle(null)).toBe('');
    expect(cleanTitle(undefined)).toBe('');
    expect(cleanTitle('')).toBe('');
    expect(cleanTitle('(N/A)')).toBe('');
  });
});
