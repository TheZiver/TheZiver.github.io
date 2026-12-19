# theziver.com

Static GitHub Pages site for the FISH community. Pages are plain HTML/CSS; browser scripts read live data from the owner's GitHub Gists, and `/servers` embeds the standalone server browser from `FishStructuredChaos/servers`. There is no site backend, login, or database.

## Build

- `npm run build` compiles `src/ts/*.ts` into `js/`. Generated files in `js/` are committed.
- `npm run typecheck` checks types without writing files.
- `npm test` runs the small Node test suite.
- `js/patreon-goal.js` and `js/servers-embed.js` are intentionally plain JavaScript (they are the source files) and are not compiled from `src/ts`.

## Deploy

The site is hosted on GitHub Pages at `www.theziver.com` (`CNAME`). GitHub Pages ignores `_headers`; the CSP in each HTML page is what browsers use there. Keep `_headers` in sync in case the site is ever served through Cloudflare Pages or Netlify.

## Data

- `src/ts/script.ts` reads the daily/wheel Gist and the community groups Gist.
- `src/ts/swimming-fish.ts` reads the community groups Gist.
- `js/patreon-goal.js` reads the Patreon goal text Gist.
- `js/servers-embed.js` only listens for iframe height messages from the standalone server browser; it does not fetch server data.
- Links from Gists must use `http:`, `https:`, or `vrchat:` URLs.

## Servers page

`servers.html` is a thin wrapper that embeds the standalone server browser (same pattern as GALLERY and SOUNDBOARD):

`https://servers.theziver.com/` (also reachable at `https://server.theziver.com/`)

- The page shows an **OPEN SERVERS IN NEW WINDOW** link and an `<iframe id="servers-frame">` with `allow="clipboard-write"` so copy buttons work inside the frame.
- The CSP `frame-src` allows `https://servers.theziver.com`.
- `js/servers-embed.js` accepts only messages from `https://servers.theziver.com` whose `source` is that iframe and resizes the frame to the reported height (`fish-servers-height`). The iframe falls back to 900px if no message arrives.

The browser UI, GitHub Actions scanner worker, registry Gist, CSP and live data docs all live in the separate `FishStructuredChaos/servers` repository. Do not add server scanning or a server registry copy back into this repo.

## Tests

`tests/site.test.js` covers goal text parsing, date/ordinal helpers, URL validation, local asset references, CSP consistency, and the `/servers` iframe embed.
