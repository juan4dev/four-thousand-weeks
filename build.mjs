import { cpSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
rmSync('dist', { recursive: true, force: true });
execFileSync(process.execPath, ['node_modules/typescript/bin/tsc'], { stdio: 'inherit' });
for (const file of ['index.html', 'style.css', 'favicon.svg', 'apple-touch-icon.png', 'manifest.webmanifest', 'icons']) cpSync('app/' + file, 'dist/' + file, { recursive: true });
writeFileSync('dist/.nojekyll', '');
