/**
 * Routing and the worker's request lifecycle.
 *
 * `handleRequest` takes its dependencies as an argument instead of reaching for
 * globals, which is what lets the tests drive the whole HTTP surface without a
 * mocking library.
 */

import { DEMO_HTML } from './demo.js';
import { CORS_HEADERS, ApiError, errorResponse, json } from './http.js';
import { sampleResponse } from './sample.js';
import { search } from './search.js';

/** Paths that return a search. `/` is kept as an alias so old clients still work. */
const SEARCH_PATHS = new Set(['/', '/search']);

export function healthBody(env = {}) {
  const parsed = Number.parseInt(String(env.CACHE_TTL_SECONDS ?? ''), 10);
  return {
    ok: true,
    name: 'jetphotos-api',
    version: '3.0.0',
    upstream: 'https://www.jetphotos.com/search',
    cacheTtlSeconds: Number.isFinite(parsed) && parsed > 0 ? parsed : 21600,
    docs: 'https://github.com/roowus/Jetphotos-API#readme',
  };
}

/**
 * @param {Request} request
 * @param {object} [deps]
 * @param {object} [deps.env] Worker bindings.
 * @param {ExecutionContext|null} [deps.ctx]
 * @param {typeof fetch} [deps.fetchImpl]
 * @param {Cache|null} [deps.cache]
 * @returns {Promise<Response>}
 */
export async function handleRequest(request, deps = {}) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return errorResponse(
      new ApiError('METHOD_NOT_ALLOWED', `${request.method} is not allowed. Use GET.`)
    );
  }

  try {
    return await route(request, deps);
  } catch (error) {
    return errorResponse(error);
  }
}

async function route(request, deps) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';

  if (path === '/health') {
    return json(healthBody(deps.env));
  }

  if (path === '/demo') {
    return new Response(DEMO_HTML, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        ...CORS_HEADERS,
        'Cache-Control': 'public, max-age=300',
      },
    });
  }

  if (path === '/sample') {
    return json(sampleResponse(), {
      headers: { 'X-Cache': 'BYPASS', 'Cache-Control': 'public, max-age=3600' },
    });
  }

  if (!SEARCH_PATHS.has(path)) {
    throw new ApiError('NOT_FOUND', `No route for ${url.pathname}.`, {
      hint: 'Available endpoints: GET /health, GET /search (alias GET /), GET /demo, GET /sample.',
    });
  }

  const { body, status, cacheStatus, cacheTtl } = await search(url, deps);

  return json(body, {
    status,
    headers: {
      'X-Cache': cacheStatus,
      'X-Cache-Ttl': String(cacheTtl),
      'Cache-Control': `public, max-age=${cacheTtl}`,
    },
  });
}
