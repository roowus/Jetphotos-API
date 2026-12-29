import { describe, expect, it } from 'vitest';

import { buildSearchUrl, toUpstreamUrl } from '../src/jetphotos/params.js';

const build = (queryString) => buildSearchUrl(new URLSearchParams(queryString));

describe('buildSearchUrl', () => {
  it('defaults to page 1, newest first, with an empty query', () => {
    const { url, query } = build('');

    expect(query).toEqual({ keywords: '', page: 1, sortOrder: 0, sort: 'Added (newest)' });
    expect(url).toBe('https://www.jetphotos.com/search?q=&page=1&sort-order=0');
  });

  it('maps keywords onto the upstream q parameter', () => {
    const { url } = build('keywords=Boeing%20747');

    expect(url).toContain('q=Boeing+747');
    expect(url).not.toContain('keywords=');
  });

  it('accepts q as an alias for keywords', () => {
    expect(build('q=N787BA').query.keywords).toBe('N787BA');
  });

  it('accepts friendly sort names and raw sort numbers', () => {
    expect(build('sort=most-viewed').query.sortOrder).toBe(4);
    expect(build('sort=3').query.sortOrder).toBe(3);
    expect(() => build('sort=views')).toThrowError(/`sort` must be a whole number/);
  });

  it('renames width and height to the clearer minimum-size parameters', () => {
    expect(build('min-width=1920&min-height=1080').url).toContain('width=1920&height=1080');
    expect(build('width=1920&height=1080').query).toMatchObject({
      minWidth: 1920,
      minHeight: 1080,
    });
  });

  it('passes through the filters JetPhotos still honours', () => {
    const { url, query } = build(
      'aircraft=Airbus%20A320&airline=Delta%20Air%20Lines&category=2&genre=military&serial=153&manufacturer=Boeing&hot=true'
    );

    expect(query).toMatchObject({
      aircraft: 'Airbus A320',
      airline: 'Delta Air Lines',
      category: 2,
      genre: 2,
      genreLabel: 'Military only',
      serial: '153',
      manufacturer: 'Boeing',
      hot: true,
    });
    expect(url).toContain('aircraft=Airbus+A320');
    expect(url).toContain('airline=Delta+Air+Lines');
    expect(url).toContain('cn=153');
    expect(url).toContain('manu=Boeing');
    expect(url).toContain('hot=true');
  });

  describe('rejects parameters JetPhotos silently ignores', () => {
    // These used to return HTTP 200 with a generic "most recent" listing, which
    // looked like a working search. Failing loudly is the whole point.
    for (const name of [
      'country',
      'location',
      'airport',
      'year',
      'photographer',
      'photographer-id',
      'date-from',
      'date-to',
      'accepted-since',
      'keywords-type',
      'keywords-contain',
    ]) {
      it(`rejects ${name}`, () => {
        expect(() => build(`${name}=anything`)).toThrowError(/no longer supported/);
      });
    }
  });

  it('rejects unknown parameters and lists the supported ones', () => {
    let error;
    try {
      build('colour=red');
    } catch (thrown) {
      error = thrown;
    }

    expect(error.message).toMatch(/Unknown parameter `colour`/);
    expect(error.hint).toMatch(/Supported parameters: keywords/);
    expect(error.status).toBe(400);
  });

  describe('validates values', () => {
    it('rejects a page below 1', () => {
      expect(() => build('page=0')).toThrowError(/`page` must be between 1 and 100000/);
    });

    it('rejects a non-numeric page', () => {
      expect(() => build('page=two')).toThrowError(/`page` must be a whole number/);
    });

    it('rejects an out-of-range sort', () => {
      expect(() => build('sort=9')).toThrowError(/`sort` must be between 0 and 5/);
    });

    it('rejects a non-boolean hot', () => {
      expect(() => build('hot=maybe')).toThrowError(/`hot` must be true or false/);
    });

    it('rejects an over-long keyword', () => {
      expect(() => build(`keywords=${'x'.repeat(201)}`)).toThrowError(/limited to 200/);
    });
  });
});

describe('toUpstreamUrl', () => {
  it('omits optional filters instead of sending empty values', () => {
    const url = toUpstreamUrl({ keywords: 'a', page: 1, sortOrder: 0 });

    expect(url).toBe('https://www.jetphotos.com/search?q=a&page=1&sort-order=0');
  });

  it('encodes a query with spaces and ampersands', () => {
    const url = new URL(toUpstreamUrl({ keywords: 'a & b', page: 2, sortOrder: 1 }));

    expect(url.searchParams.get('q')).toBe('a & b');
    expect(url.searchParams.get('page')).toBe('2');
  });
});
