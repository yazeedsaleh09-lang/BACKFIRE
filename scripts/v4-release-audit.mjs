import { access, readFile, readdir } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';

const root = process.cwd();
const failures = [];
const requiredDocs = [
  'PRODUCT.md', 'DESIGN.md', 'GAME_RULES.md', 'V4_GAMEPLAY_SPEC.md', 'ABILITY_TIMING_MATRIX.md',
  'CONTENT_SCHEMA.md', 'CONTENT_REVIEW.md', 'MEDIA_HINTS.md', 'ASSET_SOURCES.md', 'FONT_AUDIT.md',
  'V4_CHANGELOG.md', 'RELEASE_CHECKLIST.md', 'RENDER_DEPLOYMENT.md', 'V4_PLAYTEST_PROTOCOL.md',
  'V4_CONTENT_REPORT.json', 'V4_BACKLOG.md',
];
const playerRoots = ['src/ui', 'src/App.tsx', 'src/copy.ts', 'src/audio.ts', 'src/terminology.ts'];
const forbiddenPlayerTerms = ['راجع جوابك', 'اقطع', 'الخطف', 'فرصة ثانية', 'الإجابة المكتوبة'];

async function exists(path) {
  try { await access(join(root, path)); return true; } catch { return false; }
}

async function walk(path) {
  const absolute = join(root, path);
  const entries = await readdir(absolute, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const child = join(path, entry.name);
    if (entry.isDirectory()) files.push(...await walk(child));
    else files.push(child);
  }
  return files;
}

for (const doc of requiredDocs) if (!(await exists(doc))) failures.push(`missing required document: ${doc}`);

const playerFiles = [];
for (const path of playerRoots) {
  if (!(await exists(path))) continue;
  if (extname(path)) playerFiles.push(path);
  else playerFiles.push(...await walk(path));
}
for (const file of playerFiles.filter((path) => ['.ts', '.tsx'].includes(extname(path)))) {
  const content = await readFile(join(root, file), 'utf8');
  for (const term of forbiddenPlayerTerms) {
    if (content.includes(term)) failures.push(`obsolete player-facing term "${term}" in ${relative(root, join(root, file))}`);
  }
}

try {
  const metrics = JSON.parse(await readFile(join(root, 'CONTENT_METRICS.json'), 'utf8'));
  const report = JSON.parse(await readFile(join(root, 'V4_CONTENT_REPORT.json'), 'utf8'));
  if (metrics.totals?.targets !== 405 || metrics.totals?.hints !== 2025) failures.push('content count gate failed');
  if (Object.values(metrics.byCategory ?? {}).some((category) => category.targets < 45)) failures.push('category target floor failed');
  if (metrics.integrity?.allReferencedFilesExist !== true || metrics.integrity?.brokenMediaReferences !== 0) failures.push('media integrity gate failed');
  if (report.scope?.hints !== 2025) failures.push('V4.1 hint-level report is stale');
  if (!report.qualityGate?.withinRecommendedGlobalDistribution && report.qualityGate?.reviewedException !== 'V4_MEDIA_DISTRIBUTION_EXCEPTION') failures.push('out-of-range media mix lacks reviewed exception');
} catch (error) {
  failures.push(`content report gate failed: ${error instanceof Error ? error.message : String(error)}`);
}

try {
  const manifest = JSON.parse(await readFile(join(root, 'ASSET_MANIFEST.json'), 'utf8'));
  if (!Array.isArray(manifest.assets) || manifest.assets.length < 79) failures.push('asset manifest is incomplete');
  for (const asset of manifest.assets ?? []) {
    if (!asset.id || !asset.transform || !(asset.licenseStatus || asset.license)) failures.push(`asset provenance record incomplete: ${asset.id ?? 'unknown'}`);
    if (!asset.sourceUrl && asset.origin !== 'user-supplied') failures.push(`asset source URL missing: ${asset.id}`);
  }
} catch (error) {
  failures.push(`asset manifest gate failed: ${error instanceof Error ? error.message : String(error)}`);
}

const packageJson = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
if (packageJson.version !== '4.0.0') failures.push(`package version is ${packageJson.version}, expected 4.0.0`);

if (failures.length) {
  process.stderr.write(`V4 release audit failed with ${failures.length} issue(s):\n${failures.map((item) => `- ${item}`).join('\n')}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write('V4 release audit passed: documents, terminology, content exception, and provenance records are consistent.\n');
}
