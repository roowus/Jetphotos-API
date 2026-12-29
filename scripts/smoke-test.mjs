#!/usr/bin/env node
/**
 * Live smoke test. Hits a running API and the real JetPhotos, so it catches
 * things the offline suite cannot: an IP that Cloudflare has blocked, and a
 * markup change on the live site.
 *
 *   npm start          # in one terminal
 *   npm run test:live  # in another
 *
 * Set API_BASE to point somewhere else, e.g. a VPS.
 */

const base = (process.env.API_BASE || 'http://127.0.0.1:8787').replace(/\/+$/, '');

/**
 * On a Cloudflare deployment a blocked search is the expected result, not a
 * fault: JetPhotos answers the edge with a 403. The photo checks are pointless
 * there, so they are skipped rather than reported as failures.
 */
const isCloudflareHost = /\.(workers\.dev|pages\.dev)$/.test(new URL(base).hostname);

const checks = [];
let failed = false;

function record(name, ok, detail) {
  checks.push({ name, ok, detail });
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail ? ` - ${detail}` : ''}`);
  if (!ok) failed = true;
}

async function getJson(path) {
  const response = await fetch(`${base}${path}`);
  const body = await response.json().catch(() => null);
  return { response, body };
}

async function main() {
  console.log(`API base: ${base}\n`);

  const health = await getJson('/health');
  record('GET /health', health.response.ok && health.body?.ok === true);

  const demo = await fetch(`${base}/demo`);
  const demoHtml = await demo.text();
  record(
    'GET /demo serves the viewer',
    demo.ok &&
      (demo.headers.get('Content-Type') ?? '').includes('text/html') &&
      demoHtml.includes('search-form')
  );

  // This one matters on a deployment, where it is the only endpoint that can
  // return photos at all.
  const sample = await getJson('/sample');
  record(
    'GET /sample returns bundled photos',
    sample.response.ok && sample.body?.meta?.sample === true && sample.body?.count > 0,
    `count=${sample.body?.count ?? 0}`
  );

  const search = await getJson('/search?keywords=N787BA&sort=most-viewed');
  const photos = search.body?.photos ?? [];
  const blocked = search.body?.error?.code === 'UPSTREAM_BLOCKED';

  if (blocked && isCloudflareHost) {
    record(
      'GET /search is blocked, as expected on Cloudflare',
      true,
      'the edge is blocked; only /sample can return photos here'
    );
  } else {
    record('GET /search returns photos', photos.length > 0, `count=${search.body?.count ?? 0}`);

    // The failure that went unnoticed last time: photos were found, but every
    // field except the id came back "N/A". Counting photos is not enough.
    const readable = photos.filter((photo) => photo.registration && photo.thumbnailUrl);
    record(
      'photos have readable fields',
      photos.length > 0 && readable.length === photos.length,
      `${readable.length}/${photos.length} readable`
    );

    const first = photos[0];
    record(
      'photo looks complete',
      Boolean(first?.registration && first?.aircraftType && first?.airline && first?.photoPageUrl),
      first ? `${first.registration} / ${first.aircraftType}` : 'no photos'
    );

    record('image URL is the full-size file', Boolean(first?.imageUrl?.includes('/full/')));

    const cached = await getJson('/search?keywords=N787BA&sort=most-viewed');
    record(
      'second identical request is cached',
      cached.response.headers.get('X-Cache') === 'HIT',
      `X-Cache=${cached.response.headers.get('X-Cache')}`
    );
  }

  const removed = await getJson('/search?country=Norway');
  record(
    'removed filters are rejected',
    removed.response.status === 400 && removed.body?.error?.code === 'BAD_REQUEST'
  );

  const missing = await getJson('/nope');
  record('unknown path returns 404', missing.response.status === 404);

  console.log('');
  if (failed) {
    const failures = checks.filter((check) => !check.ok).map((check) => check.name);
    console.error(`FAILED: ${failures.join(', ')}`);
    console.error('\nIf search fails with a block page, this host is blocked by JetPhotos.');
    console.error(
      'If photos are found but unreadable, the markup changed: npm run fixture:refresh'
    );
    process.exit(1);
  }

  console.log(`PASS: ${checks.length} checks${isCloudflareHost ? ' (Cloudflare host)' : ''}`);
}

main().catch((error) => {
  console.error(`Could not reach ${base}: ${error.message}`);
  console.error('Is the API running? Start it with `npm start`.');
  process.exit(1);
});
