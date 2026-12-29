/**
 * Translates this API's query parameters into the ones JetPhotos actually
 * honours, and rejects the ones it quietly ignores.
 *
 * JetPhotos rebuilt its search in late 2026 and moved it from
 * `/showphotos.php` to `/search`. Along the way several old filters stopped
 * doing anything: passing them still returns HTTP 200, but the results are just
 * a generic "most recent" listing. Silently returning unrelated photos is worse
 * than failing, so those parameters are rejected here with an explanation.
 */

import { ApiError } from '../http.js';
import { GENRES, SORT_ORDERS, UPSTREAM_ORIGIN, UPSTREAM_SEARCH_URL } from '../config.js';

/** Friendly sort names mapped onto upstream `sort-order` values. */
const SORT_ALIASES = new Map([
  ['newest', 0],
  ['oldest', 1],
  ['taken-newest', 2],
  ['taken-oldest', 3],
  ['most-viewed', 4],
  ['least-viewed', 5],
]);

const GENRE_ALIASES = new Map([
  ['civilian', 1],
  ['military', 2],
]);

/**
 * Filters that JetPhotos no longer applies. Kept as a named list so the error
 * message can say exactly why a request was refused.
 */
const REMOVED_PARAMS = new Map([
  ['country', 'the location filter was dropped in the 2026 redesign'],
  ['location', 'the location filter was dropped in the 2026 redesign'],
  ['airport', 'the location filter was dropped in the 2026 redesign'],
  ['year', 'the photo-year filter was dropped in the 2026 redesign'],
  ['photographer', 'the photographer filter was dropped in the 2026 redesign'],
  ['photographer-id', 'the photographer filter was dropped in the 2026 redesign'],
  ['date-from', 'the date-range filters were dropped in the 2026 redesign'],
  ['date-to', 'the date-range filters were dropped in the 2026 redesign'],
  ['accepted-since', 'the date-range filters were dropped in the 2026 redesign'],
  ['keywords-type', 'keyword scoping was dropped; use `keywords` for a free-text search'],
  ['keywords-contain', 'keyword matching modes were dropped; `keywords` is a contains match'],
]);

/** Parameters this API accepts. Anything else is a typo worth reporting. */
const KNOWN_PARAMS = [
  'keywords',
  'q',
  'page',
  'sort',
  'aircraft',
  'airline',
  'min-width',
  'min-height',
  'width',
  'height',
  'category',
  'genre',
  'serial',
  'manufacturer',
  'hot',
];

function badRequest(message, { hint, details } = {}) {
  return new ApiError('BAD_REQUEST', message, { hint, details });
}

function readInt(raw, { name, min, max, hint }) {
  if (raw === null || raw.trim() === '') {
    throw badRequest(`\`${name}\` must be a number.`, { hint });
  }
  if (!/^-?\d+$/.test(raw.trim())) {
    throw badRequest(`\`${name}\` must be a whole number, got "${raw}".`, { hint });
  }
  const value = Number.parseInt(raw, 10);
  if (value < min || value > max) {
    throw badRequest(`\`${name}\` must be between ${min} and ${max}, got ${value}.`, { hint });
  }
  return value;
}

function readString(raw, { name, maxLength = 200 }) {
  const value = raw.trim();
  if (value.length > maxLength) {
    throw badRequest(`\`${name}\` is limited to ${maxLength} characters.`);
  }
  return value;
}

function readBool(raw, { name }) {
  const value = raw.trim().toLowerCase();
  if (['true', '1', 'yes'].includes(value)) return true;
  if (['false', '0', 'no'].includes(value)) return false;
  throw badRequest(`\`${name}\` must be true or false, got "${raw}".`);
}

function readSort(raw) {
  const value = raw.trim().toLowerCase();
  if (SORT_ALIASES.has(value)) return SORT_ALIASES.get(value);
  return readInt(raw, {
    name: 'sort',
    min: 0,
    max: 5,
    hint: `Use 0-5 or one of: ${[...SORT_ALIASES.keys()].join(', ')}.`,
  });
}

function readGenre(raw) {
  const value = raw.trim().toLowerCase();
  if (GENRE_ALIASES.has(value)) return GENRE_ALIASES.get(value);
  return readInt(raw, {
    name: 'genre',
    min: 1,
    max: 2,
    hint: 'Use 1 (civilian) or 2 (military), or the words civilian/military.',
  });
}

