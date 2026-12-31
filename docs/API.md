# API reference

Base URL is wherever you run it. Locally that is `http://127.0.0.1:8787`.

Responses are JSON, except `/demo` (HTML), `/robots.txt` (plain text) and `/sitemap.xml` (XML).
CORS is open. `GET` and `HEAD` are allowed, `OPTIONS` answers a CORS preflight with a 204, and
everything else gets a 405.

## `GET /health`

```json
{
  "ok": true,
  "name": "jetphotos-api",
  "version": "3.0.0",
  "upstream": "https://www.jetphotos.com/search",
  "cacheTtlSeconds": 21600,
  "docs": "https://github.com/roowus/Jetphotos-API#readme"
}
```

Useful for a container health check or an uptime monitor.

## `GET /demo`

An HTML page that calls `/search` from the browser and renders the photos. Handy for checking a
deployment works without writing any client code, and for showing someone what the API returns.

It reads `keywords`, `sort`, `aircraft`, `airline`, `manufacturer`, `serial`, `min-width`,
`min-height`, `category`, `genre`, `hot` and `sample`, so `/demo?keywords=N787BA&sort=most-viewed`
opens with the search already run. It does not read `q`, `page`, `width` or `height`, and ignores
them. `?sample=1` renders `/sample` instead. It serves no data of its
own and does not touch JetPhotos, so it still loads when the upstream is blocking.

When a search fails, the page offers the bundled sample results rather than leaving a dead end.

## `GET /sample`

Twelve real photos captured from a search, in the same envelope `/search` returns. No JetPhotos
request is made, so this works on a deployment that JetPhotos is blocking, which is every
Cloudflare Workers deployment.

```json
{
  "query": { "keywords": "", "page": 1, "sortOrder": 4, "sort": "Views (highest)" },
  "photos": [],
  "count": 12,
  "pagination": {
    "page": 1,
    "perPage": 30,
    "pageCount": 1,
    "hasNextPage": false,
    "hasPreviousPage": false
  },
  "meta": {
    "sample": true,
    "cached": false,
    "cacheTtlSeconds": 0,
    "fetchedAt": "2026-12-28T00:00:00.000Z",
    "source": "bundled sample, not a live JetPhotos request"
  }
}
```

`meta.sample` is `true` and `meta.source` says so as well, so a client cannot mistake this for a
live search. The data is fixed, from `src/sample.js`, and does not respond to query parameters.

## `GET /search`

`GET /` does the same thing. Query parameters only.

### Parameters

| Name           | Type            | Default | Notes                                                                           |
| -------------- | --------------- | ------- | ------------------------------------------------------------------------------- |
| `keywords`     | string          | empty   | Free text, up to 200 characters. An empty value returns the most recent photos. |
| `q`            | string          |         | Alias for `keywords`.                                                           |
| `page`         | integer         | `1`     | 1 to 100000. 30 photos per page.                                                |
| `sort`         | integer or name | `0`     | See the sort table below.                                                       |
| `aircraft`     | string          |         | Exact aircraft name, for example `Boeing 787-9 Dreamliner`.                     |
| `airline`      | string          |         | Exact airline name, for example `Delta Air Lines`.                              |
| `min-width`    | integer         |         | Minimum image width in pixels, 1 to 20000.                                      |
| `min-height`   | integer         |         | Minimum image height in pixels, 1 to 20000.                                     |
| `width`        | integer         |         | Old name for `min-width`. Still works.                                          |
| `height`       | integer         |         | Old name for `min-height`. Still works.                                         |
| `category`     | integer         |         | JetPhotos category id.                                                          |
| `genre`        | integer or name |         | `1` or `civilian`, `2` or `military`.                                           |
| `serial`       | string          |         | Manufacturer serial number.                                                     |
| `manufacturer` | string          |         | Manufacturer name, for example `Boeing`.                                        |
| `hot`          | boolean         |         | `true` to return only photos JetPhotos marks as hot.                            |

Filters combine with AND. `aircraft=Airbus A320&keywords=Boeing` returns nothing, because no photo
is both.

### Sort values

| `sort`                | Upstream `sort-order` | Meaning                   |
| --------------------- | --------------------- | ------------------------- |
| `newest` or `0`       | 0                     | Added (newest)            |
| `oldest` or `1`       | 1                     | Added (oldest)            |
| `taken-newest` or `2` | 2                     | Photo taken date (newest) |
| `taken-oldest` or `3` | 3                     | Photo taken date (oldest) |
| `most-viewed` or `4`  | 4                     | Views (highest)           |
| `least-viewed` or `5` | 5                     | Views (lowest)            |

### Parameters that no longer work

These were in version 2. JetPhotos dropped the filters when it rebuilt its search, so passing them
returns HTTP 400 with an explanation instead of a wrong result.

`country`, `location`, `airport`, `year`, `photographer`, `photographer-id`, `date-from`,
`date-to`, `accepted-since`, `keywords-type`, `keywords-contain`

If you were using `keywords-type=registration`, plain `keywords` covers it: a registration search
works the same way.

### Response

