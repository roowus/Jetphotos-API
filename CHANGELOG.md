# Changelog

## 3.0.0

Version 3 exists because JetPhotos rebuilt its search page in December 2026. The old parser read
CSS class names that no longer exist, so every field except the photo id came back as `"N/A"`, for
every search. The site also moved off `/showphotos.php` and stopped honouring several filters.

### Fixed

- The parser reads the new page. Rows are matched by their label text and values are taken from the
  link whose href fits the field, so Tailwind class churn does not break it again.
- Photos with an `/info/` "full info" link in the registration row now get the right
  `registrationUrl`. The old code took the first link in the row, which pointed at the wrong page.
- View, like and comment counts keep their thousands separators, so `2,367,073` is no longer read
  as `2`.
- The accepted date is read from `Accepted:`, which replaced `Uploaded:`.
- The badges block on some photos reuses the stats row's CSS class and used to blank out the
  counts. It is ignored now.
- HTML entities are decoded. `HTMLRewriter` returns raw text and raw attribute values, so airport
  names arrived as `Nagoya Chubu Centrair Int&#x27;l` and links kept their `&amp;`. This affected
  every text field and every `*Url` field, on any value containing an apostrophe or ampersand.
- A photo with no registration returns `null` instead of the literal string `"full info"`. On those
  photos the registration row is an empty screen-reader span followed by that text.
- `PARSE_FAILED` is returned when a page parses to zero photos and has no results container. This
  is the failure that went unnoticed for weeks: photos were found, nothing was readable, and the
  response still looked like a successful empty search.

### Changed

- Response shape. `count` is the number of photos on the page, `pagination` is new, and `meta` no
  longer carries `free` and `mode`.
- Counts are integers. They used to be strings.
- `uploadedDate` is now `acceptedDate`, matching what JetPhotos calls it.
- Missing fields are `null`. They used to be the string `"N/A"`.
- `aircraftType` gained `aircraftUrl`. Every value that has a page on JetPhotos now has a matching
  `*Url` field.
- `width` and `height` are now `min-width` and `min-height`, since that is what they always meant.
  The old names still work.
- `sort` accepts names such as `most-viewed` as well as `0` to `5`.
- `country`, `year`, `photographer`, `keywords-type` and `keywords-contain` return 400. JetPhotos
  ignores them, and returning a generic listing looked like a working search.
- The upstream endpoint is `https://www.jetphotos.com/search`, not `/showphotos.php`.
- Errors are `{ "error": { "code", "message", "hint" } }` instead of a bare `error` string.
- The worker is named `jetphotos`, so a deployed URL reads `jetphotos.<subdomain>.workers.dev`
  instead of `jetphotos-api.<subdomain>.workers.dev`.

### Added

- `GET /demo`, a page that renders search results in the browser, with `?sample=1` for the bundled
  sample.
- `GET /sample`, twelve captured photos in the normal response envelope, so a deployment that
  JetPhotos is blocking still has something to show. Marked `meta.sample: true`.
- `npm run test:live` recognises a `workers.dev` or `pages.dev` host and treats a blocked search as
  the expected result there, instead of reporting it as a failure. The photo checks are skipped,
  since only `/sample` can return photos on the edge.
- `serialNumber`, `photoPageUrl` and the `*Url` fields for airline, aircraft, location and
  photographer.
- `pagination` with `page`, `perPage`, `pageCount`, `hasNextPage` and `hasPreviousPage`.
- `GET /health` reports the version and the cache TTL in effect.
- An offline test suite that runs inside workerd against captured pages, so a markup change fails
  CI instead of production.
- `npm run fixture:refresh` to re-capture those pages.
- `npm run deploy:pages` and `npm run dev:pages` deploy the same code to Cloudflare Pages, which
  serves it at `<project>.pages.dev` with no account subdomain in the URL. The Worker and Pages
  entries share one router.
- CI, ESLint, Prettier, and the docs in `docs/`.
- A CI check that fails if a `.dev.vars` or `.env` file is ever tracked.

### Removed

- The `jetphotos-api-v1.0.0` tarball and its extracted copy. They were release artifacts from
  version 1 and git history already has them.
- The `worker.js` file at the repo root, split into `src/`.

## 2.0.0

- Free self-hosted runtime through wrangler, no paid proxy.
- Documented why a plain `curl` gets a 403 while workerd usually does not.

## 1.0.0

- Initial release. A worker for Cloudflare Workers edge deploy.
