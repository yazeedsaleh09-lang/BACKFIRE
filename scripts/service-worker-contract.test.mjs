import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { URL } from 'node:url';

const source = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');

test('service worker defers activation and scopes question media to the match cache', () => {
  const installHandler = source.match(/addEventListener\('install',[\s\S]*?\n}\);/)?.[0] ?? '';
  assert.doesNotMatch(installHandler, /skipWaiting/);
  assert.match(source, /MATCH_CACHE = 'ajeebha-match-v4'/);
  assert.match(source, /SET_MATCH_ASSETS/);
  assert.match(source, /MATCH_ENDED/);
  assert.match(source, /ACTIVATE_UPDATE/);
  assert.match(source, /Promise\.allSettled/);
});

test('obsolete caches are cleaned only at the explicit safe match boundary', () => {
  const activateHandler = source.match(/addEventListener\('activate',[\s\S]*?\n}\);/)?.[0] ?? '';
  assert.doesNotMatch(activateHandler, /caches\.delete/);
  assert.match(source, /async function clearMatchCaches\(\)/);
});
