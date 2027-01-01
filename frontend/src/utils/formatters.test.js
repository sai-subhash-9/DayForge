import { describe, it, expect } from 'vitest';
import { addDaysKey, formatMinutes, getPasswordStrength } from './formatters';

describe('DAYFORGE Frontend Utilities', () => {
  it('formats minutes cleanly into hours and minutes', () => {
    expect(formatMinutes(45)).toBe('45m');
    expect(formatMinutes(60)).toBe('1h');
    expect(formatMinutes(95)).toBe('1h 35m');
  });

  it('adds days across year boundaries accurately', () => {
    expect(addDaysKey('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('evaluates password strength levels', () => {
    expect(getPasswordStrength('abc').score).toBeLessThan(3);
    expect(getPasswordStrength('StrongPass123!').score).toBe(5);
  });
});
