import { describe, expect, it, vi } from 'vitest';

import worker from '../src/index.js';
import { handleRequest } from '../src/router.js';
import emptyHtml from './fixtures/search-empty.html?raw';
import mostViewedHtml from './fixtures/search-most-viewed.html?raw';

/** Minimal stand-in for the Cache API, so cache behaviour is easy to assert. */
function memoryCache() {
  const entries = new Map();
  return {
    entries,
    async match(request) {
      const hit = entries.get(request.url);
      return hit ? hit.clone() : undefined;
    },
    async put(request, response) {
      entries.set(request.url, response.clone());
    },
  };
}

function upstream({ html = mostViewedHtml, status = 200, statusText = 'OK' } = {}) {
  return vi.fn(async () => new Response(html, { status, statusText }));
}

const request = (path, init) => new Request(`https://api.test${path}`, init);

async function call(path, { init, ...deps } = {}) {
  const response = await handleRequest(request(path, init), {
    env: {},
    ctx: null,
    cache: memoryCache(),
    ...deps,
  });
  return { response, body: await response.json() };
}

describe('GET /health', () => {
  it('reports the service as up', async () => {
    const { response, body } = await call('/health');

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ ok: true, name: 'jetphotos-api' });
    expect(body.cacheTtlSeconds).toBe(21600);
  });

  it('reports the configured cache TTL', async () => {
    const { body } = await call('/health', { env: { CACHE_TTL_SECONDS: '60' } });

    expect(body.cacheTtlSeconds).toBe(60);
  });
});

describe('GET /demo', () => {
  it('serves an HTML page', async () => {
    const response = await handleRequest(request('/demo'));

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('text/html');

    const html = await response.text();
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('id="search-form"');
    expect(html).toContain('id="sample-button"');
    // The icon sprite the page renders every icon from.
    expect(html).toContain('<symbol id="i-eye"');
  });

  it('needs no upstream call, so it works even when JetPhotos is blocking', async () => {
    const fetchImpl = upstream();
    const response = await handleRequest(request('/demo'), { fetchImpl });

    expect(response.status).toBe(200);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('answers HEAD without a body', async () => {
    // The body is stripped by the worker entry, so this goes through it rather
    // than straight to the router.
    const response = await worker.fetch(request('/demo', { method: 'HEAD' }), {}, null);

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('text/html');
    expect(await response.text()).toBe('');
  });

  it('declares a canonical URL and allows indexing', async () => {
    const html = await (await handleRequest(request('/demo'))).text();

    expect(html).toContain('<link rel="canonical" href="https://jetphotos.pages.dev/demo" />');
    expect(html).toContain('<meta name="robots" content="index, follow" />');
  });

  describe('social tags', () => {
    /** Reads every og:* and twitter:* meta tag out of the served head. */
    const socialTags = async () => {
      const html = await (await handleRequest(request('/demo'))).text();
      const head = html.slice(0, html.indexOf('</head>'));
      const tags = {};
      for (const match of head.matchAll(
        /<meta (?:property|name)="((?:og|twitter):[^"]+)" content="([^"]*)"/g
      )) {
        tags[match[1]] = match[2];
      }
      return { html, tags };
    };

    it('declares Open Graph and Twitter card tags that agree with each other', async () => {
      const { tags } = await socialTags();

      expect(tags['og:type']).toBe('website');
      expect(tags['og:site_name']).toBe('JetPhotos API');
      expect(tags['og:url']).toBe('https://jetphotos.pages.dev/demo');
      expect(tags['twitter:card']).toBe('summary_large_image');
      expect(tags['og:title']).toBeTruthy();
      for (const key of ['title', 'description', 'url', 'image']) {
        expect(tags[`twitter:${key}`]).toBe(tags[`og:${key}`]);
      }
    });

    it('keeps the title and description short enough not to be truncated', async () => {
      const { tags } = await socialTags();

      expect(tags['og:title'].length).toBeLessThanOrEqual(60);
      expect(tags['og:description'].length).toBeLessThanOrEqual(125);
      expect(tags['og:description']).toContain('sample data');
    });

    it('points the image at a host that serves it, not at this worker', async () => {
      // The worker serves no static assets, so /logo-social.png on this host is a 404.
      const { html, tags } = await socialTags();

      expect(tags['og:image']).toBe('https://jetphotos.roow.us/logo-social.png');
      expect(tags['og:image']).not.toContain('pages.dev');
      expect(html).toContain('<title>' + tags['og:title'] + '</title>');
    });
  });

  it('embeds a favicon that is actually valid SVG', async () => {
    // The data URI is built from assets/favicon.svg by stripping comments. An
    // earlier version dropped only lines that *began* with <!--, which left the
    // comment's continuation lines as stray text inside the SVG.
    const html = await (await handleRequest(request('/demo'))).text();
    const match = html.match(/<link rel="icon" href="data:image\/svg\+xml,([^"]+)">/);

    expect(match).not.toBeNull();
    const svg = decodeURIComponent(match[1]);

    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg.endsWith('</svg>')).toBe(true);
    expect(svg).not.toContain('<!--');
    expect(svg).not.toContain('-->');
    expect(svg).toContain('<mask id="flaps">');
    expect(svg).toContain('translate(0.6 -0.69)');
  });

  it('lists /demo in the 404 hint', async () => {
    const { body } = await call('/nope');

    expect(body.error.hint).toContain('/demo');
  });
});

