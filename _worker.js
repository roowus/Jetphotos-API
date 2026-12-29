/**
 * Cloudflare Pages entry point.
 *
 * Pages advanced mode runs a `_worker.js` in the output directory and bundles
 * it, so this only has to hand every request to the same router the Worker
 * entry uses. All behaviour lives in src/, and this file is deployed as a copy
 * alongside it by scripts/deploy-pages.mjs.
 *
 * A Pages project serves `<project-name>.pages.dev` with no account subdomain
 * in the URL, which is the only reason to prefer it over a Worker here. The
 * runtime and the JetPhotos block are identical either way.
 */

export { default } from './src/index.js';
