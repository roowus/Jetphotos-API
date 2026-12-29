import { describe, expect, it } from 'vitest';

import { parseSearchPage, readPageMeta } from '../src/jetphotos/parse.js';
import emptyHtml from './fixtures/search-empty.html?raw';
import mostViewedHtml from './fixtures/search-most-viewed.html?raw';
import photoBlocksHtml from './fixtures/photo-blocks.html?raw';
import recentHtml from './fixtures/search-recent.html?raw';

/**
 * Assertions about exact values run against `photo-blocks.html`, which holds
 * three blocks copied out of a captured page. Assertions about the captured
 * pages themselves stay structural, so refreshing the fixtures does not
 * invalidate them.
 */
describe('parseSearchPage, exact values', () => {
  it('reads every field of a photo, not just the id', async () => {
    const { photos } = await parseSearchPage(photoBlocksHtml);

    expect(photos[0]).toEqual({
      photoId: '364388',
      photoPageUrl: 'https://www.jetphotos.com/photo/364388',
      thumbnailUrl: 'https://cdn.jetphotos.com/400/1/55283_1096492059.jpg',
      imageUrl: 'https://cdn.jetphotos.com/full/1/55283_1096492059.jpg',
      registration: 'N951LF',
      registrationUrl: 'https://www.jetphotos.com/registration/N951LF',
      aircraftType: 'Airbus A320-233',
      aircraftUrl: 'https://www.jetphotos.com/aircraft/Airbus%20A320-233',
      airline: 'airTran Airways (Ryan International Airlines)',
      airlineUrl:
        'https://www.jetphotos.com/airline/airTran%20Airways%20(Ryan%20International%20Airlines)',
      location: 'Inflight, USA - Georgia',
      locationUrl: 'https://www.jetphotos.com/airport/Inflight',
      // JetPhotos prints 2004-00-00 when it has no month or day for the shot.
      photoDate: '2004-00-00',
      acceptedDate: '2004-09-29',
      photographer: 'Tal Erickson',
      photographerUrl: 'https://www.jetphotos.com/photographer/11046/photos',
      serialNumber: '460',
      likes: 230,
      comments: 31,
      views: 1061826,
    });
  });

  it('reads stats that use a thousands separator', async () => {
    const { photos } = await parseSearchPage(photoBlocksHtml);

    // "Views: 2,367,073" used to come back as 2.
    expect(photos[1].views).toBe(2367073);
    expect(photos[1].likes).toBe(558);
    expect(photos[1].comments).toBe(62);
  });

  it('prefers the /registration/ link over the /info/ link in the same row', async () => {
    const { photos } = await parseSearchPage(photoBlocksHtml);
    const fullInfo = photos[1];

    // The row renders "N38950 full info" as its first link, pointing at
    // /info/787-36401. The registration link is the second one.
    expect(fullInfo.registration).toBe('N38950');
    expect(fullInfo.registrationUrl).toBe('https://www.jetphotos.com/registration/N38950');
    expect(fullInfo.registration).not.toMatch(/full info/i);
  });

  it('ignores the badges block that reuses the stats class', async () => {
    // The badges block is a sibling of the stats row and shares its
    // `whitespace-nowrap` class. It must not blank out the counts.
    const { photos } = await parseSearchPage(photoBlocksHtml);

    expect(photos[1].views).toBe(2367073);
    expect(photos[1].likes).toBe(558);
  });

  it('reads the accepted date from the row JetPhotos renamed', async () => {
    const { photos } = await parseSearchPage(photoBlocksHtml);

    for (const photo of photos.slice(0, 2)) {
      expect(photo.acceptedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(photo.acceptedDate).not.toMatch(/Accepted|Uploaded/i);
    }
  });

  it('returns null for a photo JetPhotos has no registration for', async () => {
    // The row renders as an empty screen-reader span followed by "full info".
    // Reading that as the registration produced the literal string "full info".
    const { photos } = await parseSearchPage(photoBlocksHtml);
    const noReg = photos[2];

    expect(noReg.photoId).toBe('199302');
    expect(noReg.registration).toBeNull();
    expect(noReg.registrationUrl).toBeNull();
    expect(noReg.aircraftType).toBe('Boeing 747-430');
    expect(noReg.airline).toBe('Lufthansa');
    expect(noReg.views).toBe(4321);
  });

  it('keeps URLs intact, including the ones ending in /photos', async () => {
    const { photos } = await parseSearchPage(photoBlocksHtml);

    expect(photos[0].photographerUrl).toBe('https://www.jetphotos.com/photographer/11046/photos');
    expect(photos[3].photographerUrl).toBe('https://www.jetphotos.com/photographer/1/photos');
  });

  it('decodes HTML entities in text and in hrefs', async () => {
    // HTMLRewriter hands back raw text, so "Dublin Int&#x27;l" would otherwise
    // land in the JSON with the entity still in it.
    const { photos } = await parseSearchPage(photoBlocksHtml);
    const encoded = photos[3];

    expect(encoded.location).toBe("Dublin Int'l & Co. - EIDW, Ireland");
    expect(encoded.photographer).toBe('Renée O’Brien');
    expect(encoded.registration).toBe('EI-DUZ');
    expect(encoded.views).toBe(1234);
  });

  it('falls back to the image alt text when the info rows are gone', async () => {
    const { photos } = await parseSearchPage(photoBlocksHtml);
    const bare = photos[4];

    expect(bare).toMatchObject({
      photoId: '999',
      registration: 'G-ABCD',
      aircraftType: 'Boeing 737-800',
      airline: 'Test Airways',
      imageUrl: 'https://cdn.jetphotos.com/full/1/2_3.jpg',
      photoPageUrl: 'https://www.jetphotos.com/photo/999',
    });
  });

  it('leaves missing fields null instead of inventing values', async () => {
    const { photos } = await parseSearchPage('<div id="results"><div data-photo="7"></div></div>');

    expect(photos[0]).toEqual({
      photoId: '7',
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
    });
  });
});

describe('parseSearchPage, captured pages', () => {
  it('reads all 30 photos from a recent listing', async () => {
    const { photos } = await parseSearchPage(recentHtml);

    expect(photos).toHaveLength(30);
  });

  it('reads all 30 photos from a most-viewed listing', async () => {
    const { photos } = await parseSearchPage(mostViewedHtml);

    expect(photos).toHaveLength(30);
  });

  it('never falls back to the old "N/A" placeholder', async () => {
    for (const html of [mostViewedHtml, recentHtml]) {
      const { photos } = await parseSearchPage(html);
      for (const photo of photos) {
        expect(photo.photoId).toMatch(/^\d+$/);
        expect(photo.registration).not.toBe('N/A');
        expect(photo.aircraftType).not.toBe('N/A');
        expect(photo.airline).not.toBe('N/A');
        expect(photo.thumbnailUrl).not.toBe('N/A');
      }
    }
  });

  it('reads a registration that looks like a registration', async () => {
    for (const html of [mostViewedHtml, recentHtml]) {
      const { photos } = await parseSearchPage(html);
      for (const photo of photos) {
        expect(photo.registration).toMatch(/^[A-Z0-9-]+$/i);
        expect(photo.registration).not.toMatch(/photos|full info/i);
      }
    }
  });

  it('gives every photo a thumbnail and a full-size image', async () => {
    const { photos } = await parseSearchPage(mostViewedHtml);

    for (const photo of photos) {
      expect(photo.thumbnailUrl).toContain('/400/');
      expect(photo.imageUrl).toContain('/full/');
      expect(photo.imageUrl).toBe(photo.thumbnailUrl.replace('/400/', '/full/'));
    }
  });

  it('links the photo page without picking up /photo/date/ links', async () => {
    const { photos } = await parseSearchPage(recentHtml);

    for (const photo of photos) {
      expect(photo.photoPageUrl).toMatch(/^https:\/\/www\.jetphotos\.com\/photo\/\d+$/);
    }
  });

  it('decodes entities on a captured page too', async () => {
    const { photos } = await parseSearchPage(recentHtml);
    const frankfurt = photos.find((photo) => photo.location?.includes('Frankfurt'));

    expect(frankfurt).toBeDefined();
    expect(frankfurt.location).toBe("Frankfurt Rhein-Main Int'l Airport - EDDF, Germany");
  });

  it('leaves no raw HTML entity in any field', async () => {
    for (const html of [mostViewedHtml, recentHtml]) {
      const { photos } = await parseSearchPage(html);
      for (const photo of photos) {
        for (const [field, value] of Object.entries(photo)) {
          if (typeof value === 'string') {
            expect(value, `${field} of ${photo.photoId}`).not.toMatch(/&(#x?[0-9a-f]+|[a-z]+);/i);
          }
        }
      }
    }
  });

  it('counts are numbers, not the strings the site prints', async () => {
    const { photos } = await parseSearchPage(mostViewedHtml);

    for (const photo of photos) {
      expect(Number.isInteger(photo.likes)).toBe(true);
      expect(Number.isInteger(photo.views)).toBe(true);
      expect(photo.views).toBeGreaterThan(0);
    }
  });

  it('returns no photos for a search with no matches', async () => {
    const { photos, pagination } = await parseSearchPage(emptyHtml);

    expect(photos).toEqual([]);
    expect(pagination).toMatchObject({ pageCount: 0 });
  });
});

describe('readPageMeta', () => {
  it('reads pagination out of the embedded Next.js payload', () => {
    expect(readPageMeta(mostViewedHtml)).toMatchObject({ page: 1, perPage: 30 });
    expect(readPageMeta(mostViewedHtml).pageCount).toBeGreaterThan(0);
  });

  it('returns null when the payload is absent, rather than throwing', () => {
    expect(readPageMeta('<html><body>plain</body></html>')).toBeNull();
  });

  it('returns null for a page whose payload cannot be decoded', () => {
    expect(readPageMeta('<script>self.__next_f.push([1,"not json"])</script>')).toBeNull();
  });
});
