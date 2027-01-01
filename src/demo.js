/**
 * A one page viewer served at `/demo`.
 *
 * It is a plain HTML document that calls this same worker's `/search` endpoint
 * from the browser, so it works on any deployment without extra config. The
 * page holds no state and the worker does no templating: the client reads its
 * own query string and fills the form from it.
 *
 * Three things about the markup. The client script avoids inner template
 * literals so it stays readable inside this string. It builds every node with
 * `textContent`, so a photo field containing markup cannot inject anything. And
 * disclosure is done with native `details`/`summary`, which is keyboard and
 * screen reader accessible without any ARIA of its own.
 *
 * The type is doing the work: registrations, ICAO codes, dates and counts are
 * set in a monospace face because that is what they are, machine identifiers.
 * Everything you read as prose is sans. Icons come from the inline sprite at
 * the top of the body and are `aria-hidden` wherever adjacent text already says
 * the same thing.
 */

export const DEMO_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>JetPhotos API demo</title>
<meta name="description" content="Unofficial self-hosted JSON API for JetPhotos photo search.">
<link rel="canonical" href="https://jetphotos.pages.dev/demo" />
<meta name="robots" content="index, follow" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="JetPhotos API" />
<meta property="og:locale" content="en_US" />
<meta property="og:url" content="https://jetphotos.pages.dev/demo" />
<meta property="og:title" content="JetPhotos API demo" />
<meta property="og:description" content="Renders JetPhotos API search results as photo cards. The hosted copy shows bundled sample data, not live results." />
<meta property="og:image" content="https://jetphotos.roow.us/logo-social.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="JetPhotos API logo: an aeroplane icon beside the text Unofficial JSON API for JetPhotos photo search" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:url" content="https://jetphotos.pages.dev/demo" />
<meta name="twitter:title" content="JetPhotos API demo" />
<meta name="twitter:description" content="Renders JetPhotos API search results as photo cards. The hosted copy shows bundled sample data, not live results." />
<meta name="twitter:image" content="https://jetphotos.roow.us/logo-social.png" />
<meta name="twitter:image:alt" content="JetPhotos API logo: an aeroplane icon beside the text Unofficial JSON API for JetPhotos photo search" />
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22 role=%22img%22 aria-label=%22JetPhotos API%22%3E %3Ctitle%3EJetPhotos API%3C/title%3E %3Cmask id=%22flaps%22%3E %3Crect width=%2232%22 height=%2232%22 fill=%22%23fff%22/%3E %3Cg fill=%22%23000%22%3E%3Cg transform=%22translate(23.75 18.75) rotate(-78.29) scale(0.5) translate(-20.35 -16.0)%22%3E%3Cpath d=%22M16.8 6.4h2.4c1.5 0 2.7 1.2 2.7 2.7v3.1c0 1.2.8 2 2 2.3v1c-1.2.3-2 1.1-2 2.3v3.1c0 1.5-1.2 2.7-2.7 2.7h-2.4v-2.6h1.2c.7 0 1.2-.5 1.2-1.2v-2.6c0-1.4.8-2.3 2-2.7-1.2-.4-2-1.3-2-2.7v-2.6c0-.7-.5-1.2-1.2-1.2h-1.2Z%22/%3E%3C/g%3E%3Cg transform=%22translate(8.25 18.75) rotate(78.29) scale(0.5) translate(-11.65 -16.0)%22%3E%3Cpath d=%22M15.2 6.4h-2.4c-1.5 0-2.7 1.2-2.7 2.7v3.1c0 1.2-.8 2-2 2.3v1c1.2.3 2 1.1 2 2.3v3.1c0 1.5 1.2 2.7 2.7 2.7h2.4v-2.6h-1.2c-.7 0-1.2-.5-1.2-1.2v-2.6c0-1.4-.8-2.3-2-2.71.2-.4 2-1.3 2-2.7v-2.6c0-.7.5-1.2 1.2-1.2h1.2Z%22/%3E%3C/g%3E%3C/g%3E %3C/mask%3E %3Crect width=%2232%22 height=%2232%22 rx=%227%22 fill=%22%231a56cf%22/%3E %3Cg transform=%22translate(0.6 -0.69) translate(16 16) rotate(38) scale(0.8) translate(-16 -16)%22%3E%3Cpath d=%22M16 2.9C17.4 2.9 18.1 4.1 18.1 5.9L18.1 12.4L29.3 19.6L29.3 21.5L18.2 19.2L17.9 25.4L22.4 26.9L22.4 28.4L16 27.4L9.6 28.4L9.6 26.9L14.1 25.4L13.8 19.2L2.7 21.5L2.7 19.6L13.9 12.4L13.9 5.9C13.9 4.1 14.6 2.9 16 2.9Z%22 fill=%22%23ffffff%22 mask=%22url(%23flaps)%22/%3E%3C/g%3E %3C/svg%3E">
<style>
  :root {
    color-scheme: light dark;

    --bg: #f5f6f8;
    --surface: #ffffff;
    --surface-sunk: #eceef2;
    --text: #14161a;
    --muted: #5a6069;
    --faint: #7b828d;
    --line: #e0e3e9;
    --line-strong: #cdd2da;
    --accent: #1a56cf;
    --accent-fg: #ffffff;
    --accent-soft: #eaf0fd;
    --danger: #ab2b1f;
    --notice-bg: #fdf4e4;
    --notice-line: #e9d4a9;
    --notice-fg: #6a3d00;
    --notice-accent: #b07d1a;

    --sans: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    --mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;

    --radius: 10px;
    --radius-sm: 7px;
    --gutter: clamp(1rem, 4vw, 2.5rem);
    --measure: 1220px;
  }

  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #0e1014;
      --surface: #16191f;
      --surface-sunk: #1e222a;
      --text: #e8ebf0;
      --muted: #9aa1ac;
      --faint: #7e8591;
      --line: #252932;
      --line-strong: #333945;
      --accent: #7aa7ff;
      --accent-fg: #0b0d11;
      --accent-soft: #1b2436;
      --danger: #ff9d90;
      --notice-bg: #241d10;
      --notice-line: #55431d;
      --notice-fg: #f0dcb2;
      --notice-accent: #c79a3d;
    }
  }

  *, *::before, *::after { box-sizing: border-box; }

  /* Flex column with a viewport minimum keeps the footer down on short pages.
     dvh rather than vh, because vh overshoots behind mobile browser chrome. */
  body {
    display: flex;
    flex-direction: column;
    min-height: 100vh;
    min-height: 100dvh;
    margin: 0;
    background: var(--bg);
    color: var(--text);
    font-family: var(--sans);
    font-size: 15px;
    line-height: 1.55;
    -webkit-font-smoothing: antialiased;
  }

  .wrap {
    width: 100%;
    max-width: var(--measure);
    margin: 0 auto;
    padding: 0 var(--gutter);
  }

  main { flex: 1 0 auto; }
  footer { flex: 0 0 auto; }

  .sr-only {
    position: absolute;
    width: 1px; height: 1px;
    padding: 0; margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .icon { display: block; flex: 0 0 auto; }

  /* ---------- masthead ---------- */

  .masthead {
    border-bottom: 1px solid var(--line);
    background: var(--surface);
  }
  .masthead .wrap {
    display: flex;
    align-items: center;
    gap: .8rem;
    padding-top: 1.4rem;
    padding-bottom: 1.4rem;
  }
  .mark { flex: 0 0 auto; width: 32px; height: 32px; }
  .mark svg { display: block; width: 100%; height: 100%; }
  h1 {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 650;
    letter-spacing: -0.01em;
    text-wrap: balance;
  }
  .sub { margin: .1rem 0 0; font-size: .82rem; color: var(--muted); }
  .sub code { font-family: var(--mono); font-size: .95em; color: var(--text); }

  /* ---------- form ---------- */

  .console {
    margin: 1.6rem 0 0;
    padding: .9rem;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: .65rem;
  }
  .field { display: flex; flex-direction: column; gap: .3rem; min-width: 0; }
  .field.grow { flex: 1 1 15rem; }
  .field.w-sm { flex: 1 1 6rem; }
  .field.w-md { flex: 1 1 9rem; }

  .field label {
    font-size: .66rem;
    font-weight: 600;
    letter-spacing: .09em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .field input,
  .field select {
    width: 100%;
    min-height: 38px;
    padding: .4rem .55rem;
    font: inherit;
    font-size: .88rem;
    color: var(--text);
    background: var(--bg);
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-sm);
  }
  .field input::placeholder { color: var(--muted); }
  .field input[type="number"] { font-family: var(--mono); font-size: .82rem; }
  .field .help { font-size: .72rem; color: var(--muted); }
  .field.check {
    flex: 0 0 auto;
    flex-direction: row;
    align-items: center;
    gap: .45rem;
    padding-bottom: .5rem;
  }
  .field.check input { width: 16px; height: 16px; min-height: 0; accent-color: var(--accent); }
  .field.check label {
    font-size: .82rem;
    font-weight: 500;
    letter-spacing: 0;
    text-transform: none;
    color: var(--text);
  }

  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: .4rem;
    min-height: 38px;
    padding: .4rem .95rem;
    font: inherit;
    font-size: .88rem;
    font-weight: 600;
    border-radius: var(--radius-sm);
    border: 1px solid transparent;
    cursor: pointer;
    white-space: nowrap;
  }
  .btn-primary { background: var(--accent); border-color: var(--accent); color: var(--accent-fg); }
  .btn-ghost {
    background: var(--surface);
    border-color: var(--line-strong);
    color: var(--text);
    font-weight: 500;
  }
  .btn:disabled { opacity: .45; cursor: default; }
  .btn .icon { width: 15px; height: 15px; }

  :where(input, select, button, a, summary):focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  /* ---------- disclosure ---------- */

  details.panel {
    margin-top: .8rem;
    border-top: 1px solid var(--line);
  }
  details.panel > summary {
    display: flex;
    align-items: center;
    gap: .45rem;
    padding: .7rem 0 .2rem;
    font-size: .8rem;
    font-weight: 600;
    color: var(--text);
    cursor: pointer;
    list-style: none;
  }
  details.panel > summary::-webkit-details-marker { display: none; }
  details.panel > summary .icon { width: 15px; height: 15px; color: var(--faint); }
  details.panel > summary .chev { margin-left: auto; transition: transform .15s ease; }
  details.panel[open] > summary .chev { transform: rotate(180deg); }
  .badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 1.25rem;
    height: 1.25rem;
    padding: 0 .35rem;
    font-family: var(--mono);
    font-size: .68rem;
    font-weight: 600;
    color: var(--accent-fg);
    background: var(--accent);
    border-radius: 999px;
  }
  .badge[hidden] { display: none; }

  .filters {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: .7rem;
    padding: .5rem 0 .2rem;
  }
  .filters .field.check { padding-bottom: 0; }

  /* ---------- request builder ---------- */

  .builder {
    margin: 1rem 0 0;
    padding: .8rem .9rem;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
  }
  .builder-head {
    display: flex;
    align-items: center;
    gap: .5rem;
    margin-bottom: .55rem;
  }
  .builder-head h2 {
    margin: 0;
    font-size: .66rem;
    font-weight: 600;
    letter-spacing: .09em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .builder-head .btn { min-height: 30px; padding: .2rem .6rem; font-size: .76rem; margin-left: auto; }
  .builder-head .btn .icon { width: 13px; height: 13px; }

  .request {
    display: flex;
    align-items: flex-start;
    gap: .5rem;
    padding: .55rem .65rem;
    background: var(--surface-sunk);
    border-radius: var(--radius-sm);
    font-family: var(--mono);
    font-size: .78rem;
    line-height: 1.5;
  }
  .request .verb { flex: 0 0 auto; font-weight: 700; color: var(--accent); }
  .request .url { min-width: 0; color: var(--text); }
  /* Each parameter is an inline-block so it wraps as a unit. Without this a
     narrow screen splits "min-width" across two lines. */
  .request .q { display: inline-block; overflow-wrap: anywhere; }
  .request .key { color: var(--muted); }
  .request .val { color: var(--text); font-weight: 600; }

  .applied { margin: .6rem 0 0; border-collapse: collapse; width: 100%; font-size: .78rem; }
  .applied th, .applied td {
    text-align: left;
    padding: .3rem .5rem .3rem 0;
    border-bottom: 1px solid var(--line);
    vertical-align: top;
  }
  .applied th {
    font-size: .64rem;
    font-weight: 600;
    letter-spacing: .09em;
    text-transform: uppercase;
    color: var(--muted);
    white-space: nowrap;
  }
  .applied td { font-family: var(--mono); }
  .applied td.name { color: var(--text); }
  .applied td.value { color: var(--muted); word-break: break-all; }
  .applied td.type { color: var(--muted); white-space: nowrap; }
  .applied tr:last-child td { border-bottom: 0; }
  .applied .none { font-family: var(--sans); color: var(--muted); }
  .upstream { margin: .55rem 0 0; font-size: .74rem; color: var(--muted); word-break: break-all; }
  .upstream code { font-family: var(--mono); color: var(--muted); }

  /* ---------- readout ---------- */

  .readout { margin: 1.25rem 0 .9rem; font-size: .85rem; color: var(--muted); }
  #status { display: flex; flex-wrap: wrap; align-items: baseline; gap: .3rem .45rem; }
  #status .count {
    font-family: var(--mono);
    font-size: .82rem;
    font-variant-numeric: tabular-nums;
    color: var(--text);
  }
  #status .sep { color: var(--muted); }
  #status.error { color: var(--danger); }
  #status .hint { flex: 1 1 100%; margin-top: .15rem; font-size: .82rem; color: var(--muted); }
  #sample-button { margin-bottom: .9rem; }
  #sample-button[hidden] { display: none; }

  /* ---------- notice ---------- */

  .notice {
    display: flex;
    gap: .7rem;
    margin: 0 0 1.1rem;
    padding: .8rem .9rem;
    background: var(--notice-bg);
    border: 1px solid var(--notice-line);
    border-left: 3px solid var(--notice-accent);
    border-radius: var(--radius-sm);
    color: var(--notice-fg);
    font-size: .84rem;
  }
  .notice[hidden] { display: none; }
  .notice .icon { width: 16px; height: 16px; margin-top: .15rem; }
  .notice p { margin: 0; }
  .notice strong { font-weight: 650; }
  .notice a { color: inherit; text-underline-offset: 2px; }

  /* ---------- results ---------- */

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(272px, 1fr));
    gap: 1rem;
  }

  .card {
    display: flex;
    flex-direction: column;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    overflow: hidden;
  }

  .shot {
    display: block;
    aspect-ratio: 16 / 9;
    background: var(--surface-sunk);
    overflow: hidden;
  }
  .shot img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .shot-empty { display: grid; place-items: center; width: 100%; height: 100%; color: var(--faint); }
  .shot-empty .icon { width: 24px; height: 24px; }

  .card-body { display: flex; flex-direction: column; gap: .2rem; padding: .7rem .8rem .75rem; }

  .reg {
    font-family: var(--mono);
    font-size: 1.02rem;
    font-weight: 600;
    letter-spacing: .01em;
    line-height: 1.3;
  }
  .reg a { color: inherit; text-decoration: none; }
  .reg a:hover { color: var(--accent); text-decoration: underline; text-underline-offset: 2px; }

  .line {
    display: flex;
    align-items: center;
    gap: .35rem;
    min-width: 0;
    font-size: .82rem;
  }
  .line .icon { width: 13px; height: 13px; color: var(--faint); }
  .line span {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .line.primary { color: var(--text); }
  .line.secondary { color: var(--muted); }
  .line.meta { font-size: .76rem; color: var(--muted); }
  .line.meta .value { font-family: var(--mono); font-variant-numeric: tabular-nums; }
  .missing { color: var(--muted); font-style: italic; }

  .card-foot {
    display: flex;
    flex-direction: column;
    gap: .3rem;
    margin-top: auto;
    padding: .55rem .8rem .7rem;
    border-top: 1px solid var(--line);
  }
  .stats {
    display: flex;
    flex-wrap: wrap;
    gap: .1rem .75rem;
    font-family: var(--mono);
    font-size: .74rem;
    font-variant-numeric: tabular-nums;
    color: var(--muted);
  }
  .stat { display: inline-flex; align-items: center; gap: .25rem; }
  .stat .icon { width: 13px; height: 13px; color: var(--faint); }

  /* Per-card field disclosure, so truncated values have a non-hover path. */
  .fields { border-top: 1px solid var(--line); }
  .fields > summary {
    display: flex;
    align-items: center;
    gap: .35rem;
    padding: .5rem .8rem;
    font-size: .74rem;
    font-weight: 600;
    color: var(--muted);
    cursor: pointer;
    list-style: none;
  }
  .fields > summary::-webkit-details-marker { display: none; }
  .fields > summary .icon { width: 13px; height: 13px; color: var(--faint); }
  .fields > summary .chev { margin-left: auto; transition: transform .15s ease; }
  .fields[open] > summary .chev { transform: rotate(180deg); }
  .fields dl { margin: 0; padding: 0 .8rem .7rem; }
  /* Stacked rather than side by side: a card is about 270px wide, and long
     values such as image URLs have nowhere to go in a narrow second column. */
  .fields .pair {
    padding: .3rem 0;
    border-top: 1px solid var(--line);
    font-size: .74rem;
  }
  .fields .pair:first-child { border-top: 0; }
  .fields .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: .5rem;
  }
  .fields dt { font-family: var(--mono); color: var(--muted); }
  .fields dd {
    margin: .1rem 0 0;
    font-family: var(--mono);
    color: var(--text);
    overflow-wrap: anywhere;
  }
  .fields dd.null { color: var(--muted); font-style: italic; }
  .fields .type {
    flex: 0 0 auto;
    font-family: var(--sans);
    font-size: .68rem;
    color: var(--muted);
    white-space: nowrap;
  }

  /* ---------- skeleton ---------- */

  .skeleton .shot { background: var(--surface-sunk); }
  .skeleton .bar { height: .62rem; border-radius: 3px; background: var(--surface-sunk); }
  .skeleton .bar.w-40 { width: 40%; }
  .skeleton .bar.w-70 { width: 70%; }
  .skeleton .bar.w-55 { width: 55%; }
  .skeleton .card-body { gap: .45rem; }

  /* ---------- empty ---------- */

  .empty {
    grid-column: 1 / -1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: .5rem;
    padding: 3.2rem 1rem;
    text-align: center;
    background: var(--surface);
    border: 1px dashed var(--line-strong);
    border-radius: var(--radius);
  }
  .empty .icon { width: 26px; height: 26px; color: var(--faint); }
  .empty h2 { margin: 0; font-size: .95rem; font-weight: 600; text-wrap: balance; }
  .empty p { margin: 0; max-width: 44ch; font-size: .83rem; color: var(--muted); text-wrap: pretty; }

  /* ---------- pager ---------- */

  .pager { display: flex; align-items: center; justify-content: center; gap: .5rem; margin: 1.5rem 0 1.5rem; }
  .pager[hidden] { display: none; }
  .pager .icon { width: 15px; height: 15px; }
  .pager .page {
    min-width: 8.5rem;
    text-align: center;
    font-family: var(--mono);
    font-size: .78rem;
    font-variant-numeric: tabular-nums;
    color: var(--muted);
  }

  /* ---------- schema ---------- */

  .schema { margin: 0 0 2.5rem; padding: 0 .9rem; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); }
  .schema > summary {
    display: flex;
    align-items: center;
    gap: .45rem;
    padding: .8rem 0;
    font-size: .82rem;
    font-weight: 600;
    cursor: pointer;
    list-style: none;
  }
  .schema > summary::-webkit-details-marker { display: none; }
  .schema > summary .icon { width: 15px; height: 15px; color: var(--faint); }
  .schema > summary .chev { margin-left: auto; transition: transform .15s ease; }
  .schema[open] > summary .chev { transform: rotate(180deg); }
  .schema table { width: 100%; border-collapse: collapse; font-size: .78rem; margin-bottom: .9rem; }
  .schema th, .schema td { text-align: left; padding: .35rem .6rem .35rem 0; border-bottom: 1px solid var(--line); vertical-align: top; }
  .schema th {
    font-size: .64rem;
    font-weight: 600;
    letter-spacing: .09em;
    text-transform: uppercase;
    color: var(--muted);
    white-space: nowrap;
  }
  .schema td.field { font-family: var(--mono); white-space: nowrap; }
  .schema td.kind { font-family: var(--mono); color: var(--accent); white-space: nowrap; }
  .schema td.what { color: var(--muted); }

  /* ---------- footer ---------- */

  footer { border-top: 1px solid var(--line); background: var(--surface); }
  footer .wrap {
    display: flex;
    flex-wrap: wrap;
    gap: .3rem 1rem;
    padding-top: 1.1rem;
    padding-bottom: 1.4rem;
    font-size: .8rem;
    color: var(--muted);
  }
  footer a { color: var(--accent); text-underline-offset: 2px; }
  footer .spacer { margin-left: auto; }

  @media (max-width: 640px) {
    .console { padding: .8rem; }
    .field.grow { flex-basis: 100%; }
    .btn-primary { flex: 1 1 100%; }
    .pager { gap: .4rem; }
    .pager .page { flex: 1 1 auto; min-width: 0; }
    footer .spacer { margin-left: 0; }
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      transition-duration: .01ms !important;
      animation-duration: .01ms !important;
      animation-iteration-count: 1 !important;
    }
  }
