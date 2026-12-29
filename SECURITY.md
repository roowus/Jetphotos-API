# Security

## Reporting

Open a private security advisory on GitHub, or email the address on the repository owner's
profile. Please do not open a public issue for anything exploitable.

## Scope

This project is a read-only proxy. It takes query parameters, builds a URL, fetches one
JetPhotos page, and returns JSON. Things worth reporting:

- Any way to make the worker fetch a host other than `www.jetphotos.com`.
- Injection into the upstream URL or into the JSON response.
- A way to bypass the query parameter validation and reach the upstream with unexpected input.

## Secrets

There are none. No API keys, no tokens, no account is required to run this. `wrangler login` keeps
its credentials outside the repository, in `~/.wrangler`.

`.gitignore` covers `.dev.vars` and `.env`, and only `.dev.vars.example` is tracked. CI fails if a
local env file is ever tracked, so a mistake here gets caught before it reaches a branch.

## Things that are not vulnerabilities

- **No authentication.** The API is public by design and read-only.
- **Open CORS.** `Access-Control-Allow-Origin: *` is intentional.
- **Rate limiting.** There is no per-client limit. The upstream cache is the only throttle,
  which is why the docs ask you to self-host rather than share one instance widely.
- **Upstream blocking.** Cloudflare blocking your IP is a hosting problem, not a bug.
- **The demo page.** It renders only what `/search` and `/sample` return, builds every node with
  `textContent`, and contains no `innerHTML`. There is no stored state and no user input that
  reaches the DOM unescaped.
