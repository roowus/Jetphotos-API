#!/usr/bin/env node
/**
 * Deploys the API to Cloudflare Pages, which serves it at
 * `<project-name>.pages.dev` with no account subdomain in the URL.
 *
 * Pages advanced mode wants a `_worker.js` in the deployed directory, next to
 * whatever it imports. So this stages a copy of `_worker.js` and `src/` into
 * `.pages/` and uploads that. The staging directory is a build artifact and is
 * gitignored.
 *
 *   npm run deploy:pages
 *   npm run deploy:pages -- --branch preview
 *
 * Pass `--dev` to run it locally instead of deploying.
 */

import { spawn } from 'node:child_process';
import { cp, mkdir, rm } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const STAGE = join(ROOT, '.pages');
const PROJECT = process.env.PAGES_PROJECT || 'jetphotos';
const COMPATIBILITY_DATE = '2024-11-01';

const local = process.argv.includes('--dev');
const forwarded = process.argv.slice(2).filter((arg) => arg !== '--dev');

async function stage() {
  await rm(STAGE, { recursive: true, force: true });
  await mkdir(STAGE, { recursive: true });
  await cp(join(ROOT, '_worker.js'), join(STAGE, '_worker.js'));
  await cp(join(ROOT, 'src'), join(STAGE, 'src'), { recursive: true });
}

function run(args, { quiet = false } = {}) {
  return new Promise((done) => {
    const child = spawn('npx', ['wrangler', ...args], {
      cwd: ROOT,
      stdio: quiet ? 'ignore' : 'inherit',
    });
    child.on('exit', (code) => done(code ?? 1));
  });
}

async function main() {
  await stage();
  console.log(`staged ${STAGE}\n`);

  if (local) {
    process.exit(await run(['pages', 'dev', STAGE, '--port', '8788', ...forwarded]));
  }

  // The compatibility date is a project setting, not a deploy flag, so it has to
  // be set when the project is created. A non-zero exit here just means it
  // already exists, which is the normal case after the first deploy.
  const created = await run(
    [
      'pages',
      'project',
      'create',
      PROJECT,
      '--production-branch',
      'main',
      '--compatibility-date',
      COMPATIBILITY_DATE,
    ],
    { quiet: true }
  );
  if (created !== 0) console.log(`project ${PROJECT} already exists, continuing\n`);

  process.exit(
    await run([
      'pages',
      'deploy',
      STAGE,
      '--project-name',
      PROJECT,
      '--commit-dirty',
      'true',
      ...forwarded,
    ])
  );
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
