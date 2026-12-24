# NineDeck website

A static site with no dependencies. `build.mjs` turns `src/` into `dist/`.

```bash
npm run preview   # build and open http://localhost:4173 with the production headers
npm run check     # build and check links, anchors and pages (add: node check.mjs --online)
```

## Deploy to Vercel

1. In Vercel, choose **Add New › Project** and import `Brijesh-09/NineDeck`.
2. Set **Root Directory** to `website`. Leave everything else as it is: `vercel.json` has the settings.
3. Deploy. Later pushes to `main` update the site.

The site's address in link previews, the sitemap and canonical links comes from Vercel's production
domain. After adding a custom domain, redeploy once.

## Buy Me a Coffee

The button says "Coming soon" until it has a link. Either:

- set `BUY_ME_A_COFFEE_URL` in Vercel (Project › Settings › Environment Variables) and redeploy, or
- put the link in `buyMeACoffee` in `config.json` and push.

The link then also appears in the footer and on the privacy page.

## Settings

| `config.json` | Environment variable | Use |
| --- | --- | --- |
| `version`, `releaseDate` | | shown on the site; must match the release |
| `siteUrl` | `SITE_URL` | only if the address should differ from Vercel's production domain |
| `buyMeACoffee` | `BUY_ME_A_COFFEE_URL` | the tip link |

## Christmas theme

`season.js` and `season.css` dress the site up from 1 December to 1 January, by the visitor's own
date. Preview with `?season=christmas` or `?season=off`. To remove it, delete both files, their two
lines in `src/layout.html` and the `season` block below them.

On a first visit to the home page there is a present to open. `/gift` always shows it and has its own
link preview (`og-gift.jpg`), so share that address. Outside the season `/gift` is just the home page.

## Short links

`/download/windows`, `/download/windows-portable`, `/download/mac` and `/github` redirect to the
latest files and the repository. Download counts are on each GitHub release.

## The video

`src/assets/ninedeck-demo.mp4` shows the real app interface with the default profiles. It was recorded
with a build whose permission check, keyboard hook and "open app or link" calls were switched off.
