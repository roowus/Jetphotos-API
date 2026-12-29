/**
 * Worker entry point.
 *
 * Self-host it with `npm start` (wrangler dev). See README.md for why running
 * this on your own machine matters.
 */

import { handleRequest } from './router.js';

export default {
  /**
   * @param {Request} request
   * @param {object} env
   * @param {ExecutionContext} ctx
   */
  async fetch(request, env, ctx) {
    const response = await handleRequest(request, { env: env ?? {}, ctx: ctx ?? null });

    if (request.method === 'HEAD') {
      return new Response(null, { status: response.status, headers: response.headers });
    }

    return response;
  },
};