</style>
</head>
<body>

<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <defs>
    <symbol id="i-mark" viewBox="0 0 32 32">
      <mask id="mark-flaps"><rect width="32" height="32" fill="#fff"/>
    <g fill="#000"><g transform="translate(23.75 18.75) rotate(-78.29) scale(0.5) translate(-20.35 -16.0)"><path d="M16.8 6.4h2.4c1.5 0 2.7 1.2 2.7 2.7v3.1c0 1.2.8 2 2 2.3v1c-1.2.3-2 1.1-2 2.3v3.1c0 1.5-1.2 2.7-2.7 2.7h-2.4v-2.6h1.2c.7 0 1.2-.5 1.2-1.2v-2.6c0-1.4.8-2.3 2-2.7-1.2-.4-2-1.3-2-2.7v-2.6c0-.7-.5-1.2-1.2-1.2h-1.2Z"/></g><g transform="translate(8.25 18.75) rotate(78.29) scale(0.5) translate(-11.65 -16.0)"><path d="M15.2 6.4h-2.4c-1.5 0-2.7 1.2-2.7 2.7v3.1c0 1.2-.8 2-2 2.3v1c1.2.3 2 1.1 2 2.3v3.1c0 1.5 1.2 2.7 2.7 2.7h2.4v-2.6h-1.2c-.7 0-1.2-.5-1.2-1.2v-2.6c0-1.4-.8-2.3-2-2.71.2-.4 2-1.3 2-2.7v-2.6c0-.7.5-1.2 1.2-1.2h1.2Z"/></g></g></mask>
      <rect width="32" height="32" rx="7" fill="#1a56cf"/>
      <g transform="translate(0.6 -0.69) translate(16 16) rotate(38) scale(0.8) translate(-16 -16)"><path d="M16 2.9C17.4 2.9 18.1 4.1 18.1 5.9L18.1 12.4L29.3 19.6L29.3 21.5L18.2 19.2L17.9 25.4L22.4 26.9L22.4 28.4L16 27.4L9.6 28.4L9.6 26.9L14.1 25.4L13.8 19.2L2.7 21.5L2.7 19.6L13.9 12.4L13.9 5.9C13.9 4.1 14.6 2.9 16 2.9Z" fill="#ffffff" mask="url(#mark-flaps)"/></g>
    </symbol>
    <symbol id="i-search" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="10.8" cy="10.8" r="6.6"/><path d="m20 20-4.4-4.4"/>
    </symbol>
    <symbol id="i-filter" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3.5 5.5h17l-6.6 8.2v5.6l-3.8 1.9v-7.5Z"/>
    </symbol>
    <symbol id="i-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <path d="M2.2 12S6 5.6 12 5.6 21.8 12 21.8 12 18 18.4 12 18.4 2.2 12 2.2 12Z"/>
      <circle cx="12" cy="12" r="2.6"/>
    </symbol>
    <symbol id="i-star" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 3.6l2.6 5.5 5.9.8-4.3 4.1 1.1 5.9L12 17.1l-5.3 2.8 1.1-5.9-4.3-4.1 5.9-.8Z"/>
    </symbol>
    <symbol id="i-comment" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3.6" y="5" width="16.8" height="11.2" rx="2.4"/>
      <path d="M9.4 16.2v3.6l4.4-3.6"/>
    </symbol>
    <symbol id="i-pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 21.2s6.2-5.5 6.2-10.3a6.2 6.2 0 1 0-12.4 0C5.8 15.7 12 21.2 12 21.2Z"/>
      <circle cx="12" cy="10.7" r="2.3"/>
    </symbol>
    <symbol id="i-user" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="8.4" r="3.4"/><path d="M5.2 19.4a6.9 6.9 0 0 1 13.6 0"/>
    </symbol>
    <symbol id="i-building" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <path d="M4.5 20.5V5A1.5 1.5 0 0 1 6 3.5h6.5A1.5 1.5 0 0 1 14 5v15.5"/>
      <path d="M14 10h4a1.5 1.5 0 0 1 1.5 1.5v9"/><path d="M3 20.5h18"/>
      <path d="M7.5 7.5h3"/><path d="M7.5 11.5h3"/><path d="M7.5 15.5h3"/>
    </symbol>
    <symbol id="i-calendar" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3.5" y="5.5" width="17" height="15" rx="2.4"/>
      <path d="M3.5 10h17"/><path d="M8 3.6v3.6"/><path d="M16 3.6v3.6"/>
    </symbol>
    <symbol id="i-hash" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <path d="M9.6 4 7.6 20"/><path d="M16.4 4l-2 16"/><path d="M4.5 9h15.2"/><path d="M3.9 15h15.2"/>
    </symbol>
    <symbol id="i-camera" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3.5 8.5A1.5 1.5 0 0 1 5 7h2.3l1.2-2h6.9l1.2 2H19a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5Z"/>
      <circle cx="12" cy="12.8" r="3.1"/>
    </symbol>
    <symbol id="i-image" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3.4" y="5" width="17.2" height="14" rx="2.2"/>
      <circle cx="9" cy="10" r="1.6"/><path d="m4.6 17.6 4.3-4.3 3.1 3.1 3-3 4.5 4.5"/>
    </symbol>
    <symbol id="i-copy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <rect x="9" y="9" width="11.5" height="11.5" rx="2.2"/>
      <path d="M15 5.5H6a2 2 0 0 0-2 2V16"/>
    </symbol>
    <symbol id="i-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      <path d="m4.8 12.6 4.8 4.8L19.2 6.8"/>
    </symbol>
    <symbol id="i-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
      <path d="m6.5 9.5 5.5 5.5 5.5-5.5"/>
    </symbol>
    <symbol id="i-code" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="m8.5 8.5-4 3.5 4 3.5"/><path d="m15.5 8.5 4 3.5-4 3.5"/><path d="m13.4 5-2.8 14"/>
    </symbol>
    <symbol id="i-left" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
      <path d="M14.6 5.4 8 12l6.6 6.6"/>
    </symbol>
    <symbol id="i-right" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
      <path d="M9.4 5.4 16 12l-6.6 6.6"/>
    </symbol>
    <symbol id="i-info" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.4"/><path d="M12 7.9h.01"/>
    </symbol>
  </defs>
