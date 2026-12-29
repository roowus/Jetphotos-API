/**
 * A one page viewer served at `/demo`.
 *
 * It is a plain HTML document that calls this same worker's `/search` endpoint
 * from the browser, so it works on any deployment without extra config. The
 * page holds no state and the worker does no templating: the client reads its
 * own query string and fills the form from it.
 *
 * Two things about the markup. The client script avoids inner template literals
 * so it stays readable inside this string, and it builds every node with
 * `textContent`, so a photo field containing markup cannot inject anything.
 *
 * The type is doing the work: registrations, ICAO codes, dates and counts are
 * set in a monospace face because that is what they are, machine identifiers.
 * Everything you read as prose is sans. Icons come from the inline sprite at
 * the top of the body.
 */

export const DEMO_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>JetPhotos API</title>
<meta name="description" content="Unofficial self-hosted JSON API for JetPhotos photo search.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 2.5c.7 0 1.2.6 1.2 1.3v5.4l7.3 4.2v2.1l-7.3-2.2v5l2.3 1.7v1.5L12 20.5l-3.5.9v-1.5l2.3-1.7v-5l-7.3 2.2v-2.1l7.3-4.2V3.8c0-.7.5-1.3 1.2-1.3Z'/%3E%3C/svg%3E">
<style>
  :root {
    color-scheme: light dark;

    --bg: #f5f6f8;
    --surface: #ffffff;
    --surface-sunk: #eceef2;
    --text: #14161a;
    --muted: #5a6069;
    --faint: #838a95;
    --line: #e0e3e9;
    --line-strong: #cdd2da;
    --accent: #1a56cf;
    --accent-fg: #ffffff;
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
      --faint: #767d89;
      --line: #252932;
      --line-strong: #333945;
      --accent: #7aa7ff;
      --accent-fg: #0b0d11;
      --danger: #ff9d90;
      --notice-bg: #241d10;
      --notice-line: #55431d;
      --notice-fg: #f0dcb2;
      --notice-accent: #c79a3d;
    }
  }

  *, *::before, *::after { box-sizing: border-box; }

  body {
    margin: 0;
    background: var(--bg);
    color: var(--text);
    font-family: var(--sans);
    font-size: 15px;
    line-height: 1.55;
    -webkit-font-smoothing: antialiased;
  }

  .wrap {
    max-width: var(--measure);
    margin: 0 auto;
    padding: 0 var(--gutter);
  }

  .sr-only {
    position: absolute;
    width: 1px; height: 1px;
    padding: 0; margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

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
  .mark {
    flex: 0 0 auto;
    width: 30px; height: 30px;
    color: var(--accent);
  }
  .mark svg { display: block; width: 100%; height: 100%; }
  h1 {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 650;
    letter-spacing: -0.01em;
  }
  .sub {
    margin: .1rem 0 0;
    font-size: .82rem;
    color: var(--muted);
  }
  .sub code {
    font-family: var(--mono);
    font-size: .95em;
    color: var(--text);
  }

  /* ---------- search console ---------- */

  .console {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: .65rem;
    margin: 1.6rem 0 0;
    padding: .9rem;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
  }
  .field { display: flex; flex-direction: column; gap: .3rem; min-width: 0; }
  .field.grow { flex: 1 1 15rem; }
  .field.w-sm { flex: 0 1 7.5rem; }
  .field.w-md { flex: 0 1 11rem; }

  .field label {
    font-size: .66rem;
    font-weight: 600;
    letter-spacing: .09em;
    text-transform: uppercase;
    color: var(--faint);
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
  .field input::placeholder { color: var(--faint); }
  .field input[type="number"] { font-family: var(--mono); font-size: .82rem; }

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
  .btn-primary {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--accent-fg);
  }
  .btn-ghost {
    background: var(--surface);
    border-color: var(--line-strong);
    color: var(--text);
    font-weight: 500;
  }
  .btn:disabled { opacity: .45; cursor: default; }
  .btn .icon { width: 15px; height: 15px; }

  :where(input, select, button, a):focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  /* ---------- readout ---------- */

  .readout {
    margin: 1.5rem 0 .9rem;
    font-size: .85rem;
    color: var(--muted);
  }
  /* The status is the flex container, not the row, so its parts get the gaps. */
  #status {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: .3rem .45rem;
  }
  #status .count {
    font-family: var(--mono);
    font-size: .82rem;
    font-variant-numeric: tabular-nums;
    color: var(--text);
  }
  #status .sep { color: var(--faint); }
  #status.error { color: var(--danger); }
  #status .hint {
    flex: 1 1 100%;
    margin-top: .15rem;
    font-size: .82rem;
    color: var(--muted);
  }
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
  .notice .icon { flex: 0 0 auto; width: 16px; height: 16px; margin-top: .15rem; }
  .notice p { margin: 0; }
  .notice strong { font-weight: 650; }
  .notice a { color: inherit; text-underline-offset: 2px; }

  /* ---------- results ---------- */

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(255px, 1fr));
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
  .shot img {
    display: block;
    width: 100%; height: 100%;
    object-fit: cover;
  }
  .shot-empty {
    display: grid;
    place-items: center;
    width: 100%; height: 100%;
    color: var(--faint);
  }
  .shot-empty .icon { width: 24px; height: 24px; }

  .card-body {
    display: flex;
    flex-direction: column;
    gap: .18rem;
    padding: .7rem .8rem .75rem;
  }

  .reg {
    font-family: var(--mono);
    font-size: 1.02rem;
    font-weight: 600;
    letter-spacing: .01em;
    line-height: 1.3;
  }
  .reg a { color: inherit; text-decoration: none; }
  .reg a:hover { color: var(--accent); text-decoration: underline; text-underline-offset: 2px; }

  .type, .operator, .place {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .type { font-size: .85rem; }
  .operator { font-size: .82rem; color: var(--muted); }
  .place {
    display: flex;
    align-items: center;
    gap: .3rem;
    margin-top: .2rem;
    font-size: .78rem;
    color: var(--muted);
  }
  .place .icon { flex: 0 0 auto; width: 13px; height: 13px; color: var(--faint); }
  .place span {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .missing { color: var(--faint); font-style: italic; }

  .card-foot {
    display: flex;
    flex-direction: column;
    gap: .3rem;
    margin-top: auto;
    padding: .55rem .8rem .7rem;
    border-top: 1px solid var(--line);
  }
  .byline {
    display: flex;
    align-items: center;
    gap: .3rem;
    font-size: .78rem;
    color: var(--muted);
  }
  .byline .icon { flex: 0 0 auto; width: 13px; height: 13px; color: var(--faint); }
  .byline span {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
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

  /* ---------- skeleton ---------- */

  .skeleton .shot { background: var(--surface-sunk); }
  .skeleton .bar {
    height: .62rem;
    border-radius: 3px;
    background: var(--surface-sunk);
  }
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
  .empty h2 { margin: 0; font-size: .95rem; font-weight: 600; }
  .empty p {
    margin: 0;
    max-width: 44ch;
    font-size: .83rem;
    color: var(--muted);
    text-wrap: pretty;
  }

  /* ---------- pager ---------- */

  .pager {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: .5rem;
    margin: 1.5rem 0 3rem;
  }
  /* An author display rule beats the UA rule for [hidden], so it needs saying. */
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

  /* ---------- footer ---------- */

  footer {
    border-top: 1px solid var(--line);
    background: var(--surface);
  }
  footer .wrap {
    padding-top: 1.1rem;
    padding-bottom: 1.4rem;
    font-size: .8rem;
    color: var(--muted);
  }
  footer a { color: var(--accent); text-underline-offset: 2px; }

  @media (max-width: 640px) {
    .console { padding: .8rem; }
    /* Stack the controls. Side by side they overflow a phone viewport. */
    .field.grow { flex-basis: 100%; }
    /* Both grow, so the "e.g. 1920" hint has room to show. */
    .field.w-md { flex: 1 1 7rem; }
    .field.w-sm { flex: 1 1 5.5rem; }
    .btn-primary { flex: 1 1 100%; }
    .pager { gap: .4rem; }
    .pager .page { flex: 1 1 auto; min-width: 0; }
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
    <symbol id="i-plane" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2.4c.75 0 1.3.6 1.3 1.35v5.1l7.4 4.25v2.2l-7.4-2.25v4.85l2.35 1.75v1.55L12 20.35l-3.65.85v-1.55L10.7 17.9v-4.85l-7.4 2.25v-2.2l7.4-4.25v-5.1C10.7 3 11.25 2.4 12 2.4Z"/>
    </symbol>
    <symbol id="i-search" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="10.8" cy="10.8" r="6.6"/><path d="m20 20-4.4-4.4"/>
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
    <symbol id="i-image" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3.4" y="5" width="17.2" height="14" rx="2.2"/>
      <circle cx="9" cy="10" r="1.6"/>
      <path d="m4.6 17.6 4.3-4.3 3.1 3.1 3-3 4.5 4.5"/>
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
    <symbol id="i-user" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="8.4" r="3.4"/>
      <path d="M5.2 19.4a6.9 6.9 0 0 1 13.6 0"/>
    </symbol>
  </defs>
</svg>

<header class="masthead">
  <div class="wrap">
    <span class="mark" aria-hidden="true"><svg><use href="#i-plane"></use></svg></span>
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
    <div class="field w-sm">
      <label for="min-width">Min width</label>
      <input id="min-width" name="min-width" type="number" min="1" max="20000" step="1" placeholder="e.g. 1920">
    </div>
    <button type="submit" class="btn btn-primary">
      <svg class="icon" aria-hidden="true" focusable="false"><use href="#i-search"></use></svg>
      Search
    </button>
  </form>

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
</main>

<footer>
  <div class="wrap">
    Unofficial and not affiliated with JetPhotos. Results are cached for six hours.
    <a href="https://github.com/roowus/Jetphotos-API">Run it yourself</a> for live searches.
  </div>
</footer>

<script>
(function () {
  'use strict';

  var form = document.getElementById('search-form');
  var keywords = document.getElementById('keywords');
  var sort = document.getElementById('sort');
  var minWidth = document.getElementById('min-width');
  var statusEl = document.getElementById('status');
  var notice = document.getElementById('notice');
  var sampleButton = document.getElementById('sample-button');
  var grid = document.getElementById('grid');
  var pager = document.getElementById('pager');
  var pageLabel = document.getElementById('page-label');
  var prev = document.getElementById('prev');
  var next = document.getElementById('next');

  var SVG = 'http://www.w3.org/2000/svg';
  var page = 1;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function icon(name) {
    var svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    var use = document.createElementNS(SVG, 'use');
    use.setAttribute('href', '#i-' + name);
    svg.appendChild(use);
    return svg;
  }

  function setStatus(text, isError, hint) {
    statusEl.replaceChildren();
    statusEl.className = isError ? 'error' : '';
    statusEl.appendChild(el('span', null, text));
    if (hint) statusEl.appendChild(el('span', 'hint', hint));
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

  function count(value) {
    return typeof value === 'number' ? value.toLocaleString('en-US') : String(value);
  }

  function stat(name, label, value) {
    var node = el('span', 'stat');
    node.appendChild(icon(name));
    node.appendChild(el('span', null, count(value)));
    node.appendChild(el('span', 'sr-only', label));
    return node;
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

    if (photo.aircraftType) {
      body.appendChild(el('div', 'type', photo.aircraftType));
    } else {
      body.appendChild(el('div', 'type missing', 'Type not given'));
    }
    if (photo.airline) {
      body.appendChild(el('div', 'operator', photo.airline));
    } else {
      body.appendChild(el('div', 'operator missing', 'Operator not given'));
    }

    var place = el('div', 'place');
    place.appendChild(icon('pin'));
    var placeText = el('span', null, photo.location || 'Location not given');
    if (photo.location) place.title = photo.location;
    place.appendChild(placeText);
    body.appendChild(place);
    card.appendChild(body);

    var foot = el('div', 'card-foot');
    var byline = el('div', 'byline');
    byline.appendChild(icon('user'));
    var bylineName = el('span', null, photo.photographer || 'Photographer not given');
    if (!photo.photographer) bylineName.className = 'missing';
    byline.appendChild(bylineName);
    foot.appendChild(byline);

    var stats = el('div', 'stats');
    if (typeof photo.views === 'number') stats.appendChild(stat('eye', 'views', photo.views));
    if (typeof photo.likes === 'number') stats.appendChild(stat('star', 'likes', photo.likes));
    if (typeof photo.comments === 'number') stats.appendChild(stat('comment', 'comments', photo.comments));
    if (stats.childNodes.length > 0) foot.appendChild(stats);
    card.appendChild(foot);

    return card;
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

  /** The readout line, so results and empty results read the same way. */
  function setReadout(data) {
    var pagination = data.pagination || {};
    var pages = pagination.pageCount;

    statusEl.replaceChildren();
    statusEl.className = '';
    statusEl.appendChild(el('span', 'count', data.count));
    statusEl.appendChild(el('span', null, data.count === 1 ? 'photo' : 'photos'));

    var term = keywords.value.trim();
    if (term) {
      statusEl.appendChild(el('span', 'sep', '/'));
      statusEl.appendChild(el('span', null, term));
    }
    if (pages && data.count > 0) {
      statusEl.appendChild(el('span', 'sep', '/'));
      statusEl.appendChild(el('span', null, 'page ' + pagination.page + ' of ' + pages));
    }
    if (data.meta && data.meta.sample) {
      statusEl.appendChild(el('span', 'sep', '/'));
      statusEl.appendChild(el('span', null, 'sample'));
    }
    if (data.meta && data.meta.cached) {
      statusEl.appendChild(el('span', 'sep', '/'));
      statusEl.appendChild(el('span', null, 'cached'));
    }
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

  function startLoading(message) {
    hideNotice();
    sampleButton.hidden = true;
    setStatus(message);
    grid.setAttribute('aria-busy', 'true');
    grid.replaceChildren(skeletons(8));
    pager.hidden = true;
  }

  function run() {
    var params = new URLSearchParams();
    var text = keywords.value.trim();
    if (text) params.set('keywords', text);
    if (sort.value) params.set('sort', sort.value);
    if (minWidth.value.trim()) params.set('min-width', minWidth.value.trim());
    params.set('page', String(page));

    startLoading('Searching JetPhotos...');

    fetch('/search?' + params.toString())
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
    startLoading('Loading sample results...');

    fetch('/sample')
      .then(function (response) {
        return response.json();
      })
      .then(function (data) {
        grid.removeAttribute('aria-busy');
        render(data);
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

  // Allow linking to a search, so /demo?keywords=N787BA works.
  var incoming = new URLSearchParams(window.location.search);
  if (incoming.get('keywords')) keywords.value = incoming.get('keywords');
  if (incoming.get('sort')) sort.value = incoming.get('sort');
  if (incoming.get('min-width')) minWidth.value = incoming.get('min-width');

  if (incoming.get('sample') === '1') {
    loadSample();
  } else if (keywords.value || incoming.get('sort') || incoming.get('min-width')) {
    run();
  }
})();
</script>
</body>
</html>
`;
