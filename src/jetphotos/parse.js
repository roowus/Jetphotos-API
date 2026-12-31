/**
 * Parses a JetPhotos search results page into photo objects.
 *
 * JetPhotos rebuilt this page in late 2026 as a Next.js app. The old
 * `result__*` class names are gone, which broke every field except the photo
 * id. The markup this parser targets looks roughly like:
 *
 *   <div data-photo="12319639">
 *     <a href="/photo/12319639"><img src="https://cdn.jetphotos.com/400/..."></a>
 *     <ul>
 *       <li>... Airline: <a href="/airline/...">Bajaj Aviation</a></li>
 *       <li>... Reg: <a href="/registration/VT-AYV">VT-AYV <span>photos</span></a></li>
 *       <li>... Aircraft: <a href="/aircraft/...">Dassault Falcon 2000LX</a></li>
 *     </ul>
 *     <ul>
 *       <li>Serial #: <a href="/aircraft/.../serial/153">153</a></li>
 *       <li>Photo date: <a href="/photo/date/2026-08-25/2026-08-25">2026-08-25</a></li>
 *       <li>Accepted: 2026-12-28</li>
 *     </ul>
 *     <div class="whitespace-nowrap">Likes: 0 Comments: 0 Views: 0</div>
 *     <ul><li>Location: <a href="/airport/...">Oslo-Gardermoen - ENGM, Norway</a></li></ul>
 *     <ul><li>By: <a href="/photographer/69719/photos">Laszlo Fekete</a> Photos | Profile</li></ul>
 *   </div>
 *
 * Rows are identified by their label text rather than by class names, and the
 * value is taken from the link whose href matches the field. That keeps the
 * parser working when JetPhotos shuffles Tailwind classes around, and it copes
 * with the two shapes the registration row ships in (a plain `/registration/`
 * link, or an `/info/` link reading "OE-LBJ full info" alongside it).
 */

import { FULL_SIZE_SEGMENT, THUMBNAIL_SIZE_SEGMENT, UPSTREAM_ORIGIN } from '../config.js';

/** Row label (lowercased, before the colon) mapped to the output field. */
const ROW_FIELDS = new Map([
  ['reg', 'registration'],
  ['registration', 'registration'],
  ['airline', 'airline'],
  ['aircraft', 'aircraftType'],
  ['serial #', 'serialNumber'],
  ['serial', 'serialNumber'],
  ['photo date', 'photoDate'],
  ['accepted', 'acceptedDate'],
  ['uploaded', 'acceptedDate'],
  ['location', 'location'],
  ['by', 'photographer'],
  ['photographer', 'photographer'],
]);

/**
 * Which link inside a row holds the value, most specific first. The first
 * pattern that matches any link in the row wins, so `/registration/` beats the
 * `/info/` link that shares the row on some photos.
 */
