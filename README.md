# Newsstand

A free Astro theme for independent publications, built like a magazine. The layout borrows
from late-'80s and '90s print: a cover story with its contents beside it, a firm modular
grid, coloured department tabs, column rules, and an issue line over the masthead. It's set
on off-white paper in near-black ink with one signal-red accent. Headlines are Archivo,
condensed through its width axis; body text is Source Serif 4.

The demo is **Copperline**, a fictional culture and technology magazine from the equally
fictional Halvern Valley. Replace it with your own publication.

Made by [PixelRaider](https://pixelraider.com/themes/newsstand/).

## Features

- Front page with a cover story, an "In this issue" column, a Latest list set in newspaper
  columns, a rail for each section, the contributors and a newsletter sign-up
- Articles with a dek, a byline for one or more authors, published and updated dates,
  reading time, a hero image with caption and credit, a drop cap, pull quotes, and three
  related stories from the same section
- Paginated section pages (`/culture/`, `/culture/2/`) with their own RSS feed each
- Contributor pages with a long bio and every story by that person, plus a contributors index
- About page with the masthead (staff list) generated from your authors
- Three section colours, used only as small tabs and swatches
- Newsletter form that posts to any email provider, with a demo mode until you connect it
- SEO head on every page: title pattern, description fallback, canonical URL, Open Graph,
  Twitter card and a linked JSON-LD graph (WebSite, NewsMediaOrganization, WebPage,
  NewsArticle, Person, BreadcrumbList). Article authors point at the Person on their
  contributor page by `@id`.
- RSS (site-wide and per section), sitemap, `robots.txt`, `llms.txt` and a 404 page
- Archivo and Source Serif 4, self-hosted at build time through Astro's fonts API
- No client-side JavaScript
- Responsive from 320px up: the section nav scrolls sideways on small screens instead of
  wrapping

## Quick start

```sh
npm create astro@latest -- --template inhmedia/astro-theme-newsstand
cd your-project
npm install
npm run dev
```

You need Node 22.23.4 or newer. `.nvmrc` pins Node 24.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server at `http://localhost:4321` |
| `npm run build` | Builds the site into `dist/` |
| `npm run preview` | Serves `dist/` locally |
| `npm run check` | Type-checks the project with `astro check` |
| `npm run art` | Re-draws the demo illustrations, monograms, logo and default Open Graph image |

## Configuration

Every site-wide setting is in `src/site.config.ts`:

| Field | Used for |
| --- | --- |
| `title` | Masthead wordmark, title tags, feeds |
| `tagline` | Line under the wordmark on the front page |
| `description` | Meta description for pages that have none of their own |
| `url` | Production URL with no trailing slash. Canonical URLs, RSS and the sitemap use it |
| `locale` | `<html lang>` and date formatting, e.g. `en-GB` |
| `author` | Default `author` meta for pages that aren't articles |
| `organization` | The publisher: name, logo (in `public/`) and an optional URL |
| `issue` | The issue line over the masthead (`Vol. 4 · No. 11 · Winter 2026`). Set `null` to hide it |
| `sections` | Sections in nav order (see below) |
| `nav` | Extra masthead links after the sections, e.g. About |
| `social` | Footer links, also used as the publisher's `sameAs` |
| `newsletter` | The sign-up block (see below) |
| `pageSize` | Stories per page on section pages |
| `colophon` | A line or two about the publication, printed in the footer |
| `defaultImage` | Fallback Open Graph image in `public/` (1200×630) and its alt text |
| `credit` | The footer theme credit (see below) |

When you change `url`, also update the `Sitemap:` line in `public/robots.txt`.

### Sections

```ts
sections: [
  { slug: 'culture', name: 'Culture', description: 'Film, music, print…', tab: 1 },
  { slug: 'essays', name: 'Essays', description: 'Longer opinion pieces…' },
],
```

Each section gets a paginated page at `/<slug>/`, a feed at `/<slug>/rss.xml` and a rail on
the front page. `tab` picks one of the three section colours (`1`, `2` or `3`); leave it out
and the tab is set in ink. Three colours is deliberate: more than that and the tabs stop
reading as a system.

### Newsletter

Paste the form action URL from your email provider's embed code into `newsletter.action`,
and set `emailName` to the name of the email field it expects (Mailchimp, for example, uses
`EMAIL`). While `action` is empty, the form runs in demo mode: the browser still checks the
address, nothing is sent, and a note under the field says it isn't connected. Once it is
connected, `note` adds a line of small print there, such as how often you write. Set
`enabled: false` to remove the block.

## Content model

### Articles

Articles live in `src/content/articles/` as `.md` or `.mdx`. The file name becomes the URL
inside its section: `night-bus-that-maps-the-valley.mdx` with `section: city` is served at
`/city/night-bus-that-maps-the-valley/`.

```yaml
---
title: Night bus route 9N                               # required; title tag and H1
dek: Route 9N runs from the hospital…                   # required; the standfirst
section: city                                           # required; a slug from site.config.ts
authors: [calum-whitlow]                                # required; file names in src/content/authors/
heroImage: ../../assets/art/night-bus-that-maps-the-valley.jpg  # required; a local image
heroAlt: A mustard route line with white stops…         # required
heroCaption: Route 9N follows the old Halvern Road…     # optional
heroCredit: Photograph by Your Name                     # optional
featured: true                                          # optional; see "The front page"
pubDate: 2026-12-09                                     # required
updatedDate: 2026-12-10                                 # optional; shown as "Updated"
description: One or two sentences.                      # optional; meta description, falls back to the dek
heading: A different H1                                 # optional; when the H1 should differ from the title
noindex: false                                          # optional; see below
---
```

- **Pull quotes** work in any `.mdx` article without an import:
  `<PullQuote cite="Name, role">The line worth repeating.</PullQuote>`
- Tables, lists, `##` subheads and blockquotes are styled. The first paragraph gets a drop
  cap and the last one ends with a small red square.
- **noindex** adds `<meta name="robots" content="noindex">` and keeps the article out of the
  sitemap and `llms.txt`. It still appears on the site and in RSS.
- Don't use a number as a file name (`2.md`): it would clash with section page 2. The build
  stops with a message if you do.

### The front page

The newest `featured` article is the cover story. The next featured articles (up to four)
fill "In this issue", topped up with the newest stories if there are fewer than three.
Latest shows the next six stories, and each section rail shows the newest three from that
section. No story appears twice in the top band.

### Authors

One file per person in `src/content/authors/`. The file name is the author's id and URL
(`/authors/odile-marsh/`). The Markdown body is the long bio on their page.

```yaml
---
name: Odile Marsh
role: Editor                                  # shown on bylines, cards and the masthead
bio: One sentence for bylines and cards.
avatar: ../../assets/authors/odile-marsh.png  # a local image, square
avatarAlt: Monogram for Odile Marsh           # optional; "Portrait of Odile Marsh" without it
links:                                        # optional; also the Person's sameAs
  - label: Website
    href: https://example.org/odile-marsh
order: 1                                      # optional; masthead order, lowest first
---
```

### Pages

Standalone pages live in `src/content/pages/` and are served at `/<file-name>/`. They take
`title`, `heading`, `description` and `noindex`, plus two switches: `about: true` marks the
page as an AboutPage in structured data, and `masthead: true` lists your contributors after
the text. A page can't share its name with a section or with `authors`.

## Images

All demo art is generated. `scripts/generate-art.mjs` draws the article illustrations
(geometric, halftone and duotone), the author monograms, the logo, the favicon and the
default Open Graph image as SVG in the theme palette, then renders them with sharp. **They're
for the demo only.** Replace `src/assets/art/` and `src/assets/authors/` with your own
images, and swap `public/logo.png`, `public/favicon.svg` and `public/og-default.png` for
your own. If you keep the generated art and change the palette, run `npm run art` again.

Every image goes through `astro:assets`, so you get responsive WebP with set sizes. The
cover story and article heroes load eagerly with high priority; everything else is lazy.

## Customising tokens

Every colour, size, space and rule weight is a token in `src/styles/tokens.css`. Colours
are OKLCH:

```css
--color-accent: oklch(54% 0.205 29);
--color-tab-1: oklch(80% 0.13 84);
```

- To change the accent, change `--color-accent` (and `--color-focus`, which follows it).
  It needs 4.5:1 against `--color-paper` for link underlines and the subscribe button text.
- The three section colours are `--color-tab-1/2/3`, each with an `--color-on-tab-1/2/3`
  partner for the text on top. Keep each pair at 4.5:1 too.
- `--stretch-wordmark`, `--stretch-display` and `--stretch-label` set how condensed
  Archivo is for the wordmark, headlines and labels (100% is normal width).
- To change fonts, edit the `fonts` entries in `astro.config.mjs` and point
  `--font-display`, `--font-ui` and `--font-body` at the new CSS variables. If the new
  display face has no width axis, set the stretch tokens to `100%`.

Components only reference tokens. There are no colour values anywhere else.

## Deployment

The build is fully static, so `dist/` runs on any static host. Set `url` in
`src/site.config.ts` first, because canonical URLs, the sitemap and RSS all use it.

- **Cloudflare Pages:** build command `npm run build`, output directory `dist`. Set the
  `NODE_VERSION` environment variable to `24`.
- **Netlify:** build command `npm run build`, publish directory `dist`. Netlify reads
  `.nvmrc`.
- **Vercel:** choose the Astro framework preset. It builds to `dist` with no extra
  settings.

All three serve `dist/404.html` for missing pages.

**A site in a subfolder:** for an address like `https://example.com/blog/`, add
`base: '/blog'` to `astro.config.mjs`. Menus, feeds, the sitemap and the links and images
in your Markdown follow it. Links you write as HTML tags don't, so include the folder in
those.

## Removing the credit

Set `credit: false` in `src/site.config.ts` to remove the "Theme: Newsstand by PixelRaider"
footer link completely.

## License

MIT © 2026 PixelRaider (Ian Howells). See [LICENSE](./LICENSE). The demo copy and demo art
are yours to replace. Copperline, the Halvern Valley and everyone in the demo stories are
fictional.
