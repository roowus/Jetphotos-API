/**
 * Small helpers for building the JSON responses this API returns.
 *
 * Errors all share one shape so clients only have to handle one thing:
 *
 *   { "error": { "code": "BAD_REQUEST", "message": "...", "hint": "..." } }
 */

export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Expose-Headers': 'X-Cache, X-Cache-Ttl',
};

/** Error codes clients can branch on. */
export const ERROR_CODES = {
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  METHOD_NOT_ALLOWED: 405,
  UPSTREAM_BLOCKED: 502,
  UPSTREAM_RATE_LIMITED: 503,
  UPSTREAM_ERROR: 502,
  PARSE_FAILED: 502,
  INTERNAL: 500,
};

/**
 * An error that carries an HTTP status and a stable code, so route handlers can
 * just throw and let the router turn it into a response.
 */
export class ApiError extends Error {
  constructor(code, message, { hint, details, cause } = {}) {
    super(message, { cause });
    this.name = 'ApiError';
    this.code = code;
    this.status = ERROR_CODES[code] ?? 500;
    this.hint = hint;
    this.details = details;
  }
}

export function json(data, { status = 200, headers = {} } = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
      ...headers,
    },
  });
}

export function errorResponse(error, { headers = {} } = {}) {
  const isApiError = error instanceof ApiError;
  const code = isApiError ? error.code : 'INTERNAL';
  const status = isApiError ? error.status : 500;

  const body = {
    error: {
      code,
      message: isApiError ? error.message : 'Unexpected error while handling the request.',
    },
  };

  if (isApiError && error.hint) body.error.hint = error.hint;
  if (isApiError && error.details !== undefined) body.error.details = error.details;

  return json(body, { status, headers });
}

/** Case-insensitive check for the anti-bot pages Cloudflare serves on a block. */
export function looksLikeBlockPage(html) {
  const sample = String(html ?? '')
    .slice(0, 8000)
    .toLowerCase();
  return (
    sample.includes('sorry, you have been blocked') ||
    sample.includes('cf-browser-verification') ||
    sample.includes('just a moment...') ||
    sample.includes('attention required! | cloudflare') ||
    sample.includes('cdn-cgi/challenge-platform')
  );
}

/** JetPhotos answers with a bare "Rate limit exceeded" body when it throttles us. */
export function looksLikeRateLimited(body) {
  return /rate limit exceeded/i.test(String(body ?? '').slice(0, 200));
}

export function truncate(text, max) {
  const value = String(text ?? '');
  return value.length > max ? `${value.slice(0, max)}...` : value;
}
