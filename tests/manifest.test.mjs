import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('the published manifest and icons work under the GitHub Pages path', () => {
  const page = new URL('https://juan4dev.github.io/four-thousand-weeks/');
  const html = readFileSync('dist/index.html', 'utf8');
  const manifestUrl = new URL(html.match(/rel="manifest" href="([^"]+)"/)[1], page);
  const publishedFile = (url) => {
    assert.ok(url.href.startsWith(page.href));
    return readFileSync('dist/' + url.pathname.slice(page.pathname.length));
  };
  const manifest = JSON.parse(publishedFile(manifestUrl));

  assert.equal(new URL(manifest.id, new URL(manifest.start_url, manifestUrl).origin).href, page.href);
  assert.equal(new URL(manifest.start_url, manifestUrl).href, page.href);
  assert.equal(new URL(manifest.scope, manifestUrl).href, page.href);
  assert.equal(manifest.display, 'standalone');

  for (const size of [192, 512]) {
    const icon = manifest.icons.find(({ sizes, purpose }) => sizes === `${size}x${size}` && purpose.split(' ').includes('any'));
    assert.equal(icon?.type, 'image/png');
    const png = publishedFile(new URL(icon.src, manifestUrl));
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
  }
});
