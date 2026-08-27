import { describe, expect, it } from 'vitest';
import { classifyAnswer, isAcceptedAnswer, normalizeAnswer } from './answer';

describe('answer normalization', () => {
  it('normalizes Arabic diacritics, alef forms, ya, punctuation, spaces, and digits', () => {
    expect(normalizeAnswer('  إِلَى، ٢٠٣٠! ')).toBe(normalizeAnswer('الى 2030'));
  });

  it('matches Latin without case sensitivity', () => {
    expect(normalizeAnswer(' FIFA World CUP ')).toBe('fifa world cup');
  });

  it('accepts only the canonical answer and explicit aliases automatically', () => {
    expect(isAcceptedAnswer('المندي', { primaryAnswer: 'مندي', acceptedAnswers: ['المندي', 'مندي'] })).toBe(true);
    expect(classifyAnswer('الهلال', { primaryAnswer: 'الهلال', acceptedAnswers: ['نادي الهلال'] })).toBe('accepted');
  });

  it('rejects explicitly rejected and genuinely different answers', () => {
    expect(classifyAnswer('النصر', { primaryAnswer: 'الهلال', acceptedAnswers: ['الهلال'], rejectedCommonAnswers: ['النصر'] })).toBe('rejected');
    expect(classifyAnswer('الاتحاد', { primaryAnswer: 'الهلال', acceptedAnswers: ['الهلال'] })).toBe('review');
  });

  it('routes near matches to host review instead of unsafe fuzzy acceptance', () => {
    expect(isAcceptedAnswer('   ', { primaryAnswer: 'الهلال', acceptedAnswers: [] })).toBe(false);
    expect(classifyAnswer('الهلالل', { primaryAnswer: 'الهلال', acceptedAnswers: ['نادي الهلال'] })).toBe('review');
    expect(classifyAnswer('الهلالية', { primaryAnswer: 'الهلال', acceptedAnswers: [] })).toBe('review');
  });

  it('lets an explicit rejection override a matching alias', () => {
    const set = { primaryAnswer: 'مكة', acceptedAnswers: ['مكة المكرمة'], rejectedCommonAnswers: ['مكة المكرمة'] };
    expect(classifyAnswer('مكة المكرمة', set)).toBe('rejected');
  });
});
