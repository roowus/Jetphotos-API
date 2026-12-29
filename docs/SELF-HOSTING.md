# Self-hosting

The API runs wherever workerd runs. Your own computer gives the best results, because JetPhotos
blocks a lot of datacenter traffic.

## Local, with a public URL

```bash
npm install
npm start
```

That binds to `0.0.0.0:8787`, so other machines on your network can reach it too. For a public URL
without opening a port, use a tunnel:

```bash
# terminal 1
npm start

# terminal 2
cloudflared tunnel --url http://127.0.0.1:8787
```

Use the `https://something.trycloudflare.com` URL it prints. That URL changes each time you restart
the tunnel.

To keep it running in the background:

```bash
npm install -g pm2
pm2 start npm --name jetphotos-api -- start
pm2 save
```

## A VPS

```bash
sudo apt update
sudo apt install -y git nodejs npm
git clone https://github.com/roowus/Jetphotos-API.git
cd Jetphotos-API
npm ci
npm start
```

Check it from the VPS before you wire anything up:

```bash
curl -s "http://127.0.0.1:8787/search?keywords=N787BA" | jq '.count, .error'
```

If you get `UPSTREAM_BLOCKED`, that VPS IP is blocked. Try another provider or region. Running it
at home is usually easier than hunting for an IP that works.

### Behind nginx

```nginx
server {
    listen 80;
    server_name jetphotos-api.example.com;

    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

```bash
sudo certbot --nginx -d jetphotos-api.example.com
```

### With pm2

```bash
sudo npm i -g pm2
pm2 start npm --name jetphotos-api -- start
pm2 save
pm2 startup
```

## A hostname you own, on a VPS

This is the only setup that gives you both a clean URL and working searches without running
anything at home. Your DNS provider stays your DNS provider, and Cloudflare is not involved.

1. Point a name at the VPS. At your registrar or DNS host, add:

   | Type | Name        | Value         |
   | ---- | ----------- | ------------- |
   | A    | `jetphotos` | your VPS IPv4 |

   With a domain on Porkbun, that is Porkbun's DNS tab for the domain, then Add Record.

2. On the VPS, install and start the API as above, bound to `0.0.0.0:8787`.

3. Terminate TLS in front of it. Caddy is the least work, since it fetches and renews the
   certificate on its own:

   ```
   # /etc/caddy/Caddyfile
   jetphotos.example.com {
       reverse_proxy 127.0.0.1:8787
   }
   ```

   ```bash
   sudo apt install -y caddy
   sudo systemctl reload caddy
   ```

   With nginx instead, use the proxy block above and `sudo certbot --nginx -d jetphotos.example.com`.

4. Check it:

   ```bash
   curl -s "https://jetphotos.example.com/search?keywords=N787BA" | jq '.count, .error'
   ```

   If that returns photos, you have a public API. If it returns `UPSTREAM_BLOCKED`, the VPS IP is
   blocked and you need a different provider or region.

## Cloudflare Pages

This is the shortest URL available on Cloudflare, because a Pages project name is the whole
hostname. There is no account subdomain in it.

```bash
npm run deploy:pages
```

```bash
curl -s "https://jetphotos.pages.dev/health"
```

Pages serves a Worker from a `_worker.js` in the deployed directory, and bundles it along with
whatever it imports. `scripts/deploy-pages.mjs` stages `_worker.js` and `src/` into `.pages/` and
uploads that, so the deployed copy is the same code the Worker runs. Set `PAGES_PROJECT` to use a
different project name.

Run it locally with the same staging:

```bash
npm run dev:pages   # http://127.0.0.1:8788
```

One caveat: `wrangler pages deploy` ignores `wrangler.toml`, so the `[vars]` there do not reach the
Pages project. `CACHE_TTL_SECONDS` falls back to the value in `src/config.js`, which is the same
21600, and `/health` reports what is actually in effect. To change it for Pages, set the variable
in the dashboard under the project's Settings, Environment variables. Adding
`pages_build_output_dir` to `wrangler.toml` would make Pages read the file, but it also makes
wrangler treat the whole project as Pages-only, which breaks `npm run deploy` for Workers.

## Cloudflare Workers

The alternative deploy target, for `*.workers.dev`.

```bash
npm run deploy
```

```bash
curl -s "https://jetphotos.<your-subdomain>.workers.dev/health"
curl -s "https://jetphotos.<your-subdomain>.workers.dev/search?keywords=N787BA"
```

The hostname is `<worker name>.<account subdomain>.workers.dev`. The worker name is `jetphotos`,
set by `name` in `wrangler.toml`. The account subdomain is chosen once per Cloudflare account, in
the dashboard under Workers and Pages, and it applies to every worker you deploy. Pick something
you are happy with there and every project gets a readable URL.

If your token can see more than one account, `wrangler deploy` needs to be told which one:

```bash
CLOUDFLARE_ACCOUNT_ID=<account id> npm run deploy
```

`npx wrangler whoami` lists the accounts and their ids.

`/health`, `/demo` and `/sample` will work. `/search` will return `UPSTREAM_BLOCKED` almost every
time, and this is not a configuration problem you can fix.

Measured from a deployed worker:

| Request from the edge                  | Result                                |
| -------------------------------------- | ------------------------------------- |
| `https://example.com/`                 | 200, so outbound fetch works          |
| `https://www.jetphotos.com/`           | 403, Cloudflare block page            |
| `https://www.jetphotos.com/search?...` | 403, same block page                  |
| 29 search requests                     | 18 × 403, 10 × connection error, 1 ok |

The worker can reach the internet. JetPhotos answers Cloudflare's own edge addresses with a 403.
No header, no proxy setting, and no plan change gets around that.

The single success is worth knowing about. It was cached for 6 hours by this project's own cache,
so a hosted copy can look like it works and then stop when the cache expires. That is a worse
failure mode than being blocked outright, and it is why the edge row in the README says no.

### If you still want a hosted demo

Deploy it anyway and point people at the sample:

```
https://jetphotos.<your-subdomain>.workers.dev/demo?sample=1
```

That renders twelve real captured photos from the bundled sample, so the page is demonstrable
without a working upstream. The page labels it clearly and does not pretend to be a live search.
`/demo` on its own will show the block error and offer the sample as a button.

### Temporary deploys

To try it without a Cloudflare account:

```bash
npx wrangler deploy --temporary
```

This creates a throwaway account and prints a `workers.dev` URL. It expires, and the CLI prints a
claim link if you want to keep it.

### A custom hostname on a Worker

You can serve the Worker on a hostname you own instead of `*.workers.dev`:

```toml
workers_dev = false

[[routes]]
pattern = "jetphotos.example.com"
custom_domain = true
```

Two things to know before you plan around this.

The domain has to be a zone in your Cloudflare account, which means pointing its nameservers at
Cloudflare. If your DNS is somewhere else, that is a migration, not a record change.

A CNAME from another provider to `<worker>.<subdomain>.workers.dev` does not work. The certificate
on that hostname is issued for `workers.dev`, so your own name fails TLS validation.

And it does not fix search. The hostname is not what JetPhotos blocks, the edge address is, so a
Worker on your own domain still only serves the bundled sample. If a working public API is the
goal, the VPS setup above is the one that delivers it.

## Docker

There is no Dockerfile. workerd runs as a normal process and a Node image with `npm ci && npm
start` is enough, so a container adds little. If you want one anyway, the only requirement is that
the process listens on a port and can reach `www.jetphotos.com`.
