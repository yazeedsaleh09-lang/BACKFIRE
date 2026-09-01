import { access, readdir, readFile, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { extname, join, relative } from 'node:path';

const root = process.cwd();
const skippedDirectories = new Set(['.git', 'node_modules', 'dist', 'coverage', 'rollback', 'test-results', 'playwright-report', 'artifacts']);
const textExtensions = new Set(['.css', '.html', '.js', '.json', '.md', '.mjs', '.ts', '.tsx', '.webmanifest', '.yml', '.yaml']);
const requiredDocs = [
  'PRODUCT.md',
  'DESIGN.md',
  'GAME_RULES.md',
  'V3_GAMEPLAY_SPEC.md',
  'ABILITY_TIMING_MATRIX.md',
  'CONTENT_SCHEMA.md',
  'CONTENT_REVIEW.md',
  'MEDIA_HINTS.md',
  'ASSET_SOURCES.md',
  'FONT_AUDIT.md',
  'V3_CHANGELOG.md',
  'RELEASE_CHECKLIST.md',
  'RENDER_DEPLOYMENT.md',
];
const requiredMediaTypes = ['image', 'progressive-image', 'logo', 'audio', 'video', 'mixed'];
const requiredCategoryIds = ['football', 'saudi', 'screen', 'games', 'anime', 'brands', 'food', 'general', 'islamic'];

function word(...codePoints) {
  return String.fromCodePoint(...codePoints);
}

const legacyTerms = [
  word(0x062f, 0x0644, 0x064a, 0x0644),
  word(0x0627, 0x0644, 0x0623, 0x062f, 0x0644, 0x0629),
  word(0x0627, 0x0642, 0x0637, 0x0639),
  word(0x0627, 0x0644, 0x062e, 0x0637, 0x0641),
  word(0x0642, 0x0641, 0x0644, 0x0020, 0x0627, 0x0644, 0x0642, 0x0637, 0x0639),
  word(0x0627, 0x0643, 0x0634, 0x0641, 0x0020, 0x0627, 0x0644, 0x062f, 0x0644, 0x064a, 0x0644),
  word(0x0641, 0x0631, 0x0635, 0x0629, 0x0020, 0x062b, 0x0627, 0x0646, 0x064a, 0x0629),
  word(0x0628, 0x062f, 0x0651, 0x0644, 0x0020, 0x0627, 0x0644, 0x0628, 0x0637, 0x0627, 0x0642, 0x0629),
  word(0x0631, 0x0647, 0x0627, 0x0646, 0x0020, 0x0645, 0x0636, 0x0627, 0x0639, 0x0641),
];

const failures = [];
const warnings = [];

async function walk(directory, found = []) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory() && skippedDirectories.has(entry.name)) continue;
    const absolute = join(directory, entry.name);
    if (entry.isDirectory()) await walk(absolute, found);
    else found.push(absolute);
  }
  return found;
}

function isTextFile(file) {
  if (file.endsWith('package-lock.json')) return false;
  return textExtensions.has(extname(file));
}

function shouldScanLegacyTerms(file) {
  const relativePath = relative(root, file).replaceAll('\\', '/');
  return isTextFile(file) && !relativePath.startsWith('scripts/') && !relativePath.endsWith('-release-audit.mjs');
}

async function exists(path) {
  try {
    await access(join(root, path));
    return true;
  } catch {
    return false;
  }
}

function pushFailure(message) {
  failures.push(message);
}

function pushWarning(message) {
  warnings.push(message);
}

async function checkDocs() {
  for (const doc of requiredDocs) {
    if (!(await exists(doc))) pushFailure(`missing required release document: ${doc}`);
  }
}

async function checkLegacyTerms(files) {
  for (const file of files.filter(shouldScanLegacyTerms)) {
    const text = await readFile(file, 'utf8');
    for (const term of legacyTerms) {
      const index = text.indexOf(term);
      if (index < 0) continue;
      const before = text.slice(0, index);
      const line = before.split(/\r?\n/u).length;
      pushFailure(`legacy player-facing term remains in ${relative(root, file)}:${line}`);
    }
  }
}

