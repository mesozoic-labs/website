# Publishing the website and Playground

Both [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/advanced-setups/) projects use `mesozoic-labs/website`, production branch `main` and Node 24. Each installs dependencies in its own build root. Keep the full checkout available so Playground can read the shared files. Both use the same production analytics stream. Previews leave analytics off.

| Worker | Root | Build | Production | Branch preview |
|---|---|---|---|---|
| `mesozoic-labs` | repo root | `npm run build` | `npx cf deploy --prebuilt --force` | `npx cf previews deploy` |
| `playground` | `apps/playground` | `npm run build` | `npm run deploy` | `npm run deploy:preview` |

The website keeps its existing custom domain, video range handler and build adapter. The [Playground configuration](apps/playground/cloudflare.config.ts) declares a [Worker route](https://developers.cloudflare.com/workers/configuration/routing/routes/) for `mesozoiclabs.com/play/*`. It takes precedence over the website custom domain for just that path. Cloudflare passes the complete path through, so publish `dist/`, which contains `play/index.html`, the scene folders, assets, `404.html` and `_redirects`. Cloudflare rejects route triggers on preview uploads, so the configuration omits them when `isPreview` is true. Open previews at `/play/`.

Keep both custom domains in Cloudflare. The existing `play.mesozoiclabs.com` domain stays connected to `playground` to redirect the old homepage and scene bookmarks. The website handles the exact `/play` path and redirects it to `/play/`. Playground handles the old Tyrannosaurus paths under `/play/`. Do not put a redirect from `/play/*` back to the subdomain.

## Build watch paths

Set [watch paths](https://developers.cloudflare.com/workers/ci-cd/builds/build-watch-paths/) relative to the repository. The website includes `*` and excludes `apps/playground/*`. Playground includes the following paths. Keep shared inputs aligned with [CI](.github/workflows/checks.yml).

```text
apps/playground/*
src/data/navigation.json
src/data/scenes.json
src/colorMode.js
src/css/mesozoic.css
src/components/CookieConsent/consent.ts
src/components/CookieConsent/headScript.ts
static/img/mesozoic-labs.svg
static/img/cookie.svg
static/favicon.ico
static/apple-touch-icon.png
```

CI additionally tests the website when a walker's `about.json` or Playground's `public/_redirects` changes. Both suites run for workflow changes. A docs-only change builds the website. A model-only change builds Playground. Verify those three cases in the dashboard when changing the watch paths.

## First rollout

1. Check both builds and browser suites on the PR. Preserve the imported Playground history by merging with a merge commit. Record the current Worker versions, build settings, domains and routes. Verify the Cloudflare build identity can manage the specific path route on the mesozoiclabs.com zone.
2. Pause automatic production deployments for the cutover so the website cannot publish new links before Playground is ready. Disconnect the old Playground Git trigger before switching that Worker to the website repo. Keep the Worker itself and its old custom domain. Do not publish an older revision of the website repo as Playground.
3. After the approved merge, configure the roots, commands and watch paths above. Publish **Playground first** from the merged revision. Verify the new route and the redirect from the old subdomain before publishing the website. Restore automatic builds for both Workers. Only retire the old repo's scheduled design comparison once both releases are verified.
4. Check the following on production. Use a fresh browser profile so prior permanent redirects cannot mask a routing issue.

**Watch for a partially applied release.** The old website sends `/play/*` to the subdomain. If the new Playground files go live but the route fails to attach, those redirects can point at each other. Check `https://mesozoiclabs.com/play/` without following redirects immediately after publishing Playground. If it still redirects to the old host, restore the previous Playground version immediately and resolve route ownership or permissions before retrying.

| Request or action | Expected result |
|---|---|
| `/play` | 301 to `/play/`, then 200 |
| `/play/keuppia/` | 200 with Keuppia, scene assets under `/play/` |
| `/play/tyrannosaurus_rex` | 301 to `/play/tyrannosaurus-rex/` |
| `https://play.mesozoiclabs.com/` and `/velociraptor/` on that host | 301 to the corresponding path under `https://mesozoiclabs.com/play/` |
| `/play/missing-scene/` | HTTP 404 with a link back to Playground |
| Choose a theme and decline analytics on a profile, then open its scene and return | Same animal and preferences, no second banner |
| Change animals, reload, use Back and share | Address, title, metadata and profile agree |

A theme saved exclusively in the old subdomain's local storage cannot be read on the parent domain. Existing domain-wide consent cookies still apply. Links with legacy theme fragments remain readable.

## Rollback

For an ordinary release, roll back only the affected Worker and correct its source before the next build. For a failed initial cutover, pause deployments, restore the previous Playground version on its original domain, remove the new path route and restore the previous website version and build triggers. Verify both directions. If visitors have cached the permanent redirects to the new paths, prefer restoring a working Playground build at `/play/` so they do not encounter a redirect cycle.
