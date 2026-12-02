# Header size parity (issue #266)

Header strips (top 120 CSS px) captured with Playwright in Chromium, dark
mode, from a local `astro dev` server. This branch changes no header code, so
the same captures stand for both before and after: `main` and this branch
render the header identically.

| Screenshot | Shows |
| --- | --- |
| `home-1280.png` | Main-site home page at 1280px |
| `docs-core-1280.png` | Core docs page at 1280px |
| `guide-1280.png` | A generated guide at 1280px |
| `zoom-repro-home-125.png` | Home page at 125% browser zoom |
| `zoom-repro-docs-110.png` | Docs index at 110% browser zoom |

## Measurements at 1280px

The same numbers come back from the local build and from the deployed sites
(micronaut.io, docs.micronaut.io/latest/core/, guides.micronaut.io). They also
match at 390, 768, 1024, 1100, 1440 and 1920px, and they hold on every
animation frame from first paint until hydration finishes.

| Element | Home | Docs | Guides |
| --- | --- | --- | --- |
| `header` height | 65px (64 + 1px border) | 65px | 65px |
| Header bar (x, width, height) | 80, 1120, 64 | 80, 1120, 64 | 80, 1120, 64 |
| Logo (x, y, width, height) | 80, 6, 192, 52 | 80, 6, 192, 52 | 80, 6, 192, 52 |
| First nav link (x, height, font size) | 288, 32, 14.08px | 288, 32, 14.08px | 288, 32, 14.08px |
| Search / Launch / theme buttons (height) | 36px | 36px | 36px |

## What the issue video shows

In the video every part of the docs header is 0.88 times the size it has on
the main site, including the logo, which has a fixed pixel width. A CSS
difference can't scale a fixed-pixel element, but browser zoom does. Chrome
stores zoom per host, and 110% / 125% = 0.88. The horizontal offset of the
centred header in the video fits the main site at 125% and docs at 110%. The
two `zoom-repro-*` screenshots render the pages at those zoom levels and show
the same jump.
