<img src="assets/readme-hero.png" alt="The demo page: a search form, the request it builds, and a row of photo results showing registration, aircraft, airline, location, dates, serial number, photographer and counts" width="100%">

# <img src="assets/logo192.png" width="44" alt=""> JetPhotos API

An unofficial API for [JetPhotos](https://www.jetphotos.com) photo search. It returns JSON for
registration, aircraft, airline and location searches.

It runs on your own machine. There is no hosted service to sign up for and no API key.

```bash
git clone https://github.com/roowus/Jetphotos-API.git
cd Jetphotos-API
npm install
npm start
```

Then, in another terminal:

```bash
curl -s "http://127.0.0.1:8787/search?keywords=N787BA" | jq '{count, first: .photos[0].registration}'
```

```json
{ "count": 30, "first": "N787BA" }
```

## Live demo

[jetphotos.pages.dev/demo?sample=1](https://jetphotos.pages.dev/demo?sample=1)

That copy runs on Cloudflare Pages and can only show bundled sample data, for the reason in the
next section. It is still useful for seeing the response format and the viewer without installing
anything. Self-host for searches that actually run.

## Why you have to run it yourself

JetPhotos is behind Cloudflare, which blocks a plain `curl` or a bare `fetch` from most networks
with a 403. The same request sent through workerd usually works. That is the whole trick: this
project is a small worker that you run, so the request comes from your IP instead of a datacenter.

| Where you run it   | Usually works | Notes                                                                |
| ------------------ | ------------- | -------------------------------------------------------------------- |
| Your own computer  | yes           | Best results. Residential IPs are rarely blocked.                    |
| A VPS              | maybe         | Datacenter IPs get blocked fairly often. Test before you rely on it. |
| Cloudflare Workers | no            | Measured at 28 failures in 29 attempts. See below.                   |

The Workers row is measured, not assumed. A deployed worker reaches the internet fine
(`example.com` returns 200), but requests to `www.jetphotos.com` fail. Over 29 attempts: 18 came
back 403, 10 failed at the connection level, and one got through. That one was cached, so a hosted
copy can appear to work for a while and then stop. Treat the edge as unusable and self-host.

That is the whole reason this project exists as something you run yourself.

Caching is on by default (6 hours), so repeat searches do not hit JetPhotos again.

## Endpoints

| Endpoint      | What it does                                 |
| ------------- | -------------------------------------------- |
| `GET /health` | Service status and the configured cache TTL  |
| `GET /search` | Search photos. `GET /` is an alias.          |
| `GET /demo`   | A page that renders results in the browser   |
| `GET /sample` | Bundled sample results, no JetPhotos request |

### The demo page

`GET /demo` calls `/search` from the browser and renders the photos. Add `?sample=1` to render
bundled sample data instead:

```
http://127.0.0.1:8787/demo
http://127.0.0.1:8787/demo?sample=1
```

Self-hosted, the first URL works and shows live results. Deployed to Cloudflare, only the sample
URL works, because of the 403 above. The demo says which one you are looking at, and offers the
sample when a search fails, so a hosted deployment is still worth putting in front of someone.

Common parameters:

| Parameter    | Example           | Notes                                                                                        |
| ------------ | ----------------- | -------------------------------------------------------------------------------------------- |
| `keywords`   | `N787BA`          | Free text. Registration, aircraft, airline and photographer names all work. `q` is an alias. |
| `page`       | `2`               | 1-based. 30 photos per page.                                                                 |
| `sort`       | `most-viewed`     | Or `0` to `5`. See [docs/API.md](docs/API.md).                                               |
| `aircraft`   | `Airbus A320`     | Exact aircraft name                                                                          |
| `airline`    | `Delta Air Lines` | Exact airline name                                                                           |
| `min-width`  | `1920`            | Minimum image width in pixels                                                                |
| `min-height` | `1080`            | Minimum image height in pixels                                                               |

Full list and the response schema: [docs/API.md](docs/API.md).

### A note on removed filters

JetPhotos rebuilt its search in late 2026. The `country`, `year` and `photographer` filters no
longer do anything upstream: they still return HTTP 200, but you get a generic "most recent"
listing instead of your results. This API returns a 400 for them with an explanation, because a
wrong answer is worse than an error.

## Response

```json
{
  "query": { "keywords": "N787BA", "page": 1, "sortOrder": 4, "sort": "Views (highest)" },
  "photos": [
    {
      "photoId": "11694759",
      "photoPageUrl": "https://www.jetphotos.com/photo/11694759",
      "thumbnailUrl": "https://cdn.jetphotos.com/400/6/1267744_1744316655.jpg",
      "imageUrl": "https://cdn.jetphotos.com/full/6/1267744_1744316655.jpg",
      "registration": "N38950",
      "registrationUrl": "https://www.jetphotos.com/registration/N38950",
      "aircraftType": "Boeing 787-9 Dreamliner",
      "aircraftUrl": "https://www.jetphotos.com/aircraft/Boeing%20787-9%20Dreamliner",
      "airline": "United Airlines",
      "airlineUrl": "https://www.jetphotos.com/airline/United%20Airlines",
      "location": "Inflight, USA - California",
      "locationUrl": "https://www.jetphotos.com/airport/Inflight",
      "photoDate": "2025-02-08",
      "acceptedDate": "2025-05-03",
      "photographer": "epilot787",
      "photographerUrl": "https://www.jetphotos.com/photographer/291328/photos",
      "serialNumber": "36401",
      "likes": 558,
      "comments": 62,
      "views": 2367073
    }
  ],
  "count": 30,
  "pagination": {
    "page": 1,
    "perPage": 30,
    "pageCount": 11,
    "hasNextPage": true,
    "hasPreviousPage": false
  },
  "meta": {
    "source": "https://www.jetphotos.com/search?q=N787BA&page=1&sort-order=4",
    "cached": false,
    "cacheTtlSeconds": 21600,
    "fetchedAt": "2026-12-28T17:22:10.512Z"
  }
}
```

A field JetPhotos did not give us is `null`, never `"N/A"`. CORS is open, so you can call this from
a browser.

## Known limitations

Worth knowing before you build on this.

**Fields can be `null`.** `registration` is missing on roughly 1 in 30 photos, and `serialNumber`
on a similar share. That is JetPhotos not having the data, not a parsing failure. Check for `null`
rather than assuming a string.

**No per-client rate limiting.** The only throttle is the upstream cache. One instance shared
between many people will get rate limited by JetPhotos. Run your own copy.

**The cache is per-deployment.** It uses the Cloudflare Cache API, so it lives with the worker and
is not shared between two people running their own copy.

**The demo page's JavaScript has no automated test.** The offline suite covers the API, and the
demo is verified by rendering it in a browser. A regression there would not fail CI. Adding
Playwright to CI would close that gap.

**Removed filters return 400, not empty results.** `country`, `year`, `photographer`,
`keywords-type` and `keywords-contain` are rejected because JetPhotos silently ignores them. See
[the note above](#a-note-on-removed-filters).

**`pagination.pageCount` can be `null`.** It comes from a payload embedded in the page. If
JetPhotos changes that payload, `pageCount` and `hasNextPage` go `null`, `perPage` falls back to 30
and `page` to the page you requested, and everything else keeps working.

## Upgrading

The cache key includes a version string, so a parser or parameter change needs
`CACHE_KEY_VERSION` in `src/config.js` bumped before deploying. Without the bump, a deployment
serves answers cached by the old code for up to 6 hours, which is exactly how the December 2026
markup change went unnoticed for weeks.

Version 3 is a breaking change from version 2. See [CHANGELOG.md](CHANGELOG.md) for the response
shape changes, or [docs/API.md](docs/API.md) for the current one.

## Testing

```bash
npm test          # offline, runs in workerd against captured pages
npm run test:live # against a running API and the real site
npm run lint
```

The offline suite parses real pages captured in `test/fixtures/`, so it catches markup changes
without touching the network. When JetPhotos changes the page, refresh the fixtures and fix what
the tests report:

```bash
npm run fixture:refresh
npm test
```

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Docs

- [docs/API.md](docs/API.md) for every parameter, the response schema, and error codes
- [docs/SELF-HOSTING.md](docs/SELF-HOSTING.md) for a VPS, a tunnel, or pm2
- [docs/CONFIGURATION.md](docs/CONFIGURATION.md) for the cache TTL and bindings
- [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) for 403s, empty results and stale data

## Project layout

```
src/index.js              worker entry
src/router.js             routes and error handling
src/search.js             cache, fetch, parse, respond
src/http.js               JSON and error helpers
src/demo.js               the /demo page
src/sample.js             bundled sample results for /sample
src/jetphotos/client.js   upstream fetch and failure classification
src/jetphotos/params.js   query parameters to JetPhotos parameters
src/jetphotos/parse.js    HTML to photo objects
_worker.js                Cloudflare Pages entry, re-exports src/index.js
assets/                   the brand mark and every derived icon
test/                     vitest suite, runs inside workerd
```

Both deploy targets run the same code. `src/index.js` is the Worker entry, `_worker.js` is the
Pages entry, and they share the router. Pick whichever hostname you prefer.

## Notes

Not affiliated with JetPhotos. Caching is enabled, so please do not hammer it. Check their terms
before you use this for anything heavy.

MIT licensed.