const FIELD_LINK_PATTERNS = new Map([
  ['registration', [/^\/registration\//, /^\/info\//]],
  ['airline', [/^\/airline\//]],
  ['aircraftType', [/^\/aircraft\//]],
  ['location', [/^\/airport\//]],
  ['photographer', [/^\/photographer\//]],
]);

/** Which output field holds the link for a value, where one exists. */
const FIELD_URL_KEYS = new Map([
  ['registration', 'registrationUrl'],
  ['aircraftType', 'aircraftUrl'],
  ['airline', 'airlineUrl'],
  ['location', 'locationUrl'],
  ['photographer', 'photographerUrl'],
]);

/**
 * Screen-reader text JetPhotos puts inside the registration row. It is not part
 * of the value: the plain row reads "VT-AYV photos" and the expanded row reads
 * "OE-LBJ full info".
 *
 * Some photos have no registration at all, and their row is an empty sr-only
 * span followed by "full info". Removing the phrase everywhere, rather than
 * only from the end, is what turns that into an empty value instead of the
 * literal string "full info".
 */
const NOISE_PHRASE = /\b(?:photos|full info)\b/gi;

const EMPTY_PHOTO = {
  photoId: null,
  photoPageUrl: null,
  thumbnailUrl: null,
  imageUrl: null,
  registration: null,
  registrationUrl: null,
  aircraftType: null,
  aircraftUrl: null,
  airline: null,
  airlineUrl: null,
  location: null,
  locationUrl: null,
  photoDate: null,
  acceptedDate: null,
  photographer: null,
  photographerUrl: null,
  serialNumber: null,
  likes: null,
  comments: null,
  views: null,
};

/**
 * Named entities that turn up in airport, airline and photographer names.
 * Anything not listed here is left as written rather than guessed at.
 */
const NAMED_ENTITIES = new Map([
  ['amp', '&'],
  ['lt', '<'],
  ['gt', '>'],
  ['quot', '"'],
  ['apos', "'"],
  ['nbsp', ' '],
  ['hellip', '…'],
  ['mdash', '—'],
  ['ndash', '–'],
  ['middot', '·'],
  ['times', '×'],
  ['deg', '°'],
  ['pound', '£'],
  ['euro', '€'],
  ['rsquo', '’'],
  ['lsquo', '‘'],
  ['ldquo', '“'],
  ['rdquo', '”'],
  ['auml', 'ä'],
  ['ouml', 'ö'],
  ['uuml', 'ü'],
  ['szlig', 'ß'],
  ['agrave', 'à'],
  ['eacute', 'é'],
  ['egrave', 'è'],
  ['ccedil', 'ç'],
  ['ntilde', 'ñ'],
  ['aring', 'å'],
  ['oslash', 'ø'],
]);

const ENTITY_PATTERN = /&(#x[0-9a-f]+|#[0-9]+|[a-z][a-z0-9]*);/gi;

/**
 * Decodes HTML entities.
 *
 * HTMLRewriter hands back raw text and raw attribute values: an apostrophe in
 * an airport name arrives as `&#x27;`, and an ampersand in a link arrives as
 * `&amp;`. JetPhotos escapes its markup, so without this, values like
 * "Nagoya Chubu Centrair Int&#x27;l" end up in the JSON.
 *
 * One pass only, which is what makes `&amp;#x27;` come out as `&#x27;` rather
 * than as an apostrophe.
 */
export function decodeEntities(value) {
  if (value === null || value === undefined) return value;
  const text = String(value);
  if (!text.includes('&')) return text;

  return text.replace(ENTITY_PATTERN, (match, body) => {
    if (body.charAt(0) === '#') {
      const isHex = body.charAt(1) === 'x' || body.charAt(1) === 'X';
      const code = Number.parseInt(isHex ? body.slice(2) : body.slice(1), isHex ? 16 : 10);
      if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return match;
      try {
        return String.fromCodePoint(code);
      } catch {
        return match;
      }
    }
    return NAMED_ENTITIES.get(body.toLowerCase()) ?? match;
  });
}

function cleanValue(value) {
  if (value === null || value === undefined) return null;

  const text = decodeEntities(value)
    .replace(NOISE_PHRASE, ' ')
    .replace(/\s+/g, ' ')
    // A row can be left holding just the separator that sat between the noise.
    .replace(/^\s*\|\s*|\s*\|\s*$/g, '')
    .trim();

  return text === '' ? null : text;
}

function absolute(href, origin) {
  if (!href) return null;
  const target = decodeEntities(href);
  if (target.startsWith('http://') || target.startsWith('https://')) return target;
  if (target.startsWith('//')) return `https:${target}`;
  return new URL(target, origin).toString();
}

function toCount(value) {
  if (value === null) return null;
  const digits = String(value).replace(/,/g, '').match(/\d+/);
  return digits ? Number.parseInt(digits[0], 10) : null;
}

/** "VT-AYV - Dassault Falcon 2000LX - Bajaj Aviation" from the img alt text. */
function splitLabel(label) {
  const parts = String(label ?? '')
    .split(' - ')
    .map((part) => part.trim());
  if (parts.length < 3) return null;
  return { registration: parts[0], aircraftType: parts[1], airline: parts.slice(2).join(' - ') };
}

class PhotoCollector {
  constructor(photos, origin) {
    this.photos = photos;
    this.origin = origin;
    this.photo = null;
    this.row = null;
    this.rowText = '';
    this.links = [];
    this.currentLink = null;
    this.statsText = '';
    this.statsDepth = 0;
  }

  startPhoto(element) {
    const photoId = element.getAttribute('data-photo');
    if (!photoId) return;
    this.photo = { ...EMPTY_PHOTO, photoId };
    element.onEndTag(() => this.finishPhoto());
  }

  readImage(element) {
    if (!this.photo) return;
    const src = element.getAttribute('src');
    if (src && !this.photo.thumbnailUrl) {
      const thumbnailUrl = absolute(src, this.origin);
      this.photo.thumbnailUrl = thumbnailUrl;
      this.photo.imageUrl = thumbnailUrl.replace(THUMBNAIL_SIZE_SEGMENT, FULL_SIZE_SEGMENT);
    }
    // The alt text carries registration, aircraft and airline. Used only as a
    // fallback, so a markup change to the info rows still leaves usable output.
    const label = splitLabel(element.getAttribute('alt'));
    if (label) this.photo._label = label;
  }

  readPhotoLink(element) {
    if (!this.photo || this.photo.photoPageUrl) return;
    const href = element.getAttribute('href');
    // Skip /photo/date/... links, which share the prefix.
    if (href && /^\/photo\/\d+$/.test(href)) {
      this.photo.photoPageUrl = absolute(href, this.origin);
    }
  }

  startRow(element) {
    if (!this.photo) return;
    this.rowText = '';
    this.links = [];
    this.currentLink = null;
    this.row = { text: '', links: [] };
    element.onEndTag(() => this.finishRow());
  }

  rowTextChunk(chunk) {
    if (this.row) this.row.text += chunk.text;
  }

  readRowLink(element) {
    if (!this.row) return;
    const link = { href: element.getAttribute('href') ?? '', text: '' };
    this.row.links.push(link);
    this.currentLink = link;
    element.onEndTag(() => {
      this.currentLink = null;
    });
  }

  rowLinkTextChunk(chunk) {
    if (this.currentLink) this.currentLink.text += chunk.text;
  }

  startStats(element) {
    if (!this.photo) return;
    this.statsDepth += 1;
    if (this.statsDepth === 1) this.statsText = '';
    element.onEndTag(() => {
      this.statsDepth -= 1;
      if (this.statsDepth === 0) this.applyStats(this.statsText);
    });
  }

  statsTextChunk(chunk) {
    if (this.photo && this.statsDepth > 0) this.statsText += chunk.text;
  }

  finishRow() {
    const row = this.row;
    this.row = null;
    this.currentLink = null;
    if (!row || !this.photo) return;

    const text = row.text.replace(/\s+/g, ' ').trim();
    const colon = text.indexOf(':');
    if (colon === -1) return;

    const field = ROW_FIELDS.get(text.slice(0, colon).trim().toLowerCase());
    if (!field || this.photo[field] !== null) return;

    const value = this.pickValue(field, row, text.slice(colon + 1));
    const cleaned = cleanValue(value);
    if (cleaned === null) return;

    this.photo[field] = cleaned;

    const urlField = FIELD_URL_KEYS.get(field);
    if (urlField) {
      const link = this.pickLink(field, row) ?? row.links[0];
      if (link?.href) this.photo[urlField] = absolute(link.href, this.origin);
    }
  }

  /** Prefers the link matching the field, then the first link, then raw text. */
  pickValue(field, row, fallbackText) {
    const link = this.pickLink(field, row);
    if (link && cleanValue(link.text)) return link.text;
    if (row.links.length > 0 && cleanValue(row.links[0].text)) return row.links[0].text;
    return fallbackText;
  }

  pickLink(field, row) {
    for (const pattern of FIELD_LINK_PATTERNS.get(field) ?? []) {
      const match = row.links.find((link) => pattern.test(link.href));
      if (match) return match;
    }
    return null;
  }

  /**
   * The stats row and the badges block both use the class `whitespace-nowrap`,
   * and they are siblings. Anything that carries no stat label is not the stats
   * row, so it is ignored rather than allowed to blank out the real counts.
   */
  applyStats(text) {
    if (!this.photo) return;

    const likes = toCount(matchStat(text, 'Likes'));
    const comments = toCount(matchStat(text, 'Comments'));
    const views = toCount(matchStat(text, 'Views'));
    if (likes === null && comments === null && views === null) return;

    this.photo.likes = likes;
    this.photo.comments = comments;
    this.photo.views = views;
  }

  finishPhoto() {
    const photo = this.photo;
    this.photo = null;
    this.row = null;
    this.currentLink = null;
    if (!photo) return;

    const label = photo._label;
    delete photo._label;
    if (label) {
      photo.registration ??= cleanValue(label.registration);
      photo.aircraftType ??= cleanValue(label.aircraftType);
      photo.airline ??= cleanValue(label.airline);
    }

    // Only the text fields go through cleanValue. The *Url fields must not: a
    // photographer link ends in "/photos", and stripping the noise phrase
    // anywhere it appears would cut that off.
    this.photos.push(photo);
  }
}

function matchStat(text, label) {
  const match = String(text).match(new RegExp(`${label}\\s*:\\s*([\\d,]+)`, 'i'));
  return match ? match[1] : null;
}

/**
 * Pulls pagination numbers out of the Next.js RSC payload embedded in the page.
 *
 * This is best-effort on purpose: the photo data above comes from the DOM, and
 * if this extraction ever stops matching it returns null and everything else
 * keeps working. search.js then reports pageCount and hasNextPage as null, and
 * falls back to 30 for perPage and to the requested page for page.
 */
export function readPageMeta(html) {
  const chunks = String(html).matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g);
  let payload = '';
  for (const chunk of chunks) {
    try {
      payload += JSON.parse(chunk[1]);
    } catch {
      // A chunk we cannot decode just means less metadata, not a failure.
    }
  }

  const criteria = payload.match(/"criteria":\{(.*?)\},"pageCount":(\d+)/);
  if (!criteria) return null;

  const readNumber = (key) => {
    const match = criteria[1].match(new RegExp(`"${key}":(\\d+)`));
    return match ? Number.parseInt(match[1], 10) : null;
  };

  return {
    page: readNumber('page'),
    perPage: readNumber('perPage'),
    pageCount: Number.parseInt(criteria[2], 10),
  };
}

/**
 * @param {string} html Raw HTML of a JetPhotos search results page.
 * @param {{ origin?: string }} [options]
 * @returns {Promise<{ photos: object[], pagination: object|null }>}
 */
export async function parseSearchPage(html, { origin = UPSTREAM_ORIGIN } = {}) {
  const photos = [];
  const collector = new PhotoCollector(photos, origin);

  await new HTMLRewriter()
    .on('div[data-photo]', { element: (el) => collector.startPhoto(el) })
    .on('div[data-photo] img[src*="cdn.jetphotos.com"]', {
      element: (el) => collector.readImage(el),
    })
    .on('div[data-photo] a[href^="/photo/"]', { element: (el) => collector.readPhotoLink(el) })
    .on('div[data-photo] li', {
      element: (el) => collector.startRow(el),
      text: (chunk) => collector.rowTextChunk(chunk),
    })
    .on('div[data-photo] li a', {
      element: (el) => collector.readRowLink(el),
      text: (chunk) => collector.rowLinkTextChunk(chunk),
    })
    .on('div[data-photo] div.whitespace-nowrap', {
      element: (el) => collector.startStats(el),
      text: (chunk) => collector.statsTextChunk(chunk),
    })
    .transform(new Response(html))
    .text();

  return { photos, pagination: readPageMeta(html) };
}
