import { describe, expect, it } from 'vitest';
import { isAcceptedAnswer, normalizeAnswer } from './answer';

describe('answer normalization', () => {
  it('normalizes Arabic diacritics, alef forms, ya, punctuation, spaces, and digits', () => {
    expect(normalizeAnswer('  إِلَى، ٢٠٣٠! ')).toBe(normalizeAnswer('الى 2030'));
  });

  it('matches Latin without case sensitivity', () => {
    expect(normalizeAnswer(' FIFA World CUP ')).toBe('fifa world cup');
  });

  it('accepts explicit aliases and conservative one-character typos', () => {
    expect(isAcceptedAnswer('المندي', { primaryAnswer: 'مندي', acceptedAnswers: ['المندي', 'مندي'] })).toBe(true);
    expect(isAcceptedAnswer('الهلالل', { primaryAnswer: 'الهلال', acceptedAnswers: ['الهلال'] })).toBe(true);
  });

  it('rejects explicitly rejected and genuinely different answers', () => {
    expect(isAcceptedAnswer('النصر', { primaryAnswer: 'الهلال', acceptedAnswers: ['الهلال'], rejectedCommonAnswers: ['النصر'] })).toBe(false);
    expect(isAcceptedAnswer('الاتحاد', { primaryAnswer: 'الهلال', acceptedAnswers: ['الهلال'] })).toBe(false);
  });

  it('rejects empty, short typo, and answers more than one edit away', () => {
    expect(isAcceptedAnswer('   ', { primaryAnswer: 'الهلال', acceptedAnswers: [] })).toBe(false);
    expect(isAcceptedAnswer('فوز', { primaryAnswer: 'فور', acceptedAnswers: [] })).toBe(false);
    expect(isAcceptedAnswer('الهلالية', { primaryAnswer: 'الهلال', acceptedAnswers: [] })).toBe(false);
  });
});
