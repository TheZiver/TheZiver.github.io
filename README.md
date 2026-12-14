# theziver.com

Static GitHub Pages site for the FISH community. Pages are plain HTML/CSS; browser scripts read live data from the owner's GitHub Gists. There is no backend, login, or database.

## Build

- `npm run build` compiles `src/ts/*.ts` into `js/`. Generated files in `js/` are committed.
- `npm run typecheck` checks types without writing files.
- `npm test` runs the small Node test suite.
- `js/patreon-goal.js` is intentionally plain JavaScript (it is the source file) and is not compiled from `src/ts`.

## Deploy

The site is hosted on GitHub Pages at `www.theziver.com` (`CNAME`). GitHub Pages ignores `_headers`; the CSP in each HTML page is what browsers use there. Keep `_headers` in sync in case the site is ever served through Cloudflare Pages or Netlify.

## Data

- `src/ts/script.ts` reads the daily/wheel Gist and the community groups Gist.
- `src/ts/swimming-fish.ts` reads the community groups Gist.
- `js/patreon-goal.js` reads the Patreon goal text Gist.
- Links from Gists must use `http:`, `https:`, or `vrchat:` URLs.

## Tests

`tests/site.test.js` covers goal text parsing, date/ordinal helpers, URL validation, local asset references, and CSP consistency.