describe('GET /robots.txt', () => {
  it('allows crawling and points at the sitemap', async () => {
    const fetchImpl = upstream();
    const response = await handleRequest(request('/robots.txt'), { fetchImpl });

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('text/plain');

    const text = await response.text();
    expect(text).toContain('User-agent: *');
    expect(text).toContain('Allow: /');
    expect(text).toContain('Sitemap: https://jetphotos.pages.dev/sitemap.xml');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('rejects POST like every other route', async () => {
    const { response, body } = await call('/robots.txt', { init: { method: 'POST' } });

    expect(response.status).toBe(405);
    expect(body.error.code).toBe('METHOD_NOT_ALLOWED');
  });

  it('is listed in the 404 hint', async () => {
    const { body } = await call('/nope');

    expect(body.error.hint).toContain('/robots.txt');
  });
});

describe('GET /sitemap.xml', () => {
  it('lists the demo page as XML', async () => {
    const fetchImpl = upstream();
    const response = await handleRequest(request('/sitemap.xml'), { fetchImpl });

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('application/xml');

    const xml = await response.text();
    expect(xml).toContain('<loc>https://jetphotos.pages.dev/demo</loc>');
    expect(xml).toContain('<lastmod>2026-12-31</lastmod>');
    expect(xml).toContain('<changefreq>weekly</changefreq>');
    expect(xml).toContain('<priority>1.0</priority>');
    expect(xml.match(/<url>/g)).toHaveLength(1);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('answers HEAD without a body', async () => {
    const response = await worker.fetch(request('/sitemap.xml', { method: 'HEAD' }), {}, null);

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('application/xml');
    expect(await response.text()).toBe('');
  });

  it('is listed in the 404 hint', async () => {
    const { body } = await call('/nope');

    expect(body.error.hint).toContain('/sitemap.xml');
  });
});

describe('GET /sample', () => {
  it('serves bundled photos without touching JetPhotos', async () => {
    const fetchImpl = upstream();
    const { response, body } = await call('/sample', { fetchImpl });

    expect(response.status).toBe(200);
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(body.count).toBeGreaterThan(0);
    expect(body.photos).toHaveLength(body.count);
  });

  it('marks the response as sample data so it cannot be mistaken for live results', async () => {
    const { body } = await call('/sample');

    expect(body.meta.sample).toBe(true);
    expect(body.meta.source).toMatch(/sample/);
  });

  it('matches the shape of a real search response', async () => {
    const { body } = await call('/sample');

    expect(Object.keys(body).sort()).toEqual(['count', 'meta', 'pagination', 'photos', 'query']);
    // Same photo fields as /search, so the demo renders both the same way.
    expect(Object.keys(body.photos[0]).sort()).toEqual([
      'acceptedDate',
      'aircraftType',
      'aircraftUrl',
      'airline',
      'airlineUrl',
      'comments',
      'imageUrl',
      'likes',
      'location',
      'locationUrl',
      'photoDate',
      'photoId',
      'photoPageUrl',
      'photographer',
      'photographerUrl',
      'registration',
      'registrationUrl',
      'serialNumber',
      'thumbnailUrl',
      'views',
    ]);
  });

  it('is listed in the 404 hint', async () => {
    const { body } = await call('/nope');

    expect(body.error.hint).toContain('/sample');
  });
});

describe('GET /search', () => {
  it('returns parsed photos with the query that produced them', async () => {
    const { response, body } = await call('/search?keywords=N787BA&sort=most-viewed', {
      fetchImpl: upstream(),
    });

    expect(response.status).toBe(200);
    expect(body.count).toBe(30);
    expect(body.photos[0].registration).toBe('N38950');
    expect(body.query).toMatchObject({ keywords: 'N787BA', sortOrder: 4 });
    expect(body.meta.source).toContain('q=N787BA');
    expect(body.meta.source).toContain('sort-order=4');
  });

  it('serves GET / as an alias', async () => {
    const { body } = await call('/', { fetchImpl: upstream() });

    expect(body.count).toBe(30);
  });

  it('reports pagination from the upstream page', async () => {
    const { body } = await call('/search?keywords=x', { fetchImpl: upstream() });

    expect(body.pagination).toMatchObject({ page: 1, perPage: 30 });
    expect(body.pagination.pageCount).toBeGreaterThan(0);
    expect(body.pagination.hasPreviousPage).toBe(false);
  });

  it('returns an empty list rather than an error when nothing matches', async () => {
    const { response, body } = await call('/search?keywords=zzzqqq', {
      fetchImpl: upstream({ html: emptyHtml }),
    });

    expect(response.status).toBe(200);
    expect(body.count).toBe(0);
    expect(body.photos).toEqual([]);
  });

  it('fails loudly when the page no longer contains a results list', async () => {
    // This is the failure mode that let a markup change go unnoticed: a page
    // that parses to zero photos must not look like a successful empty search.
    const { response, body } = await call('/search?keywords=x', {
      fetchImpl: upstream({ html: '<html><body>redesigned</body></html>' }),
    });

    expect(response.status).toBe(502);
    expect(body.error.code).toBe('PARSE_FAILED');
    expect(body.error.hint).toMatch(/changed its markup/);
  });
});

describe('caching', () => {
  it('hits upstream once and serves the second request from cache', async () => {
    const cache = memoryCache();
    const fetchImpl = upstream();

    const first = await call('/search?keywords=abc', { fetchImpl, cache });
    const second = await call('/search?keywords=abc', { fetchImpl, cache });

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(first.response.headers.get('X-Cache')).toBe('MISS');
    expect(second.response.headers.get('X-Cache')).toBe('HIT');
    expect(second.body.meta.cached).toBe(true);
    expect(second.body.photos).toHaveLength(30);
  });

  it('caches empty results briefly so a typo does not stick around', async () => {
    const cache = memoryCache();
    const { response } = await call('/search?keywords=zzzqqq', {
      fetchImpl: upstream({ html: emptyHtml }),
      cache,
      env: { CACHE_TTL_SECONDS: '21600' },
    });

    expect(response.headers.get('X-Cache-Ttl')).toBe('300');
  });

  it('does not serve one search from another search cache entry', async () => {
    const cache = memoryCache();
    const fetchImpl = upstream();

    await call('/search?keywords=one', { fetchImpl, cache });
    await call('/search?keywords=two', { fetchImpl, cache });

    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('treats the same search written two ways as one cache entry', async () => {
    // The key comes from the validated upstream URL, not the raw query string.
    const cache = memoryCache();
    const fetchImpl = upstream();

    await call('/search?keywords=N787BA&sort=most-viewed', { fetchImpl, cache });
    const reordered = await call('/search?sort=most-viewed&keywords=N787BA', { fetchImpl, cache });

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(reordered.response.headers.get('X-Cache')).toBe('HIT');
  });

  it('keeps different pages of one search apart', async () => {
    const cache = memoryCache();
    const fetchImpl = upstream();

    await call('/search?keywords=N787BA&page=1', { fetchImpl, cache });
    await call('/search?keywords=N787BA&page=2', { fetchImpl, cache });

    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('uses ctx.waitUntil when the runtime provides it', async () => {
    const waitUntil = vi.fn();
    const { response } = await call('/search?keywords=abc', {
      fetchImpl: upstream(),
      ctx: { waitUntil },
    });

    expect(response.status).toBe(200);
    expect(waitUntil).toHaveBeenCalledOnce();
  });
});

describe('upstream failures', () => {
  it('explains a Cloudflare block page', async () => {
    const { response, body } = await call('/search?keywords=x', {
      fetchImpl: upstream({ html: '<html>Sorry, you have been blocked</html>', status: 403 }),
    });

    expect(response.status).toBe(502);
    expect(body.error.code).toBe('UPSTREAM_BLOCKED');
    expect(body.error.hint).toMatch(/home connection/);
  });

  it('explains upstream rate limiting', async () => {
    const { response, body } = await call('/search?keywords=x', {
      fetchImpl: upstream({ html: 'Rate limit exceeded', status: 200 }),
    });

    expect(response.status).toBe(503);
    expect(body.error.code).toBe('UPSTREAM_RATE_LIMITED');
  });

  it('surfaces an unexpected upstream status', async () => {
    const { response, body } = await call('/search?keywords=x', {
      fetchImpl: upstream({ html: 'boom', status: 500, statusText: 'Server Error' }),
    });

    expect(response.status).toBe(502);
    expect(body.error.code).toBe('UPSTREAM_ERROR');
    expect(body.error.message).toContain('500');
  });

  it('reports a network failure without leaking a stack trace', async () => {
    const { response, body } = await call('/search?keywords=x', {
      fetchImpl: vi.fn(async () => {
        throw new Error('ECONNREFUSED');
      }),
    });

    expect(response.status).toBe(502);
    expect(body.error.code).toBe('UPSTREAM_ERROR');
    expect(JSON.stringify(body)).not.toContain('ECONNREFUSED');
  });
});

describe('request handling', () => {
  it('rejects unsupported methods', async () => {
    const { response, body } = await call('/search', { init: { method: 'POST' } });

    expect(response.status).toBe(405);
    expect(body.error.code).toBe('METHOD_NOT_ALLOWED');
  });

  it('answers CORS preflight', async () => {
    const response = await handleRequest(request('/search', { method: 'OPTIONS' }));

    expect(response.status).toBe(204);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(response.headers.get('Access-Control-Allow-Methods')).toContain('GET');
  });

  it('exposes the cache headers to browsers', async () => {
    const { response } = await call('/search?keywords=x', { fetchImpl: upstream() });

    expect(response.headers.get('Access-Control-Expose-Headers')).toContain('X-Cache');
  });

  it('returns a helpful 404 for an unknown path', async () => {
    const { response, body } = await call('/nope');

    expect(response.status).toBe(404);
    expect(body.error.code).toBe('NOT_FOUND');
    expect(body.error.hint).toContain('/health');
  });

  it('rejects a removed filter with an explanation instead of a wrong answer', async () => {
    const { response, body } = await call('/search?country=Norway');

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('BAD_REQUEST');
    expect(body.error.message).toMatch(/no longer supported/);
  });

  it('does not call upstream when validation fails', async () => {
    const fetchImpl = upstream();
    await call('/search?year=2024', { fetchImpl });

    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
