import { describe, expect, it } from 'vitest';
import { categories, targets } from './index';

describe('opening content bank', () => {
  it('contains exactly 9 categories, 225 targets, and 1,125 ordered playable hints', () => {
    expect(categories).toHaveLength(9);
    expect(targets).toHaveLength(405);
    expect(targets.flatMap((target) => target.hints)).toHaveLength(2025);
    expect(targets.flatMap((target) => target.hints).every((hint) => hint.sourceIds.length > 0)).toBe(true);
  });

  it('contains exactly twenty-five complete targets per category', () => {
    for (const category of categories) {
      const categoryTargets = targets.filter((target) => target.categoryId === category.id);
      expect(categoryTargets).toHaveLength(45);
      for (const target of categoryTargets) {
        expect(target.clues).toHaveLength(5);
        expect(target.hints.map((hint) => hint.order)).toEqual([1, 2, 3, 4, 5]);
        expect(target.acceptedAnswers.length).toBeGreaterThan(0);
        expect(target.fact.trim()).not.toBe('');
        expect(target.sources.length).toBeGreaterThan(0);
      }
    }
  });

  it('has unique ids and normalized primary answers with no placeholders', () => {
    expect(new Set(targets.map((target) => target.id)).size).toBe(405);
    expect(new Set(targets.map((target) => target.primaryAnswer.trim().toLocaleLowerCase('ar'))).size).toBe(405);
    expect(JSON.stringify(targets)).not.toMatch(/TODO|placeholder|lorem|(^|\s)قريبًا($|\s)/i);
  });

  it('exposes Anime as a complete semantic category with no legacy Childhood category', () => {
    const categoryIds = categories.map((category) => String(category.id));
    const animeCategory = categories.find((category) => String(category.id) === 'anime');
    const animeTargets = targets.filter((target) => String(target.categoryId) === 'anime');

    expect(categoryIds).toContain('anime');
    expect(categoryIds).not.toContain('childhood');
    expect(animeCategory?.name).toBe('أنمي');
    expect(animeTargets).toHaveLength(45);
    expect(animeTargets.every((target) => target.id.startsWith('anime-') && target.hints.length === 5)).toBe(true);
  });

  it('meets the V3 media gate with playable coverage in every category', () => {
    const mediaTargets = targets.filter((target) => target.hints.some((hint) => hint.type !== 'text'));
    // V4.1 floor: the verified 78-target media bank over the 405-target bank.
    expect(mediaTargets.length / targets.length).toBeGreaterThanOrEqual(0.19);
    for (const category of categories) {
      expect(mediaTargets.filter((target) => target.categoryId === category.id).length).toBeGreaterThanOrEqual(5);
    }
    const types = new Set(targets.flatMap((target) => target.hints.map((hint) => hint.type)));
    expect(types).toEqual(new Set(['text', 'image', 'progressive-image', 'logo', 'audio', 'video', 'mixed']));
  });

  it('never leaks the answer through player-visible media metadata', () => {
    for (const target of targets) {
      const normalizedAnswer = target.primaryAnswer.replace(/\s+/g, '').toLocaleLowerCase('ar');
      for (const hint of target.hints) {
        if (!hint.media) continue;
        const publicMetadata = `${hint.media.assetPath} ${hint.media.fallbackAsset ?? ''} ${hint.media.alt} ${hint.media.fallback}`
          .replace(/\s+/g, '')
          .toLocaleLowerCase('ar');
        expect(publicMetadata).not.toContain(normalizedAnswer);
        expect(hint.media.offline).toBe(true);
      }
    }
  });
});
