#!/usr/bin/env node
/**
 * Re-captures the HTML fixtures the tests parse.
 *
 * Run this when JetPhotos changes its markup and you want the test suite to
 * describe the new page. The tests will fail afterwards until the parser is
 * updated, which is the point: a fixture refresh should never pass silently.
 *
 *   npm run fixture:refresh
 *   npm test
 *
 * The fetches go through wrangler/workerd rather than plain fetch, because
 * JetPhotos answers a bare fetch with a 403.
 */

import { spawn } from 'node:child_process';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURE_DIR = join(ROOT, 'test', 'fixtures');
const TMP_DIR = join(ROOT, '.wrangler', 'fixture-capture');
const PORT = 8791;

/** Fixture file name to the search it was captured from. */
const FIXTURES = [
  ['search-recent.html', 'https://www.jetphotos.com/search?q='],
  ['search-most-viewed.html', 'https://www.jetphotos.com/search?q=&sort-order=4'],
  ['search-empty.html', 'https://www.jetphotos.com/search?q=zzzqqqxyz123'],
];

const PROXY_WORKER = `
export default {
  async fetch(request) {
    const target = new URL(request.url).searchParams.get('u');
    if (!target) return new Response('missing u', { status: 400 });
    const upstream = await fetch(target, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        Referer: 'https://www.jetphotos.com/',
      },
    });
    const html = await upstream.text();
    return new Response(html, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  },
};
`;

async function waitForServer(url, timeoutMs = 60000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Not up yet.
    }
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error(`Timed out waiting for the capture worker on ${url}`);
}

async function main() {
  await mkdir(TMP_DIR, { recursive: true });
  await mkdir(FIXTURE_DIR, { recursive: true });
  await writeFile(join(TMP_DIR, 'worker.js'), PROXY_WORKER);
  await writeFile(
    join(TMP_DIR, 'wrangler.toml'),
    `name = "fixture-capture"\nmain = "worker.js"\ncompatibility_date = "2024-11-01"\n`
  );

  const server = spawn(
    'npx',
    [
      'wrangler',
      'dev',
      '--config',
      join(TMP_DIR, 'wrangler.toml'),
      '--ip',
      '127.0.0.1',
      '--port',
      String(PORT),
    ],
    { cwd: ROOT, stdio: 'ignore' }
  );

  const base = `http://127.0.0.1:${PORT}`;

  try {
    await waitForServer(`${base}/?u=${encodeURIComponent('https://www.jetphotos.com/')}`);

    for (const [name, target] of FIXTURES) {
      const response = await fetch(`${base}/?u=${encodeURIComponent(target)}`);
      const html = await response.text();
      if (html.length < 10000) {
        throw new Error(
          `Capture for ${name} looks wrong (${html.length} bytes): ${html.slice(0, 120)}`
        );
      }
      await writeFile(join(FIXTURE_DIR, name), html);
      console.log(`wrote test/fixtures/${name} (${html.length} bytes)`);
    }
  } finally {
    server.kill('SIGTERM');
    await rm(TMP_DIR, { recursive: true, force: true });
  }

  console.log('\nFixtures refreshed. Run `npm test` and expect failures until the parser matches.');
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
