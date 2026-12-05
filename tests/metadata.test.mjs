import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

test('the published page identifies 4000 Marks and shares its canonical URL', () => {
  const html = readFileSync('dist/index.html', 'utf8');
  const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1];
  const [owner, repo] = (process.env.GITHUB_REPOSITORY ?? 'juan4dev/four-thousand-weeks').toLowerCase().split('/');
  const expected = (process.env.SITE_URL ?? `https://${owner}.github.io/${repo}/`).replace(/\/?$/, '/');
  assert.match(html, /<title>4000 Marks \| Your Life in Weeks<\/title>/);
  assert.match(html, /<h1[^>]*>4000 Marks<\/h1>/);
  assert.match(html, /<meta name="description" content="[^"]+">/);
  assert.ok(html.includes(`<meta property="og:url" content="${canonical}">`));
  assert.equal(canonical, expected);
  assert.equal(image, new URL('icons/icon-512.png', canonical).href);
  assert.ok(existsSync('dist/icons/icon-512.png'));
  assert.doesNotMatch(html, /__SITE_URL__/);
});
