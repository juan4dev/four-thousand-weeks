import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

test('the offline worker preloads the complete board under its project path', async () => {
  const scope = 'https://juan4dev.github.io/four-thousand-weeks/';
  const handlers = new Map();
  const cached = new Map();
  const deleted = [];
  let cacheName;
  runInNewContext(readFileSync('dist/sw.js', 'utf8'), {
    URL,
    self: {
      registration: { scope },
      addEventListener: (type, handler) => handlers.set(type, handler),
      clients: { claim() {} }
    },
    caches: {
      open: async name => {
        cacheName = name;
        return {
          addAll: urls => {
            for (const url of urls) {
              assert.ok(url.startsWith(scope));
              const file = new URL(url).pathname.slice(new URL(scope).pathname.length);
              cached.set(url, readFileSync('dist/' + file));
            }
          },
          match: url => cached.get(url)
        };
      },
      keys: async () => [cacheName, 'four-thousand-weeks:' + scope + ':old', 'another-app'],
      delete: async name => deleted.push(name)
    }
  });

  async function lifecycle(type) {
    let pending;
    handlers.get(type)({ waitUntil: promise => { pending = promise; } });
    assert.ok(pending);
    await pending;
  }
  async function request(url, method = 'GET') {
    let response;
    handlers.get('fetch')({ request: { url, method }, respondWith: promise => { response = promise; } });
    return response;
  }

  await lifecycle('install');
  await lifecycle('activate');
  assert.deepEqual(deleted, ['four-thousand-weeks:' + scope + ':old']);
  assert.deepEqual(await request(scope + '?from=home'), readFileSync('dist/index.html'));
  const html = readFileSync('dist/index.html', 'utf8');
  for (const [, path] of html.matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) {
    assert.ok(await request(new URL(path, scope).href), path);
  }
  assert.ok(await request(scope + 'icons/icon-192.png'));
  assert.ok(await request(scope + 'icons/icon-512.png'));
  assert.equal(await request(scope, 'POST'), undefined);
  assert.equal(await request(new URL('/elsewhere/', scope).href), undefined);
});
