# Brand assets

The mark is an airliner in a tilted top-down profile, with a pair of braces cut
out of the wing trailing edges as flap panels. The braces say API, the position
says aircraft, and the cut runs along the trailing edge so the silhouette stays
whole at small sizes.

| File                         | Size       | Use                                              |
| ---------------------------- | ---------- | ------------------------------------------------ |
| `favicon.svg`                | any        | Modern browsers. The source of every other file. |
| `favicon.ico`                | 16, 32, 48 | Legacy and pinned tabs                           |
| `apple-touch-icon.png`       | 180        | iOS home screen                                  |
| `logo192.png`, `logo512.png` | 192, 512   | Web app manifest                                 |
| `logo-social.png`            | 1200x630   | Open Graph and Twitter cards                     |
| `logo-social-1280x640.png`   | 1280x640   | GitHub social preview, which asks for this size  |

`favicon.svg` is the source of truth. Regenerate the rest with:

```bash
rsvg-convert -w 180 -h 180 favicon.svg -o apple-touch-icon.png
rsvg-convert -w 512 -h 512 favicon.svg -o logo512.png
rsvg-convert -w 1200 -h 630 logo-social.svg -o logo-social.png
rsvg-convert -w 1280 -h 640 logo-social.svg -o logo-social-1280x640.png
```

Colours: `#1a56cf` accent, `#ffffff` mark, `#0e1014` and `#7aa7ff` on the
social card. All pairs clear WCAG AA.