async function checkContent() {
  let metrics;
  try {
    metrics = JSON.parse(await readFile(join(root, 'CONTENT_METRICS.json'), 'utf8'));
  } catch (error) {
    pushFailure(`missing or invalid CONTENT_METRICS.json: ${error instanceof Error ? error.message : String(error)}`);
    return;
  }

  const totals = metrics.totals ?? {};
  const byCategory = metrics.byCategory ?? {};
  const mediaByType = metrics.playableHintsByType ?? {};
  const validation = metrics.validation ?? {};
  const integrity = metrics.integrity ?? {};

  if (totals.categories !== 9) pushFailure(`content category gate: expected 9 categories, found ${String(totals.categories)}`);
  if (totals.targets !== 225) pushFailure(`content target gate: expected exactly 225 targets, found ${String(totals.targets)}`);
  if (totals.hints !== 1125) pushFailure(`content hint gate: expected exactly 1125 hints, found ${String(totals.hints)}`);
  if (totals.perHintVerificationRecords !== 1125) pushFailure(`per-hint provenance gate: expected 1125 records, found ${String(totals.perHintVerificationRecords)}`);
  if ((totals.mediaCoveragePercent ?? 0) < 30) pushFailure(`media coverage gate: ${String(totals.mediaCoveragePercent)}%; V3 requires at least 30%`);

  for (const categoryId of requiredCategoryIds) {
    const category = byCategory[categoryId] ?? {};
    if (category.targets !== 25) pushFailure(`category ${categoryId} has ${String(category.targets)} targets; V3 requires exactly 25`);
    if (category.hints !== 125) pushFailure(`category ${categoryId} has ${String(category.hints)} hints; V3 requires exactly 125`);
    if ((category.mediaTargets ?? 0) < 5) pushFailure(`category ${categoryId} has ${String(category.mediaTargets)} media targets; V3 requires at least 5`);
  }
  for (const type of requiredMediaTypes) {
    if ((mediaByType[type] ?? 0) < 1) pushFailure(`media type gate: no playable ${type} hint found`);
  }
  for (const [gate, passed] of Object.entries(validation)) {
    if (passed !== true) pushFailure(`content validation gate did not pass: ${gate}`);
  }
  if (integrity.allReferencedFilesExist !== true) pushFailure('content integrity gate: referenced media file is missing');
  if (integrity.answerSafePublicFilenames !== true || integrity.answerLeaksDetected !== 0) pushFailure('content integrity gate: answer-bearing public metadata detected');
  if (integrity.brokenMediaReferences !== 0 || integrity.allMediaOfflineLocal !== true) pushFailure('content integrity gate: media is broken or not offline-local');

  process.stdout.write(`V3 content snapshot: ${totals.targets} targets, ${totals.hints} hints, ${totals.mediaTargets} media targets (${totals.mediaCoveragePercent}%).\n`);
  process.stdout.write(`V3 media type snapshot: ${JSON.stringify(mediaByType)}\n`);
}

async function checkMediaFiles(files) {
  const localPaths = new Set();
  for (const file of files.filter(isTextFile)) {
    const text = await readFile(file, 'utf8');
    for (const match of text.matchAll(/(?:localPath|src|poster|fallbackStill):\s*["'`]([^"'`]+)["'`]/gu)) {
      const value = match[1];
      if (value.startsWith('/') && !value.startsWith('/assets/')) localPaths.add(value);
    }
  }
  for (const localPath of localPaths) {
    const publicPath = join(root, 'public', localPath.slice(1));
    try {
      const info = await stat(publicPath);
      if (!info.isFile() || info.size === 0) pushFailure(`media path is not a usable file: ${localPath}`);
    } catch {
      pushFailure(`media path is missing from public assets: ${localPath}`);
    }
  }
}

async function checkSchema(files) {
  const schema = files.find((file) => relative(root, file).replaceAll('\\', '/') === 'src/content/schema.ts');
  if (!schema) {
    pushFailure('missing src/content/schema.ts');
    return;
  }
  const text = await readFile(schema, 'utf8');
  for (const type of requiredMediaTypes) {
    if (!text.includes(`'${type}'`) && !text.includes(`"${type}"`)) pushFailure(`content schema does not declare media type: ${type}`);
  }
}

function checkDeploymentClues(files) {
  let remotes = '';
  try {
    remotes = execFileSync('git', ['remote', '-v'], { encoding: 'utf8' }).trim();
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    pushWarning(`could not inspect git remotes from the audit script: ${reason}`);
  }
  if (!remotes) pushWarning('git remote -v returned no configured remote; push/deploy will need a verified remote before release.');
  const renderMentions = files
    .filter(isTextFile)
    .map((file) => relative(root, file).replaceAll('\\', '/'))
    .filter((file) => file === 'RENDER_DEPLOYMENT.md' || file.toLowerCase().includes('render'));
  if (renderMentions.length === 0) pushFailure('no Render deployment notes found; existing-service deploy path is undocumented');
  process.stdout.write(`V3 deploy snapshot: ${remotes ? 'git remote configured' : 'no git remote configured'}; Render files: ${renderMentions.join(', ') || 'none'}.\n`);
}

const files = await walk(root);
await checkDocs();
await checkLegacyTerms(files);
await checkSchema(files);
await checkContent();
await checkMediaFiles(files);
checkDeploymentClues(files);

for (const warning of warnings) process.stdout.write(`WARN ${warning}\n`);
if (failures.length > 0) {
  process.stderr.write(`V3 release audit failed with ${failures.length} issue(s):\n`);
  for (const failure of failures) process.stderr.write(`- ${failure}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write('V3 release audit passed.\n');
}
