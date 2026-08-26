import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const snapshotDir = path.dirname(fileURLToPath(import.meta.url));
const sourceMap = JSON.parse(await readFile(path.join(snapshotDir, 'bundle.js.map'), 'utf8'));

for (const [index, sourceName] of sourceMap.sources.entries()) {
  const content = sourceMap.sourcesContent?.[index];
  if (typeof content !== 'string') continue;

  const safeSegments = sourceName
    .replaceAll('\\', '/')
    .split('/')
    .filter((segment) => segment && segment !== '..' && segment !== '.');
  const target = path.join(snapshotDir, 'sources', ...safeSegments);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, content, 'utf8');
}

console.log(`Extracted ${sourceMap.sourcesContent?.length ?? 0} source files.`);
