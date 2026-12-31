# Configuration

There are no secrets to set. Everything is in `wrangler.toml`.

## `CACHE_TTL_SECONDS`

How long a successful search stays cached, in seconds. Default `21600` (6 hours).

```toml
[vars]
CACHE_TTL_SECONDS = "900"
```

Empty result sets are always capped at 300 seconds regardless of this value, so a typo does not
stick for hours.

If the value is missing or not a positive number, the default is used. `/health` reports whichever
value is in effect, so you can check it after a change.

## Other wrangler.toml fields

| Field                | Notes                                                                         |
| -------------------- | ----------------------------------------------------------------------------- |
| `name`               | Worker name. It is also the first label of the `workers.dev` hostname.        |
| `main`               | Entry point. `src/index.js`.                                                  |
| `compatibility_date` | Pins the workerd behaviour. Leave it unless you know why you are changing it. |
| `workers_dev`        | Set to `false` if you only want custom routes.                                |

## On a Cloudflare Pages deployment

`wrangler pages deploy` ignores `wrangler.toml`, so `CACHE_TTL_SECONDS` does not reach a Pages
project. The value in `src/config.js` applies instead, which is the same 21600, and `/health`
reports what is in effect. To change it for Pages, set the variable in the dashboard under the
project's Settings, Environment variables.

## Bindings

None. The cache uses the built-in Cache API, so there is no KV namespace, D1 database or R2 bucket
to create. Cloning and running is the whole setup.

If you want the cache to survive a restart across several machines, that is not supported today.
The Cache API is per-deployment.

## Upstream settings

These live in `src/config.js` and are not read from the environment:

| Constant              | Value                              | Notes                                                                                       |
| --------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------- |
| `UPSTREAM_SEARCH_URL` | `https://www.jetphotos.com/search` | The legacy `showphotos.php` path also still answers, but ignores more filters.              |
| `UPSTREAM_PER_PAGE`   | `30`                               | JetPhotos serves 30 photos per page. It is not configurable.                                |
| `CACHE_KEY_VERSION`   | `v4`                               | Bump it when the parser or parameter mapping changes, so old cached answers are not reused. |
| `UPSTREAM_HEADERS`    |                                    | Browser-like headers. Requests without them get a 403.                                      |

`CACHE_KEY_VERSION` matters more than it looks. The cache is keyed partly by this string, so after a
parser fix, bumping it is what stops six-hour-old broken responses from being served.
