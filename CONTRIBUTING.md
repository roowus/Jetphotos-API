# Contributing

## Setup

```bash
npm ci
npm test
```

The test suite runs inside workerd, not Node. That is deliberate: the parser uses `HTMLRewriter`
and the search endpoint uses the Cache API, and neither exists in Node. Running the tests anywhere
else would mean testing something other than what ships.

## Checks

```bash
npm run format:check
npm run lint
npm test
```

CI runs all three, plus a check that the worker boots.

## Tests

Two kinds of fixtures, and the split matters.

`test/fixtures/photo-blocks.html` holds a few photo blocks copied verbatim out of a captured page.
It is small, it does not change on its own, and the exact-value assertions live here.

`test/fixtures/search-*.html` are whole pages captured from JetPhotos. They change every time
someone refreshes them, so assertions against them stay structural: 30 photos parsed, no `"N/A"`
values, image URLs point at `/full/`.

### When JetPhotos changes the page

```bash
npm run fixture:refresh
npm test
```

The refresh overwrites the captured pages, which will break the structural assertions if anything
about the page changed. Fix `src/jetphotos/parse.js` until `npm test` passes.

If the new markup needs a case the existing blocks do not cover, add a block to
`photo-blocks.html` and assert the exact values you expect.

Then bump `CACHE_KEY_VERSION` in `src/config.js`. Without that, deployments keep serving answers
cached by the old parser for up to 6 hours.

### Against the live site

```bash
npm start          # terminal 1
npm run test:live  # terminal 2
```

This one reaches the real JetPhotos, so it catches things the offline suite cannot: a blocked IP,
and a markup change on the live page before anyone has refreshed the fixtures. It needs a network
connection and it can be rate limited, so it is not part of `npm test`.

## Adding a parameter

1. Add it to `KNOWN_PARAMS` and map it in `src/jetphotos/params.js`.
2. Confirm upstream actually honours it. Pass it to
   `https://www.jetphotos.com/search` and check the `criteria` object in the page's Next.js payload
   for your parameter. A parameter JetPhotos ignores still returns HTTP 200 with a generic listing,
   which is exactly the trap this project already fell into once.
3. Add a test in `test/params.test.js`. If JetPhotos ignores the parameter, add it to
   `REMOVED_PARAMS` instead, so it fails loudly.
4. Update `docs/API.md`.

## Adding a field to the photo object

1. Add it to `EMPTY_PHOTO` in `src/jetphotos/parse.js` so it is `null` when absent.
2. Map the row label in `ROW_FIELDS`, and add a link pattern in `FIELD_LINK_PATTERNS` if the value
   sits in a link.
3. Add a block to `test/fixtures/photo-blocks.html` covering it and assert the exact value.
4. Update the photo table in `docs/API.md` and `CHANGELOG.md`.

## Style

Prettier and ESLint decide formatting. Do not use em dashes in prose. Keep comments about why
something is the way it is, not what the line does.

## Pull requests

Fill in the template. If the response shape changed, update `docs/API.md` and `CHANGELOG.md` in the
same pull request.
