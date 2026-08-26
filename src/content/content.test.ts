import { describe, expect, it } from 'vitest';
import { categories, targets } from './index';

describe('opening content bank', () => {
  it('contains exactly 9 categories, 45 targets, and 225 clues', () => {
    expect(categories).toHaveLength(9);
    expect(targets).toHaveLength(45);
    expect(targets.flatMap((target) => target.clues)).toHaveLength(225);
  });

  it('contains exactly five complete targets per category', () => {
    for (const category of categories) {
      const categoryTargets = targets.filter((target) => target.categoryId === category.id);
      expect(categoryTargets).toHaveLength(5);
      for (const target of categoryTargets) {
        expect(target.clues).toHaveLength(5);
        expect(target.acceptedAnswers.length).toBeGreaterThan(0);
        expect(target.fact.trim()).not.toBe('');
        expect(target.sources.length).toBeGreaterThan(0);
      }
    }
  });

  it('has unique ids and normalized primary answers with no placeholders', () => {
    expect(new Set(targets.map((target) => target.id)).size).toBe(45);
    expect(new Set(targets.map((target) => target.primaryAnswer.trim().toLocaleLowerCase('ar'))).size).toBe(45);
    expect(JSON.stringify(targets)).not.toMatch(/TODO|placeholder|lorem|(^|\s)قريبًا($|\s)/i);
  });
});