</svg>

<header class="masthead">
  <div class="wrap">
    <span class="mark" aria-hidden="true"><svg><use href="#i-mark"></use></svg></span>
    <div>
      <h1>JetPhotos API</h1>
      <p class="sub">
        Unofficial JSON API for JetPhotos photo search. This page calls <code>GET /search</code>
        and renders the response.
      </p>
    </div>
  </div>
</header>

<main class="wrap">
  <form class="console" id="search-form">
    <div class="row">
      <div class="field grow">
        <label for="keywords">Keywords</label>
        <input id="keywords" name="keywords" type="search" placeholder="N787BA, Boeing 747, Lufthansa" autocomplete="off" spellcheck="false">
      </div>
      <div class="field w-md">
        <label for="sort">Sort</label>
        <select id="sort" name="sort">
          <option value="newest">Added (newest)</option>
          <option value="oldest">Added (oldest)</option>
          <option value="taken-newest">Taken (newest)</option>
          <option value="taken-oldest">Taken (oldest)</option>
          <option value="most-viewed">Views (highest)</option>
          <option value="least-viewed">Views (lowest)</option>
        </select>
      </div>
      <button type="submit" class="btn btn-primary">
        <svg class="icon" aria-hidden="true" focusable="false"><use href="#i-search"></use></svg>
        Search
      </button>
    </div>

    <details class="panel" id="more-filters">
      <summary>
        <svg class="icon" aria-hidden="true" focusable="false"><use href="#i-filter"></use></svg>
        More filters
        <span class="badge" id="filter-count" hidden></span>
        <svg class="icon chev" aria-hidden="true" focusable="false"><use href="#i-chevron"></use></svg>
      </summary>
      <div class="filters">
        <div class="field">
          <label for="aircraft">Aircraft</label>
          <input id="aircraft" name="aircraft" type="text" placeholder="Airbus A320" autocomplete="off" spellcheck="false">
        </div>
        <div class="field">
          <label for="airline">Airline</label>
          <input id="airline" name="airline" type="text" placeholder="Delta Air Lines" autocomplete="off" spellcheck="false">
        </div>
        <div class="field">
          <label for="manufacturer">Manufacturer</label>
          <input id="manufacturer" name="manufacturer" type="text" placeholder="Boeing" autocomplete="off" spellcheck="false">
        </div>
        <div class="field">
          <label for="serial">Serial</label>
          <input id="serial" name="serial" type="text" placeholder="36401" autocomplete="off" spellcheck="false">
        </div>
        <div class="field">
          <label for="min-width">Min width</label>
          <input id="min-width" name="min-width" type="number" min="1" max="20000" step="1" placeholder="1920">
        </div>
        <div class="field">
          <label for="min-height">Min height</label>
          <input id="min-height" name="min-height" type="number" min="1" max="20000" step="1" placeholder="1080">
        </div>
        <div class="field">
          <label for="category">Category</label>
          <input id="category" name="category" type="number" min="0" max="999" step="1" placeholder="2" aria-describedby="category-help">
          <span class="help" id="category-help">JetPhotos category id</span>
        </div>
        <div class="field">
          <label for="genre">Genre</label>
          <select id="genre" name="genre">
            <option value="">Any</option>
            <option value="civilian">Civilian only</option>
            <option value="military">Military only</option>
          </select>
        </div>
        <div class="field check">
          <input id="hot" name="hot" type="checkbox">
          <label for="hot">Hot only</label>
        </div>
      </div>
    </details>
  </form>

  <section class="builder" aria-labelledby="builder-title">
    <div class="builder-head">
      <h2 id="builder-title">Request</h2>
      <button type="button" class="btn btn-ghost" id="copy-url">
        <svg class="icon" aria-hidden="true" focusable="false"><use href="#i-copy"></use></svg>
        <span id="copy-label">Copy URL</span>
      </button>
    </div>
    <div class="request">
      <span class="verb">GET</span>
      <span class="url" id="request-url"></span>
    </div>
    <table class="applied">
      <caption class="sr-only">Query parameters this request sends</caption>
      <thead>
        <tr><th scope="col">Parameter</th><th scope="col">Value</th><th scope="col">Type</th></tr>
      </thead>
      <tbody id="applied-body"></tbody>
    </table>
    <p class="upstream" id="upstream" hidden></p>
  </section>

  <div class="readout">
    <span id="status" role="status" aria-live="polite">Ready. Search a registration, or leave the box empty for the newest photos.</span>
  </div>

  <button type="button" id="sample-button" class="btn btn-ghost" hidden>Show sample results</button>

  <div id="notice" class="notice" hidden></div>

  <div id="grid" class="grid"></div>

  <nav id="pager" class="pager" hidden aria-label="Pagination">
    <button type="button" id="prev" class="btn btn-ghost">
      <svg class="icon" aria-hidden="true" focusable="false"><use href="#i-left"></use></svg>
      Previous
    </button>
    <span id="page-label" class="page"></span>
    <button type="button" id="next" class="btn btn-ghost">
      Next
      <svg class="icon" aria-hidden="true" focusable="false"><use href="#i-right"></use></svg>
    </button>
  </nav>

  <details class="schema">
    <summary>
      <svg class="icon" aria-hidden="true" focusable="false"><use href="#i-code"></use></svg>
      Response fields
      <span class="badge" id="field-count" hidden></span>
      <svg class="icon chev" aria-hidden="true" focusable="false"><use href="#i-chevron"></use></svg>
    </summary>
    <table>
      <caption class="sr-only">Every field in a photo object</caption>
      <thead>
        <tr><th scope="col">Field</th><th scope="col">Type</th><th scope="col">What it is</th></tr>
      </thead>
      <tbody id="schema-body"></tbody>
    </table>
  </details>
