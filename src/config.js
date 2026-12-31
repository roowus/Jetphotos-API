/**
 * Tunable defaults for the API. Only the cache TTL can be overridden per-deployment,
 * through `CACHE_TTL_SECONDS` in `[vars]` in wrangler.toml (see docs/CONFIGURATION.md).
 * Everything else here is a fixed constant and is not read from the environment.
 */

/** Upstream JetPhotos search endpoint. The old showphotos.php path is legacy. */
export const UPSTREAM_SEARCH_URL = 'https://www.jetphotos.com/search';

/** Public site root, used to turn upstream relative hrefs into absolute URLs. */
export const UPSTREAM_ORIGIN = 'https://www.jetphotos.com';

/**
 * Thumbnails come back from the CDN at 400px wide. Swapping the size segment is
 * how JetPhotos exposes the full resolution file, verified against the CDN.
 */
export const THUMBNAIL_SIZE_SEGMENT = '/400/';
export const FULL_SIZE_SEGMENT = '/full/';

/** JetPhotos serves 30 photos per results page. */
export const UPSTREAM_PER_PAGE = 30;

/** Cache successful searches for 6 hours by default. */
export const DEFAULT_CACHE_TTL_SECONDS = 21600;

/** Empty result sets are cached briefly, so a typo does not stick around all day. */
export const EMPTY_RESULT_CACHE_TTL_SECONDS = 300;

/** Browser-like headers. Plain curl and bare fetch get 403 from Cloudflare. */
export const UPSTREAM_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept:
    'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  Referer: 'https://www.jetphotos.com/',
};

/** Bump when the parser or param mapping changes so stale cache entries expire. */
export const CACHE_KEY_VERSION = 'v4';

/**
 * Sort values accepted by the upstream `sort-order` query parameter. Labels are
 * the ones JetPhotos prints in its own sort dropdown.
 */
export const SORT_ORDERS = new Map([
  [0, 'Added (newest)'],
  [1, 'Added (oldest)'],
  [2, 'Photo taken date (newest)'],
  [3, 'Photo taken date (oldest)'],
  [4, 'Views (highest)'],
  [5, 'Views (lowest)'],
]);

/** Genre filter values offered by the upstream search page. */
export const GENRES = new Map([
  [1, 'Civilian only'],
  [2, 'Military only'],
]);
