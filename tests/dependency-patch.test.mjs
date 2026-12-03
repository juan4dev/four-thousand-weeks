import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isTypeScriptPatch, maintain } from '../scripts/merge-dependency-patch.mjs';

const repo = 'juan4dev/four-thousand-weeks';
const head = 'patch-head';
const base = 'current-main';
const bot = { login: 'dependabot[bot]' };
const files = ['package.json', 'package-lock.json'];
const current = files.map(file => JSON.parse(readFileSync(file, 'utf8')));
const patch = structuredClone(current);
const oldEntry = current[1].packages['node_modules/typescript'];
const entry = patch[1].packages['node_modules/typescript'];
const [major, minor, fix] = oldEntry.version.split('.').map(Number);
entry.version = [major, minor, fix + 1].join('.');
entry.resolved = 'https://registry.npmjs.org/typescript/-/typescript-' + entry.version + '.tgz';
entry.integrity = 'sha512-' + Buffer.alloc(64, 1).toString('base64');

test('accepts a TypeScript patch, but not unrelated changes or a new major', () => {
  assert(isTypeScriptPatch(current, patch));
  const unrelated = structuredClone(patch);
  unrelated[0].scripts.build = 'wrong';
  assert(!isTypeScriptPatch(current, unrelated));
  const changedRegistry = structuredClone(patch);
  changedRegistry[1].packages['node_modules/typescript'].resolved = 'https://example.com/package.tgz';
  assert(!isTypeScriptPatch(current, changedRegistry));
  const majorUpdate = structuredClone(patch);
  majorUpdate[1].packages['node_modules/typescript'].version = (major + 1) + '.0.0';
  assert(!isTypeScriptPatch(current, majorUpdate));
});

function fakeApi({ failed = false, stale = false, moved = false, protectedBranch = false } = {}) {
  const writes = [];
  let reads = 0;
  const pr = {
    number: 42, user: bot, state: 'open', draft: false, mergeable_state: 'clean',
    head: { sha: head, ref: 'dependabot/npm_and_yarn/typescript', repo: { full_name: repo } },
    base: { sha: base },
  };
  return {
    writes,
    api: async (path, method, body) => {
      if (method) {
        writes.push([path, method, body]);
        return;
      }
      if (path === '/branches/main') return { protected: protectedBranch, commit: { sha: base } };
      if (path.startsWith('/pulls?')) return [pr];
      if (path === '/pulls/42') {
        reads += 1;
        return moved && reads > 1 ? { ...pr, head: { ...pr.head, sha: 'new-head' } } : pr;
      }
      if (path === '/commits/' + head) return {
        author: bot, commit: { verification: { verified: true } },
        parents: [{ sha: stale ? 'old-main' : base }],
        files: [{ status: 'modified', filename: files[1] }],
      };
      if (path.startsWith('/contents/')) {
        const [file, ref] = path.slice('/contents/'.length).split('?ref=');
        return { content: Buffer.from(JSON.stringify((ref === base ? current : patch)[files.indexOf(file)])).toString('base64') };
      }
      if (path.startsWith('/actions/workflows/pages.yml/runs?')) return { workflow_runs: [{
        head_sha: head, head_branch: pr.head.ref, head_repository: { full_name: repo },
        status: 'completed', conclusion: failed ? 'failure' : 'success',
      }] };
      assert.fail('Unexpected path: ' + path);
    },
  };
}

test('updates exactly the verified commit and requests deployment', async () => {
  const { api, writes } = fakeApi();
  await maintain(api, repo, true, () => {});
  assert.deepEqual(writes, [
    ['/git/refs/heads/main', 'PATCH', { sha: head, force: false }],
    ['/actions/workflows/pages.yml/dispatches', 'POST', { ref: 'main' }],
  ]);
});

test('preview, failed tests, stale or changed commits, and protected branches never write', async () => {
  for (const [apply, input] of [[false, {}], [true, { failed: true }], [true, { stale: true }],
    [true, { moved: true }], [true, { protectedBranch: true }]]) {
    const { api, writes } = fakeApi(input);
    await maintain(api, repo, apply, () => {});
    assert.deepEqual(writes, []);
  }
});
