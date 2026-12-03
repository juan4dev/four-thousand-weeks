import { isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';

const packagePath = 'node_modules/typescript';
const files = ['package.json', 'package-lock.json'];
const bot = 'dependabot[bot]';
const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export function isTypeScriptPatch([oldManifest, oldLock], [manifest, lock]) {
  const before = oldLock.packages?.[packagePath];
  const after = lock.packages?.[packagePath];
  const oldVersion = semver.exec(before?.version);
  const newVersion = semver.exec(after?.version);
  if (!oldVersion || !newVersion || oldVersion[1] !== newVersion[1] ||
      oldVersion[2] !== newVersion[2] || Number(newVersion[3]) <= Number(oldVersion[3])) return false;
  if (after.resolved !== 'https://registry.npmjs.org/typescript/-/typescript-' + after.version + '.tgz' ||
      !/^sha512-[A-Za-z0-9+/]{86}==$/.test(after.integrity)) return false;

  const oldRange = oldManifest.devDependencies?.typescript;
  const newRange = manifest.devDependencies?.typescript;
  const validRanges = [after.version, '~' + after.version, '^' + after.version];
  if (!oldRange || (newRange !== oldRange && !validRanges.includes(newRange))) return false;
  if (oldLock.packages?.['']?.devDependencies?.typescript !== oldRange ||
      lock.packages?.['']?.devDependencies?.typescript !== newRange) return false;

  const expectedManifest = structuredClone(oldManifest);
  expectedManifest.devDependencies.typescript = newRange;
  const expectedLock = structuredClone(oldLock);
  expectedLock.packages[''].devDependencies.typescript = newRange;
  Object.assign(expectedLock.packages[packagePath], {
    version: after.version, resolved: after.resolved, integrity: after.integrity,
  });
  return isDeepStrictEqual(manifest, expectedManifest) && isDeepStrictEqual(lock, expectedLock);
}

export async function maintain(api, repo, apply, report = console.log) {
  const main = await api('/branches/main');
  if (main.protected) {
    report('Branch protection is enabled; leave merges to the repository rules.');
    return;
  }
  const base = main.commit.sha;
  const open = await api('/pulls?state=open&base=main&per_page=100');
  for (const candidate of open) {
    if (candidate.user.login !== bot || candidate.draft ||
        candidate.head.repo?.full_name !== repo ||
        !candidate.head.ref.startsWith('dependabot/npm_and_yarn/')) continue;

    const pr = await api('/pulls/' + candidate.number);
    const head = pr.head.sha;
    if (pr.state !== 'open' || pr.draft || pr.mergeable_state !== 'clean' ||
        pr.base.sha !== base || pr.head.sha !== candidate.head.sha) continue;
    const commit = await api('/commits/' + head);
    if (commit.author?.login !== bot || !commit.commit.verification.verified ||
        commit.parents.length !== 1 || commit.parents[0].sha !== base ||
        !commit.files?.length || !commit.files.every(file =>
          file.status === 'modified' && files.includes(file.filename))) continue;

    async function readPackage(ref) {
      return Promise.all(files.map(async path => {
        const file = await api('/contents/' + path + '?ref=' + ref);
        return JSON.parse(Buffer.from(file.content, 'base64').toString('utf8'));
      }));
    }

    if (!isTypeScriptPatch(await readPackage(base), await readPackage(head))) {
      report('#' + pr.number + ' needs manual review (not a TypeScript patch).');
      continue;
    }

    const { workflow_runs: runs } = await api('/actions/workflows/pages.yml/runs?event=pull_request&head_sha=' + head);
    const run = runs.find(run => run.head_sha === head && run.head_branch === pr.head.ref &&
      run.head_repository?.full_name === repo);
    if (run?.status !== 'completed' || run.conclusion !== 'success') continue;

    report('#' + pr.number + ' passed verification' + (apply ? '.' : ' (preview only).'));
    if (!apply) continue;

    const latest = await api('/pulls/' + pr.number);
    if (latest.state !== 'open' || latest.draft || latest.mergeable_state !== 'clean' ||
        latest.head.sha !== head || latest.base.sha !== base) continue;

    // A non-forced fast-forward rejects concurrent changes to main.
    await api('/git/refs/heads/main', 'PATCH', { sha: head, force: false });
    await api('/actions/workflows/pages.yml/dispatches', 'POST', { ref: 'main' });
    report('#' + pr.number + ' integrated; Pages deployment requested.');
    return;
  }
  report('No other eligible patch.');
}

async function run() {
  const repo = process.env.GITHUB_REPOSITORY ?? 'juan4dev/four-thousand-weeks';
  const token = process.env.GH_TOKEN;
  const apply = process.env.APPLY === 'true';
  if (apply && !token) throw new Error('Merge requires a GitHub Actions token.');
  async function api(path, method = 'GET', body) {
    const response = await fetch('https://api.github.com/repos/' + repo + path, {
      method,
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: body && JSON.stringify(body),
    });
    if (!response.ok) throw new Error(method + ' ' + path + ': HTTP ' + response.status);
    if (response.status !== 204) return response.json();
  }
  await maintain(api, repo, apply);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await run();
