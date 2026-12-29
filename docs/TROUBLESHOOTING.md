# Troubleshooting

## `UPSTREAM_BLOCKED`, or a 403 in the logs

Cloudflare has blocked the IP this is running from.

1. Run it on your home connection instead of a VPS.
2. On a VPS, try a different provider or region. There is no list of IPs that work, so testing is
   the only way to know.
3. On Cloudflare Workers, stop trying. The edge fails 28 times in 29 and there is no fix.

The cache does not help here. Only a successful fetch gets cached.

### Is it definitely the IP?

Worth ruling out the other two causes before moving hosts.

- A bare `curl` gets a 403 even on a network where the API works. That is normal and is why this
  project uses workerd. Only judge by what the API returns.
- If the response is `UPSTREAM_ERROR` rather than `UPSTREAM_BLOCKED`, the request failed for some
  other reason. Check that the host can reach `www.jetphotos.com` at all.

## The deployed worker returns `UPSTREAM_BLOCKED`

Expected, and not fixable. A worker on Cloudflare's edge can fetch other sites but gets a 403 from
JetPhotos, because JetPhotos blocks Cloudflare's own address ranges. See
[docs/SELF-HOSTING.md](SELF-HOSTING.md) for the measurements.

Point people at `/demo?sample=1` instead, which renders bundled sample data and says so.

## A deployed worker worked once and then stopped

Expected. The edge gets through occasionally, and when it does this project caches the result for 6
hours. So `/search` can return photos for a while and then go back to `UPSTREAM_BLOCKED`. Do not
read that as the deployment being fine.

## `UPSTREAM_RATE_LIMITED`

JetPhotos answers with `Rate limit exceeded` when you ask too often. Wait a minute. Cached searches
do not reach JetPhotos at all, so repeated identical searches are free.

If you are hitting this with a handful of requests, something else on the same IP is probably
making a lot of requests.

## `PARSE_FAILED`

The request reached JetPhotos, but the response had no photo list in it. The markup changed.

```bash
npm run fixture:refresh
npm test
```

The failing tests point at what moved. Fix `src/jetphotos/parse.js` until they pass, then bump
`CACHE_KEY_VERSION` in `src/config.js` so cached answers from the old parser are dropped.

Please open an issue with the URL you used.

## `count: 0` when you expected results

Check `meta.source` and open it in a browser. If the browser shows results and the API does not,
that is a parser bug.

The usual cause is a filter that does not match anything. `aircraft` and `airline` are exact names,
so `aircraft=A320` finds nothing while `aircraft=Airbus A320` works. Filters also combine with AND.

## Photos come back with fields set to `null`

Only `registration`, `aircraftType` and `airline` have a fallback, which comes from the image alt
text. Everything else is `null` when the info rows are missing, which normally means the page
markup changed again. See `PARSE_FAILED` above.

## Stale results after a code change

The cache. Bump `CACHE_KEY_VERSION` in `src/config.js`, or wait out the TTL.

In `wrangler dev`, the local cache lives in `.wrangler/state`. Deleting that directory clears it.

## `npm start` works but `npm run deploy` does not

Expected. The code is the same and only the network path changes. Keep self-hosting.

## `npm test` fails to start

The suite runs inside workerd, so it needs the `wrangler` dev dependencies installed. Run `npm ci`
and try again. If it still fails, check that `wrangler.toml` still points `main` at a file that
exists.

## The worker starts but every request 500s

Check the wrangler log. A 500 with `INTERNAL` is a bug in this project, not an upstream problem, so
please open an issue with the stack trace.
