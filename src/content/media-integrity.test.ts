import { closeSync, existsSync, openSync, readFileSync, readSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { targets } from './index';

interface ManifestAsset {
  readonly id: string;
  readonly origin: string;
  readonly processedMaster: string;
  readonly progressiveStages?: readonly string[];
  readonly targetUsage: readonly string[];
  readonly sourceUrl?: string | null;
  readonly verificationStatus: string;
  readonly durationMs?: number;
  readonly hintType?: 'audio' | 'video';
  readonly fallbackAsset?: string | null;
}

interface AssetManifest {
  readonly version: number;
  readonly assets: readonly ManifestAsset[];
}

function publicFile(publicPath: string): string {
  return resolve('public', publicPath.replace(/^\//, ''));
}

function signature(path: string): string {
  const file = openSync(path, 'r');
  try {
    const bytes = Buffer.alloc(12);
    readSync(file, bytes, 0, bytes.length, 0);
    return bytes.toString('hex');
  } finally {
    closeSync(file);
  }
}

const manifest = JSON.parse(readFileSync(resolve('ASSET_MANIFEST.json'), 'utf8')) as AssetManifest;

describe('V3 local media integrity', () => {
  it('records every user, Commons image/logo, audio, and video asset with provenance', () => {
    expect(manifest.version).toBe(3);
    expect(manifest.assets.filter((asset) => asset.origin === 'user-supplied')).toHaveLength(9);
    expect(manifest.assets.filter((asset) => asset.origin === 'wikimedia-commons')).toHaveLength(66);
    expect(manifest.assets.filter((asset) => asset.origin === 'wikimedia-commons-av')).toHaveLength(4);
    expect(manifest.assets.every((asset) => asset.targetUsage.length > 0 && asset.verificationStatus.length > 0)).toBe(true);
    expect(manifest.assets.filter((asset) => asset.origin.startsWith('wikimedia')).every((asset) => asset.sourceUrl?.startsWith('https://commons.wikimedia.org/'))).toBe(true);
  });

  it('keeps every manifest file local, non-empty, and format-valid', () => {
    const paths = manifest.assets.flatMap((asset) => [asset.processedMaster, ...(asset.progressiveStages ?? [])]);
    expect(paths.length).toBeGreaterThan(350);
    for (const publicPath of paths) {
      const path = publicFile(publicPath);
      expect(existsSync(path), publicPath).toBe(true);
      expect(statSync(path).size, publicPath).toBeGreaterThan(1024);
      const magic = signature(path);
      if (publicPath.endsWith('.webp')) expect(magic).toMatch(/^52494646.{8}57454250/);
      if (publicPath.endsWith('.ogg') || publicPath.endsWith('.ogv')) expect(magic).toMatch(/^4f676753/);
      if (publicPath.endsWith('.webm')) expect(magic).toMatch(/^1a45dfa3/);
      if (publicPath.endsWith('.wav')) expect(magic).toMatch(/^52494646.{8}57415645/);
      if (publicPath.endsWith('.mp4')) expect(magic).toMatch(/^.{8}66747970/);
    }
    for (const fallback of manifest.assets.flatMap((asset) => asset.fallbackAsset ? [asset.fallbackAsset] : [])) {
      expect(fallback).toMatch(/^\/v3-media\//);
      expect(existsSync(publicFile(fallback)), fallback).toBe(true);
      expect(statSync(publicFile(fallback)).size, fallback).toBeGreaterThan(1024);
    }
  }, 20_000);

  it('uses only answer-safe public filenames and strips answer-bearing AV tags', () => {
    const safePath = /^\/v3-media\/(user|web|av)\/[uwav]\d{3}(?:-s\d|-\d+|-runtime)?\.(?:webp|ogg|ogv|webm|wav|mp4)$/;
    for (const asset of manifest.assets) {
      expect(asset.processedMaster).toMatch(safePath);
      for (const stage of asset.progressiveStages ?? []) expect(stage).toMatch(safePath);
    }
    const avAnswers = new Map([
      ['a001', 'lion'],
      ['a002', 'honeybee'],
      ['v001', 'coffee'],
      ['v002', 'pizza'],
    ]);
    for (const asset of manifest.assets.filter((entry) => entry.origin === 'wikimedia-commons-av')) {
      const bytes = readFileSync(publicFile(asset.processedMaster)).toString('latin1').toLocaleLowerCase('en');
      expect(bytes).not.toContain(avAnswers.get(asset.id));
    }
  });

  it('keeps every playable audio/video hint within a short party-game pacing bound', () => {
    const av = manifest.assets.filter((asset) => asset.origin === 'wikimedia-commons-av');
    expect(av).toHaveLength(4);
    for (const asset of av) {
      expect(asset.durationMs, asset.id).toBeGreaterThanOrEqual(2000);
      expect(asset.durationMs, asset.id).toBeLessThanOrEqual(10_000);
    }
  });

  it('keeps every runtime audio/video derivative within the V4 transfer budget', () => {
    for (const asset of manifest.assets.filter((entry) => entry.origin === 'wikimedia-commons-av')) {
      const bytes = statSync(publicFile(asset.processedMaster)).size;
      expect(bytes, asset.id).toBeLessThanOrEqual(asset.hintType === 'video' ? 2_000_000 : 500_000);
    }
  });

  it('connects every manifest target to one real playable target', () => {
    const targetIds = new Set(targets.map((target) => target.id));
    expect(manifest.assets.every((asset) => asset.targetUsage.every((targetId) => targetIds.has(targetId)))).toBe(true);
  });
});
