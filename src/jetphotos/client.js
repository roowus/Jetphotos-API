/**
 * Talks to JetPhotos and classifies what comes back.
 *
 * JetPhotos sits behind Cloudflare, which is why this project exists at all:
 * a plain `curl` or bare `fetch` from most networks gets a 403, while the same
 * request through workerd usually goes through.
 */

import { UPSTREAM_HEADERS } from '../config.js';
import { ApiError, looksLikeBlockPage, looksLikeRateLimited, truncate } from '../http.js';

const BLOCKED_HINT =
  'JetPhotos blocked this host. Run the API on a home connection, or try a different VPS IP or region.';

/**
 * @param {string} url Upstream search URL.
 * @param {{ fetchImpl?: typeof fetch }} [options]
 * @returns {Promise<{ html: string }>}
 * @throws {ApiError} UPSTREAM_BLOCKED | UPSTREAM_RATE_LIMITED | UPSTREAM_ERROR
 */
export async function fetchSearchPage(url, { fetchImpl = fetch } = {}) {
  let response;
  try {
    response = await fetchImpl(url, { headers: UPSTREAM_HEADERS, redirect: 'follow' });
  } catch (cause) {
    throw new ApiError('UPSTREAM_ERROR', 'Could not reach JetPhotos.', {
      hint: 'Check that this host has network access to www.jetphotos.com.',
      cause,
    });
  }

  const html = await response.text();

  if (looksLikeRateLimited(html)) {
    throw new ApiError('UPSTREAM_RATE_LIMITED', 'JetPhotos is rate limiting this host.', {
      hint: 'Wait a minute and retry. Cached searches do not hit JetPhotos.',
    });
  }

  if (response.status === 403 || looksLikeBlockPage(html)) {
    throw new ApiError('UPSTREAM_BLOCKED', 'JetPhotos returned a block page instead of results.', {
      hint: BLOCKED_HINT,
      details: truncate(html, 200),
    });
  }

  if (!response.ok) {
    throw new ApiError(
      'UPSTREAM_ERROR',
      `JetPhotos returned ${response.status} ${response.statusText}.`,
      { details: truncate(html, 200) }
    );
  }

  return { html };
}
