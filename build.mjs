import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { relative, sep } from 'node:path';
rmSync('dist', { recursive: true, force: true });
execFileSync(process.execPath, ['node_modules/typescript/bin/tsc'], { stdio: 'inherit' });
for (const file of ['index.html', 'style.css', 'favicon.svg', 'apple-touch-icon.png', 'manifest.webmanifest', 'icons']) cpSync('app/' + file, 'dist/' + file, { recursive: true });
const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile())
  .map(entry => relative('dist', entry.parentPath + sep + entry.name).split(sep).join('/'))
  .sort();
const worker = readFileSync('app/sw.js', 'utf8');
const hash = createHash('sha256').update(worker).update(JSON.stringify(files));
for (const file of files) hash.update(readFileSync('dist/' + file));
writeFileSync('dist/sw.js', worker
  .replace("'__BUILD_ID__'", JSON.stringify(hash.digest('hex').slice(0, 16)))
  .replace("['__APP_FILES__']", JSON.stringify(files)));
writeFileSync('dist/.nojekyll', '');