```json
{
  "query": {
    "keywords": "N787BA",
    "page": 1,
    "sortOrder": 4,
    "sort": "Views (highest)"
  },
  "photos": [],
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

`query` echoes what was applied, including the resolved sort. `keywords`, `page`, `sortOrder` and
`sort` are always present. The rest appear only when you set the matching filter: `aircraft`,
`airline`, `minWidth`, `minHeight` (from `min-width`, `min-height` or the old `width`, `height`),
`category`, `genre` together with `genreLabel`, `serial`, `manufacturer` and `hot`.

`count` is the number of photos on this page, not the total. `pagination.pageCount` is the total
number of pages.

`pagination.pageCount` comes from a payload embedded in the page. If JetPhotos changes that
payload, `pageCount` and `hasNextPage` come back as `null`. `perPage` falls back to `30` and `page`
to the page you requested, so those two are never `null`. Everything else keeps working.

`meta.source` is the upstream URL, useful when a result looks wrong.

### Photo object

| Field             | Type    | Notes                                                                    |
| ----------------- | ------- | ------------------------------------------------------------------------ |
| `photoId`         | string  | JetPhotos photo id                                                       |
| `photoPageUrl`    | string  | The photo's page on JetPhotos                                            |
| `thumbnailUrl`    | string  | 400px wide JPEG                                                          |
| `imageUrl`        | string  | Full size JPEG, same file at `/full/` instead of `/400/`                 |
| `registration`    | string  | Tail number, for example `N38950`                                        |
| `registrationUrl` | string  |                                                                          |
| `aircraftType`    | string  | For example `Boeing 787-9 Dreamliner`                                    |
| `aircraftUrl`     | string  |                                                                          |
| `airline`         | string  |                                                                          |
| `airlineUrl`      | string  |                                                                          |
| `location`        | string  | Airport or "Inflight", sometimes with a region                           |
| `locationUrl`     | string  |                                                                          |
| `photoDate`       | string  | `YYYY-MM-DD`. JetPhotos prints `2004-00-00` when it has no month or day. |
| `acceptedDate`    | string  | `YYYY-MM-DD`. This was `uploadedDate` in version 2.                      |
| `photographer`    | string  |                                                                          |
| `photographerUrl` | string  |                                                                          |
| `serialNumber`    | string  | Manufacturer serial number                                               |
| `likes`           | integer |                                                                          |
| `comments`        | integer |                                                                          |
| `views`           | integer |                                                                          |

Any field JetPhotos did not return is `null`. Counts are integers, not the strings the site
prints, so `2,367,073` views arrives as `2367073`.

`registration`, `aircraftType` and `airline` fall back to the image alt text if the info rows are
missing from the page. The URL fields stay `null` in that case.

### Errors

```json
{
  "error": {
    "code": "UPSTREAM_BLOCKED",
    "message": "JetPhotos returned a block page instead of results.",
    "hint": "JetPhotos blocked this host. Run the API on a home connection, or try a different VPS IP or region.",
    "details": "<!DOCTYPE html><html lang=\"en-US\"><head><title>Just a moment...</title>..."
  }
}
```

`code` and `message` are always present. `hint` and `details` are optional, so check for them
rather than assuming. `details` is extra context for debugging: the first 200 characters of the
upstream page on `UPSTREAM_BLOCKED` and `UPSTREAM_ERROR`, and the upstream URL on `PARSE_FAILED`.

| Code                    | Status | Meaning                                                                            |
| ----------------------- | ------ | ---------------------------------------------------------------------------------- |
| `BAD_REQUEST`           | 400    | Unknown parameter, a bad value, or a filter JetPhotos dropped                      |
| `NOT_FOUND`             | 404    | No such route                                                                      |
| `METHOD_NOT_ALLOWED`    | 405    | Anything other than `GET`, `HEAD` or `OPTIONS`                                     |
| `UPSTREAM_BLOCKED`      | 502    | Cloudflare served a block page                                                     |
| `UPSTREAM_RATE_LIMITED` | 503    | JetPhotos is throttling this host                                                  |
| `UPSTREAM_ERROR`        | 502    | Some other upstream failure                                                        |
| `PARSE_FAILED`          | 502    | The page came back, but no photo list was on it. Usually means the markup changed. |
| `INTERNAL`              | 500    | A bug                                                                              |

`PARSE_FAILED` is worth acting on. It means the request reached JetPhotos and the response was not
a results page, so the parser needs updating. Please open an issue with the URL you used.

### Headers

| Header          | Notes                                     |
| --------------- | ----------------------------------------- |
| `X-Cache`       | `HIT` or `MISS`. `/sample` sends `BYPASS` |
| `X-Cache-Ttl`   | Seconds this response is cached for       |
| `Cache-Control` | `public, max-age=<ttl>`                   |

### Caching

Successful searches are cached for 6 hours by default. An empty result set is cached for 5 minutes
so a typo does not stick around. The cache is per-deployment and lives in the Cloudflare Cache API,
so it is not shared between two people running their own copy.

Two identical requests with different parameter order hit the same cache entry, because the key is
built from the upstream URL after validation.