/**
 * Turns the incoming request's query string into an upstream JetPhotos URL.
 *
 * @param {URLSearchParams} searchParams
 * @returns {{ url: string, query: Record<string, unknown> }}
 * @throws {ApiError} BAD_REQUEST when a parameter is unknown, malformed, or one
 *   of the filters JetPhotos no longer applies.
 */
export function buildSearchUrl(searchParams) {
  for (const name of searchParams.keys()) {
    if (REMOVED_PARAMS.has(name)) {
      throw badRequest(`\`${name}\` is no longer supported: ${REMOVED_PARAMS.get(name)}.`, {
        hint: 'See docs/API.md for the parameters JetPhotos still honours.',
      });
    }
    if (!KNOWN_PARAMS.includes(name)) {
      throw badRequest(`Unknown parameter \`${name}\`.`, {
        hint: `Supported parameters: ${KNOWN_PARAMS.join(', ')}.`,
      });
    }
  }

  const keywords = searchParams.get('keywords') ?? searchParams.get('q') ?? '';
  const page = searchParams.has('page')
    ? readInt(searchParams.get('page'), { name: 'page', min: 1, max: 100000 })
    : 1;

  const query = { keywords: readString(keywords, { name: 'keywords' }), page };

  const sortRaw = searchParams.get('sort');
  query.sortOrder = sortRaw === null ? 0 : readSort(sortRaw);
  query.sort = SORT_ORDERS.get(query.sortOrder);

  const aircraft = searchParams.get('aircraft');
  if (aircraft !== null) query.aircraft = readString(aircraft, { name: 'aircraft' });

  const airline = searchParams.get('airline');
  if (airline !== null) query.airline = readString(airline, { name: 'airline' });

  // `width`/`height` were the v2 names. They always meant "minimum", so the
  // clearer `min-width`/`min-height` are canonical and the old ones still work.
  const minWidth = searchParams.get('min-width') ?? searchParams.get('width');
  if (minWidth !== null) {
    query.minWidth = readInt(minWidth, { name: 'min-width', min: 1, max: 20000 });
  }

  const minHeight = searchParams.get('min-height') ?? searchParams.get('height');
  if (minHeight !== null) {
    query.minHeight = readInt(minHeight, { name: 'min-height', min: 1, max: 20000 });
  }

  const category = searchParams.get('category');
  if (category !== null) {
    query.category = readInt(category, { name: 'category', min: 0, max: 999 });
  }

  const genre = searchParams.get('genre');
  if (genre !== null) {
    query.genre = readGenre(genre);
    query.genreLabel = GENRES.get(query.genre);
  }

  const serial = searchParams.get('serial');
  if (serial !== null) query.serial = readString(serial, { name: 'serial' });

  const manufacturer = searchParams.get('manufacturer');
  if (manufacturer !== null)
    query.manufacturer = readString(manufacturer, { name: 'manufacturer' });

  const hot = searchParams.get('hot');
  if (hot !== null) query.hot = readBool(hot, { name: 'hot' });

  return { url: toUpstreamUrl(query), query };
}

/**
 * Builds the upstream URL. Exported separately so the mapping can be asserted
 * without going through validation.
 */
export function toUpstreamUrl(
  query,
  { base = UPSTREAM_SEARCH_URL, origin = UPSTREAM_ORIGIN } = {}
) {
  const upstream = new URL(base, origin);
  upstream.searchParams.set('q', query.keywords ?? '');
  upstream.searchParams.set('page', String(query.page ?? 1));
  upstream.searchParams.set('sort-order', String(query.sortOrder ?? 0));

  if (query.aircraft) upstream.searchParams.set('aircraft', query.aircraft);
  if (query.airline) upstream.searchParams.set('airline', query.airline);
  if (query.minWidth !== undefined) upstream.searchParams.set('width', String(query.minWidth));
  if (query.minHeight !== undefined) upstream.searchParams.set('height', String(query.minHeight));
  if (query.category !== undefined) upstream.searchParams.set('category', String(query.category));
  if (query.genre !== undefined) upstream.searchParams.set('genre', String(query.genre));
  if (query.serial) upstream.searchParams.set('cn', query.serial);
  if (query.manufacturer) upstream.searchParams.set('manu', query.manufacturer);
  if (query.hot === true) upstream.searchParams.set('hot', 'true');

  return upstream.toString();
}

export const SUPPORTED_PARAMS = KNOWN_PARAMS;
export const UNSUPPORTED_PARAMS = [...REMOVED_PARAMS.keys()];
