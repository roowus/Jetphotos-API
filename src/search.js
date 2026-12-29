/**
 * The search endpoint: validate, serve from cache if possible, fetch, parse,
 * cache, respond.
 */

import {
  CACHE_KEY_VERSION,
  DEFAULT_CACHE_TTL_SECONDS,
  EMPTY_RESULT_CACHE_TTL_SECONDS,
  UPSTREAM_PER_PAGE,
} from './config.js';
import { ApiError } from './http.js';
import { fetchSearchPage } from './jetphotos/client.js';
import { buildSearchUrl } from './jetphotos/params.js';
import { parseSearchPage } from './jetphotos/parse.js';

/** JetPhotos renders this container on every results page, including empty ones. */
const RESULTS_CONTAINER = 'id="results"';

function cacheTtlFrom(env) {
  const parsed = Number.parseInt(String(env?.CACHE_TTL_SECONDS ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_CACHE_TTL_SECONDS;
}

function defaultCache() {
  return typeof caches === 'undefined' ? null : caches.default;
}

function buildPagination(pagination, requestedPage) {
  const page = pagination?.page ?? requestedPage;
  const perPage = pagination?.perPage ?? UPSTREAM_PER_PAGE;
  const pageCount = pagination?.pageCount ?? null;
  return {
    page,
    perPage,
    pageCount,
    hasNextPage: pageCount === null ? null : page < pageCount,
    hasPreviousPage: page > 1,
  };
}

/**
 * @param {URL} url Incoming request URL.
 * @param {object} [deps]
 * @param {object} [deps.env] Worker bindings, notably CACHE_TTL_SECONDS.
 * @param {ExecutionContext|null} [deps.ctx] Used to cache without blocking.
 * @param {typeof fetch} [deps.fetchImpl] Injected in tests.
 * @param {Cache|null} [deps.cache] Injected in tests.
 */
export async function search(url, deps = {}) {
  const { env = {}, ctx = null, fetchImpl = fetch, cache = defaultCache() } = deps;
  const cacheTtl = cacheTtlFrom(env);

  const { url: upstreamUrl, query } = buildSearchUrl(url.searchParams);
  const cacheKey = new Request(
    `${url.origin}/__cache/${CACHE_KEY_VERSION}?${encodeURIComponent(upstreamUrl)}`
  );

  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) {
      const body = await hit.json();
      body.meta = { ...body.meta, cached: true };
      return { body, status: 200, cacheStatus: 'HIT', cacheTtl };
    }
  }

  const { html } = await fetchSearchPage(upstreamUrl, { fetchImpl });
  const { photos, pagination } = await parseSearchPage(html);

  if (photos.length === 0 && !html.includes(RESULTS_CONTAINER)) {
    throw new ApiError('PARSE_FAILED', 'Could not find a photo list on the JetPhotos page.', {
      hint: 'JetPhotos probably changed its markup again. Please open an issue with the failing URL.',
      details: upstreamUrl,
    });
  }

  const ttl = photos.length > 0 ? cacheTtl : Math.min(cacheTtl, EMPTY_RESULT_CACHE_TTL_SECONDS);
  const body = {
    query,
    photos,
    count: photos.length,
    pagination: buildPagination(pagination, query.page),
    meta: {
      source: upstreamUrl,
      cached: false,
      cacheTtlSeconds: ttl,
      fetchedAt: new Date().toISOString(),
    },
  };

  if (cache) {
    const cached = new Response(JSON.stringify(body), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': `public, max-age=${ttl}`,
      },
    });
    const write = cache.put(cacheKey, cached);
    if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(write);
    else await write;
  }

  return { body, status: 200, cacheStatus: 'MISS', cacheTtl: ttl };
}