</main>

<footer>
  <div class="wrap">
    <span>Unofficial and not affiliated with JetPhotos. Results are cached for six hours.</span>
    <span class="spacer"><a href="https://github.com/roowus/Jetphotos-API">Run it yourself</a> for live searches.</span>
  </div>
</footer>

<script>
(function () {
  'use strict';

  var SVG = 'http://www.w3.org/2000/svg';

  /* Every photo field the API returns, with the type and a short description.
     This is the same list as docs/API.md, kept here so the page can document
     itself. */
  var FIELDS = [
    ['photoId', 'string', 'JetPhotos photo id'],
    ['photoPageUrl', 'string | null', 'The photo page on JetPhotos'],
    ['thumbnailUrl', 'string | null', '400px wide JPEG'],
    ['imageUrl', 'string | null', 'Full size JPEG'],
    ['registration', 'string | null', 'Tail number'],
    ['registrationUrl', 'string | null', 'Registration page'],
    ['aircraftType', 'string | null', 'Aircraft model'],
    ['aircraftUrl', 'string | null', 'Aircraft page'],
    ['airline', 'string | null', 'Operator'],
    ['airlineUrl', 'string | null', 'Airline page'],
    ['location', 'string | null', 'Airport, or Inflight'],
    ['locationUrl', 'string | null', 'Airport page'],
    ['photoDate', 'string | null', 'YYYY-MM-DD, the day it was taken'],
    ['acceptedDate', 'string | null', 'YYYY-MM-DD, the day it was accepted'],
    ['photographer', 'string | null', 'Who took it'],
    ['photographerUrl', 'string | null', 'Photographer page'],
    ['serialNumber', 'string | null', 'Manufacturer serial number'],
    ['likes', 'integer | null', ''],
    ['comments', 'integer | null', ''],
    ['views', 'integer | null', '']
  ];

  /* The public query parameters, their type, and which control supplies them. */
  var PARAMS = [
    ['keywords', 'string', 'keywords'],
    ['page', 'integer', null],
    ['sort', 'enum', 'sort'],
    ['aircraft', 'string', 'aircraft'],
    ['airline', 'string', 'airline'],
    ['manufacturer', 'string', 'manufacturer'],
    ['serial', 'string', 'serial'],
    ['min-width', 'integer', 'min-width'],
    ['min-height', 'integer', 'min-height'],
    ['category', 'integer', 'category'],
    ['genre', 'enum', 'genre'],
    ['hot', 'boolean', 'hot']
  ];

  var form = document.getElementById('search-form');
  var keywords = document.getElementById('keywords');
  var sort = document.getElementById('sort');
  var requestUrl = document.getElementById('request-url');
  var appliedBody = document.getElementById('applied-body');
  var upstream = document.getElementById('upstream');
  var filterCount = document.getElementById('filter-count');
  var fieldCount = document.getElementById('field-count');
  var schemaBody = document.getElementById('schema-body');
  var copyButton = document.getElementById('copy-url');
  var copyLabel = document.getElementById('copy-label');
  var statusEl = document.getElementById('status');
  var notice = document.getElementById('notice');
  var sampleButton = document.getElementById('sample-button');
  var grid = document.getElementById('grid');
  var pager = document.getElementById('pager');
  var pageLabel = document.getElementById('page-label');
  var prev = document.getElementById('prev');
  var next = document.getElementById('next');

  var page = 1;
  var copyTimer = null;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function icon(name, className) {
    var svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', className || 'icon');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    var use = document.createElementNS(SVG, 'use');
    use.setAttribute('href', '#i-' + name);
    svg.appendChild(use);
    return svg;
  }

  /* A labelled line with an icon. The icon is decorative because the value or
     the label beside it already says what it is. */
  function line(iconName, text, className, label) {
    var node = el('div', 'line ' + className);
    node.appendChild(icon(iconName));
    if (label) {
      node.appendChild(el('span', 'sr-only', label));
      node.appendChild(document.createTextNode(' '));
    }
    node.appendChild(el('span', null, text));
    return node;
  }

  function count(value) {
    return typeof value === 'number' ? value.toLocaleString('en-US') : String(value);
  }

  /* ---------- query builder ---------- */

  function readFilters() {
    var values = {};
    for (var i = 0; i < PARAMS.length; i += 1) {
      var control = PARAMS[i][2] ? document.getElementById(PARAMS[i][2]) : null;
      if (!control) continue;
      if (control.type === 'checkbox') {
        if (control.checked) values[PARAMS[i][0]] = 'true';
      } else if (control.value.trim() !== '') {
        values[PARAMS[i][0]] = control.value.trim();
      }
    }
    return values;
  }

  function buildQuery(values) {
    var params = new URLSearchParams();
    for (var i = 0; i < PARAMS.length; i += 1) {
      var name = PARAMS[i][0];
      if (values[name] !== undefined) params.set(name, values[name]);
    }
    params.set('page', String(page));
    return params;
  }

  function updateBuilder() {
    var values = readFilters();
    var params = buildQuery(values);
    var query = params.toString();

    requestUrl.replaceChildren();
    var pairs = [];
    params.forEach(function (value, key) {
      pairs.push({ key: key, value: value });
    });
    for (var i = 0; i < pairs.length; i += 1) {
      if (i > 0) requestUrl.appendChild(document.createTextNode('&'));
      var pair = el('span', 'q');
      pair.appendChild(el('span', 'key', pairs[i].key + '='));
      pair.appendChild(el('span', 'val', pairs[i].value));
      requestUrl.appendChild(pair);
    }
    if (pairs.length === 0) requestUrl.textContent = '/search';

    appliedBody.replaceChildren();
    var rows = 0;
    for (var j = 0; j < PARAMS.length; j += 1) {
      var name = PARAMS[j][0];
      var value = name === 'page' ? String(page) : values[name];
      if (value === undefined) continue;
      var tr = el('tr');
      tr.appendChild(el('td', 'name', name));
      tr.appendChild(el('td', 'value', value));
      tr.appendChild(el('td', 'type', PARAMS[j][1]));
      appliedBody.appendChild(tr);
      rows += 1;
    }
    if (rows === 0) {
      var empty = el('tr');
      var cell = el('td', 'none', 'No filters set. This returns the newest uploads.');
      cell.colSpan = 3;
      empty.appendChild(cell);
      appliedBody.appendChild(empty);
    }

    // Only the optional filters count towards the badge, so it reads as "how
    // many extra filters am I using".
    var optional = 0;
    for (var k = 3; k < PARAMS.length; k += 1) {
      if (values[PARAMS[k][0]] !== undefined) optional += 1;
    }
    filterCount.textContent = String(optional);
    filterCount.hidden = optional === 0;
  }

  function absoluteRequestUrl() {
    return window.location.origin + '/search?' + buildQuery(readFilters()).toString();
  }

  copyButton.addEventListener('click', function () {
    var text = absoluteRequestUrl();
    var done = function () {
      copyLabel.textContent = 'Copied';
      copyButton.querySelector('use').setAttribute('href', '#i-check');
      if (copyTimer) window.clearTimeout(copyTimer);
      copyTimer = window.setTimeout(function () {
        copyLabel.textContent = 'Copy URL';
        copyButton.querySelector('use').setAttribute('href', '#i-copy');
      }, 2000);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {
        copyLabel.textContent = 'Press Ctrl+C';
      });
    } else {
      copyLabel.textContent = 'Press Ctrl+C';
    }
  });

  form.addEventListener('input', updateBuilder);
  form.addEventListener('change', updateBuilder);

  /* ---------- status ---------- */

  function setStatus(text, isError, hint) {
    statusEl.replaceChildren();
    statusEl.className = isError ? 'error' : '';
    statusEl.appendChild(el('span', null, text));
    if (hint) statusEl.appendChild(el('span', 'hint', hint));
  }

  /**
   * Joins nodes with a real space. Flex gap spaces them visually but puts
   * nothing in the DOM, so a screen reader would otherwise run the parts
   * together as "12photos/page 1 of 1". Whitespace-only text nodes are ignored
   * for layout inside a flex container, so this costs nothing visually.
   */
  function joinWithSpaces(container, nodes) {
    container.replaceChildren();
    for (var i = 0; i < nodes.length; i += 1) {
      if (i > 0) container.appendChild(document.createTextNode(' '));
      container.appendChild(nodes[i]);
    }
  }

  function setReadout(data) {
    var pagination = data.pagination || {};
    var pages = pagination.pageCount;
    var parts = [
      el('span', 'count', data.count),
      el('span', null, data.count === 1 ? 'photo' : 'photos'),
    ];

    var term = keywords.value.trim();
    if (term) {
      parts.push(el('span', 'sep', '/'));
      parts.push(el('span', null, term));
    }
    if (pages && data.count > 0) {
      parts.push(el('span', 'sep', '/'));
      parts.push(el('span', null, 'page ' + pagination.page + ' of ' + pages));
    }
    if (data.meta && data.meta.sample) {
      parts.push(el('span', 'sep', '/'));
      parts.push(el('span', null, 'sample'));
    }
    if (data.meta && data.meta.cached) {
      parts.push(el('span', 'sep', '/'));
      parts.push(el('span', null, 'cached'));
    }

    statusEl.className = '';
    joinWithSpaces(statusEl, parts);
  }

  function showNotice(text) {
    notice.replaceChildren();
    notice.appendChild(icon('info'));
    var body = el('p');
    body.appendChild(el('strong', null, 'Sample data.'));
    body.appendChild(document.createTextNode(' ' + text));
    notice.appendChild(body);
    notice.hidden = false;
  }

  function hideNotice() {
    notice.hidden = true;
    notice.replaceChildren();
  }

  /* ---------- cards ---------- */

  function buildFieldList(photo) {
    var dl = el('dl');
    for (var i = 0; i < FIELDS.length; i += 1) {
      var key = FIELDS[i][0];
      var value = photo[key];
      var pair = el('div', 'pair');
      var head = el('div', 'head');
      head.appendChild(el('dt', null, key));
      head.appendChild(el('span', 'type', FIELDS[i][1]));
      pair.appendChild(head);
      if (value === null || value === undefined) {
        pair.appendChild(el('dd', 'null', 'null'));
      } else {
        pair.appendChild(el('dd', null, String(value)));
      }
      dl.appendChild(pair);
    }
    return dl;
  }

  function buildCard(photo) {
    var card = el('article', 'card');

    var shot = el('a', 'shot');
    shot.target = '_blank';
    shot.rel = 'noreferrer noopener';
    if (photo.photoPageUrl) {
      shot.href = photo.photoPageUrl;
      shot.setAttribute('aria-label', 'Open ' + (photo.registration || photo.photoId) + ' on JetPhotos');
    }
    if (photo.thumbnailUrl) {
      var img = document.createElement('img');
      img.src = photo.thumbnailUrl;
      img.loading = 'lazy';
      img.alt = [photo.registration, photo.aircraftType, photo.airline].filter(Boolean).join(' - ') || 'JetPhotos photo';
      shot.appendChild(img);
    } else {
      var blank = el('span', 'shot-empty');
      blank.appendChild(icon('image'));
      shot.appendChild(blank);
    }
    card.appendChild(shot);

    var body = el('div', 'card-body');
    var reg = el('div', 'reg');
    var regText = photo.registration || photo.photoId || 'Unknown';
    if (photo.photoPageUrl) {
      var link = el('a', null, regText);
      link.href = photo.photoPageUrl;
      link.target = '_blank';
      link.rel = 'noreferrer noopener';
      reg.appendChild(link);
    } else {
      reg.textContent = regText;
    }
    body.appendChild(reg);

    body.appendChild(
      photo.aircraftType
        ? line('plane', photo.aircraftType, 'primary')
        : line('plane', 'Type not given', 'primary missing')
    );
    body.appendChild(
      photo.airline
        ? line('building', photo.airline, 'secondary')
        : line('building', 'Operator not given', 'secondary missing')
    );
    body.appendChild(
      photo.location
        ? line('pin', photo.location, 'secondary')
        : line('pin', 'Location not given', 'secondary missing')
    );

    // Dates and the serial are the extra fields, so they get their own row.
    var meta = el('div', 'line meta');
    var metaParts = [];
    if (photo.photoDate) {
      metaParts.push(icon('calendar'));
      metaParts.push(el('span', 'value', photo.photoDate));
    }
    if (photo.serialNumber) {
      metaParts.push(icon('hash'));
      metaParts.push(el('span', 'value', photo.serialNumber));
    }
    if (metaParts.length > 0) {
      joinWithSpaces(meta, metaParts);
      body.appendChild(meta);
    }

    card.appendChild(body);

    var foot = el('div', 'card-foot');
    var byline = el('div', 'line secondary');
    byline.appendChild(icon('camera'));
    byline.appendChild(
      photo.photographer
        ? el('span', null, photo.photographer)
        : el('span', 'missing', 'Photographer not given')
    );
    foot.appendChild(byline);

    var stats = el('div', 'stats');
    var statParts = [];
    if (typeof photo.views === 'number') statParts.push(stat('eye', 'views', photo.views));
    if (typeof photo.likes === 'number') statParts.push(stat('star', 'likes', photo.likes));
    if (typeof photo.comments === 'number') {
      statParts.push(stat('comment', 'comments', photo.comments));
    }
    if (statParts.length > 0) {
      joinWithSpaces(stats, statParts);
      foot.appendChild(stats);
    }
    card.appendChild(foot);

    var fields = el('details', 'fields');
    var summary = el('summary');
    summary.appendChild(icon('code'));
    summary.appendChild(el('span', null, 'All fields'));
    summary.appendChild(icon('chevron', 'icon chev'));
    fields.appendChild(summary);
    // 30 cards times 20 fields is a lot of nodes to build up front, so the list
    // is built the first time the disclosure is opened.
    fields.addEventListener('toggle', function () {
      if (fields.open && !fields.dataset.built) {
        fields.appendChild(buildFieldList(photo));
        fields.dataset.built = '1';
      }
    });
    card.appendChild(fields);

    return card;
  }

  function stat(iconName, label, value) {
    var node = el('span', 'stat');
    node.appendChild(icon(iconName));
    node.appendChild(el('span', null, count(value)));
    // The space keeps this reading as "96,008 views" rather than "96,008views".
    node.appendChild(document.createTextNode(' '));
    node.appendChild(el('span', 'sr-only', label));
    return node;
  }

  function skeletons(n) {
    var fragment = document.createDocumentFragment();
    for (var i = 0; i < n; i += 1) {
      var card = el('article', 'card skeleton');
      card.appendChild(el('div', 'shot'));
      var body = el('div', 'card-body');
      body.appendChild(el('div', 'bar w-40'));
      body.appendChild(el('div', 'bar w-70'));
      body.appendChild(el('div', 'bar w-55'));
      card.appendChild(body);
      fragment.appendChild(card);
    }
    return fragment;
  }

  function showEmpty() {
    grid.replaceChildren();
    var panel = el('div', 'empty');
    panel.appendChild(icon('search'));
    panel.appendChild(el('h2', null, 'No photos matched'));
    panel.appendChild(
      el('p', null, 'Try a registration like N787BA, an airline, or an aircraft type. Clearing the box browses the newest uploads.')
    );
    grid.appendChild(panel);
    pager.hidden = true;
  }

  function render(data) {
    grid.replaceChildren();

    if (!data.count) {
      showEmpty();
      setReadout(data);
      return;
    }

    var fragment = document.createDocumentFragment();
    for (var i = 0; i < data.photos.length; i += 1) {
      fragment.appendChild(buildCard(data.photos[i]));
    }
    grid.appendChild(fragment);

    setReadout(data);

    var pagination = data.pagination || {};
    var pages = pagination.pageCount;
    pager.hidden = false;
    pageLabel.textContent = pages ? 'Page ' + pagination.page + ' of ' + pages : '';
    prev.disabled = !pagination.hasPreviousPage;
    next.disabled = !pagination.hasNextPage;
  }

  function showUpstream(source) {
    upstream.replaceChildren();
    if (!source) {
      upstream.hidden = true;
      return;
    }
    upstream.appendChild(document.createTextNode('Upstream: '));
    upstream.appendChild(el('code', null, source));
    upstream.hidden = false;
  }

  function startLoading(message) {
    hideNotice();
    sampleButton.hidden = true;
    showUpstream(null);
    setStatus(message);
    grid.setAttribute('aria-busy', 'true');
    grid.replaceChildren(skeletons(8));
    pager.hidden = true;
  }

  function run() {
    updateBuilder();
    startLoading('Searching JetPhotos...');

    fetch('/search?' + buildQuery(readFilters()).toString())
      .then(function (response) {
        return response.json().then(function (data) {
          return { ok: response.ok, status: response.status, data: data };
        });
      })
      .then(function (result) {
        grid.removeAttribute('aria-busy');
        if (!result.ok) {
          var error = result.data.error || {};
          grid.replaceChildren();
          setStatus(
            (error.code || 'HTTP ' + result.status) + ': ' + (error.message || 'request failed'),
            true,
            error.hint
          );
          // Most failures on a hosted deployment mean JetPhotos is blocking the
          // host, so offer the bundled results rather than a dead end.
          sampleButton.hidden = false;
          return;
        }
        showUpstream(result.data.meta && result.data.meta.source);
        render(result.data);
      })
      .catch(function (error) {
        grid.removeAttribute('aria-busy');
        grid.replaceChildren();
        setStatus('Could not reach the API: ' + error.message, true);
        sampleButton.hidden = false;
      });
  }

  function loadSample() {
    updateBuilder();
    startLoading('Loading sample results...');

    fetch('/sample')
      .then(function (response) {
        return response.json();
      })
      .then(function (data) {
        grid.removeAttribute('aria-busy');
        render(data);
        // The builder above shows the request you would send. Say plainly that
        // the sample did not come from one.
        showUpstream(data.meta && data.meta.source);
        showNotice(
          'Bundled results, not a live search. JetPhotos blocks Cloudflare\\u2019s edge, so a hosted copy cannot search.'
        );
      })
      .catch(function (error) {
        grid.removeAttribute('aria-busy');
        setStatus('Could not load the sample: ' + error.message, true);
      });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    page = 1;
    run();
  });

  prev.addEventListener('click', function () {
    if (page > 1) {
      page -= 1;
      run();
    }
  });

  next.addEventListener('click', function () {
    page += 1;
    run();
  });

  sampleButton.addEventListener('click', loadSample);

  /* ---------- static panels ---------- */

  (function buildSchema() {
    var fragment = document.createDocumentFragment();
    for (var i = 0; i < FIELDS.length; i += 1) {
      var tr = el('tr');
      tr.appendChild(el('td', 'field', FIELDS[i][0]));
      tr.appendChild(el('td', 'kind', FIELDS[i][1]));
      tr.appendChild(el('td', 'what', FIELDS[i][2] || ''));
      fragment.appendChild(tr);
    }
    schemaBody.appendChild(fragment);
    fieldCount.textContent = String(FIELDS.length);
    fieldCount.hidden = false;
  })();

  /* ---------- deep links ---------- */

  var incoming = new URLSearchParams(window.location.search);
  var LINKABLE = ['keywords', 'sort', 'aircraft', 'airline', 'manufacturer', 'serial',
    'min-width', 'min-height', 'category', 'genre'];
  var usedFilter = false;
  for (var i = 0; i < LINKABLE.length; i += 1) {
    var value = incoming.get(LINKABLE[i]);
    if (value === null) continue;
    var control = document.getElementById(LINKABLE[i]);
    if (!control) continue;
    control.value = value;
    if (LINKABLE[i] !== 'keywords' && LINKABLE[i] !== 'sort') usedFilter = true;
  }
  if (incoming.get('hot') === 'true') {
    document.getElementById('hot').checked = true;
    usedFilter = true;
  }
  if (usedFilter) document.getElementById('more-filters').open = true;

  updateBuilder();

  if (incoming.get('sample') === '1') {
    loadSample();
  } else if (keywords.value || incoming.get('sort') || usedFilter) {
    run();
  }
})();
</script>
</body>
</html>
`;
