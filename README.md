# Mesozoic Labs website

The source of [mesozoiclabs.com](https://mesozoiclabs.com): the front page about our *Triceratops* robot, the animal collection, the blog and the documentation of the training models. It is a [Docusaurus](https://docusaurus.io) site.

The simulations and training code are in [mesozoic-labs](https://github.com/mesozoic-labs/mesozoic-labs). The [playground](https://play.mesozoiclabs.com), where the animals walk through a 3D landscape, has [a repository of its own](https://github.com/mesozoic-labs/playground) too, which says how to add an animal there. The menu and the front page here lead to it, and so do the old addresses under `/play`, as listed in [_redirects](static/_redirects).

Profiles and collection cards link to the scenes listed in [src/data/links.ts](src/data/links.ts). When adding a scene, set `profile` in the playground’s `walkers/ANIMAL/about.json` to the full URL of the collection profile. Check that the two links lead back to each other.

## Shared design

Edit [navigation.json](src/data/navigation.json) to change the main menu on both sites. The order is shared. Use a site-relative `path` for website pages. The `playground` item opens the current animal's scene when possible and `mobileShortcut` keeps Animals visible on phones. The website keeps its Docs submenu. Playground renders the same items into its own HTML at build time.

Run `npm run sync:design` in the adjacent Playground checkout and include the updated copy there. Its daily [shared design check](https://github.com/mesozoic-labs/playground/actions/workflows/shared-design.yml) reports differences between the two main branches.

The [favicon](static/favicon.ico) and [Apple touch icon](static/apple-touch-icon.png) are shared with Playground. The touch icon is a 180 × 180 PNG rendered from [the Triceratops mark](static/img/logo.svg) on white. Both sites version the favicon link from the file contents so a new icon gets a new URL.

[mesozoic.css](src/css/mesozoic.css), the [color mode script](src/colorMode.js), the [consent scripts](src/components/CookieConsent) (`headScript.ts` and `consent.ts`) and the [wordmark](static/img/mesozoic-labs.svg) are the originals for both sites. Use the shared colors, type, header dimensions, focus ring and turn controls on both. Keep scene lighting in the respective stylesheets. With the two checkouts side by side, run `npm run sync:design` and `npm run check:design` in Playground after changing any of these files. Include the updated files in the Playground change.

Both sites follow the system by default. Docusaurus stores an explicit Light or Dark choice in local storage under `theme`. Playground uses the same key on its own origin. When visitors follow a link between the sites, the inline script passes the choice in a temporary URL fragment and restores any section anchor before the page renders.

## Run it

You need Node 24 (22.19 or later also works).

```sh
npm ci
npm start            # local site that reloads as you edit
```

Run `npm run check` for ESLint, Prettier, strict TypeScript and unit tests. Use `npm run lint` to check code and React Hooks, `npm run typecheck` for the compiler alone and `npm run format` to apply Prettier to JavaScript and TypeScript. Generated files and build output stay untouched.

For the full [pull request checks](.github/workflows/checks.yml), run

```sh
npm run lint && npm run format:check
GA_MEASUREMENT_ID=G-A11YTEST npm run build   # type check, unit tests, build and Cloudflare packaging
npm run test:a11y    # needs two browsers, see ACCESSIBILITY.md
```

`npx tsc --noEmit` runs only the type check and `npm test` only the unit tests. `npm run serve` shows the built site, and `npx cf dev` shows it the way Cloudflare serves it. [ACCESSIBILITY.md](ACCESSIBILITY.md) lists the browser tests and the checks to make by hand.

## Dependency updates

The website uses [two TypeScript packages](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/#running-side-by-side-with-typescript-60). The `@typescript/native` alias provides TypeScript 7 for `tsc`. The `typescript` alias provides the TypeScript 6 API for ESLint and the test loader. Keep both until those tools support the new API.

[Dependabot](.github/dependabot.yml) checks npm packages and GitHub Actions on Mondays. React and React DOM have their own group because their versions must match. For other packages, Dependabot groups minor and patch updates by ecosystem and opens individual pull requests for major upgrades. Review the changes and wait for CI and the Cloudflare preview before merging.

GitHub manages **Dependabot alerts** and **Dependabot security updates** separately under the repository's security settings. When enabled, security fixes can arrive before the next weekly check.

Miniflare `5.20261217.1` pins `ws` to `8.23.1`. The npm override applies only to that Miniflare version. When upgrading Cloudflare's tools, check `npm ls ws` and remove the override once the upstream dependency includes the fix.

## Where the data comes from

| What | Where it is here | Where it comes from |
|---|---|---|
| Model facts, stages and pass criteria | `src/data/species.generated.json` | The species catalog of mesozoic-labs |
| Published clean and dashboard replays | [Public replay reader](src/components/AnimalPage/replays.ts) | The approved release on Cloudflare R2 and Hugging Face |
| Training videos and their first frames | `static/videos/*_ppo_*.mp4`, `static/img/posters/` | mesozoic-labs |
| Walk videos | `static/videos/*_reference_walk.mp4`, `static/img/posters/` | The `render_review` scripts of mesozoic-labs |
| Rotating views and cards | `static/videos/turntables/`, `static/img/animals/` | `render_turntables.py` in mesozoic-labs |
| Pictures of the front page and of shared links | `static/img/front/`, `static/img/share/` | Rendered from the robot's CAD files, its simulation model and the animals of mesozoic-skins, [see below](#replace-a-picture-on-the-front-page) and [SOURCES.md](static/img/front/SOURCES.md) |
| Octopus trials | `src/data/studies/` | `examples/` in mesozoic-labs |
| Footfall and anatomy figures | `docs/models/*/img/` | mesozoic-labs, as listed in `scripts/pull-labs-data.mjs` |
| Text, page layout and other figures | `docs/`, `blog/`, `src/`, `static/img/` | Written here |

Don't edit the generated files by hand. [SOURCES.md](static/img/animals/SOURCES.md) records how each picture was made.

### Hugging Face links

Each animal header links to one species repository across both tabs and all model views. [`huggingFaceRepository`](src/data/animals.ts) follows the [Labs publisher](https://github.com/mesozoic-labs/mesozoic-labs/blob/main/environments/shared/hub.py) naming convention for anatomical PPO. Use the full species ID even for a short page address. For example, `/animals/triceratops` uses `triceratops_horridus` and links to `mesozoic-labs/triceratops-horridus-anatomical-ppo`.

Links appear even for planned or private repositories, including standalone studies. Visitors gain access when the corresponding repository becomes public. The site never checks Hugging Face for availability and needs no token.

### Published replays

The manual publishing workflow selects one episode for each behavior and publishes both views to R2 and Hugging Face. Opening **Behaviors** requests the public `latest.json` for each anatomical PPO deliverable (`hold`, `recover`, `locomote`, `follow_direction`). For example, the Tyrannosaurus walk uses

```text
https://media.mesozoiclabs.com/replays/tyrannosaurus_rex/anatomical/ppo/locomote/latest.json
https://huggingface.co/mesozoic-labs/tyrannosaurus-rex-anatomical-ppo/tree/main/locomote
```

The reader checks the `mesozoic-replay/v1` identity and the release folder shared by `clean.mp4`, `dashboard.mp4` and `poster.webp`. Each replay shows the recorded plant, or **Plant revision unknown** for earlier releases without it. Opening the replay loads the player with **Clean** selected. **Dashboard** shows that episode with readings. Existing previews, historical recordings and scripted demonstrations remain separate choices, including when a release is missing or invalid.

Allow browser reads from `https://mesozoiclabs.com`, `https://www.mesozoiclabs.com` and any specific preview origin you use in the R2 CORS policy. Allow GET, HEAD and the Range request header. Bypass edge caching of `/latest.json`, including missing responses. Reopen **Behaviors** after publishing to refresh both the badge and recording without a site build. The browser requests a fresh pointer on each visit. Keep release files immutable. All publishing credentials stay outside this website.

#### How release badges work

The badge and player share one response per behavior. Training Ops verifies the models before publishing. After verifying the Hugging Face commit it updates the website's `latest.json` with the same content as the behavior's `replay.json`. The website reads that public response from the configured media host, even when the weights are private.

- `status: "preview"` always shows **Preview**, including reconstructed dashboards and previews where every original test passed.
- `status: "certified"` means one passing training seed. `status: "replicated"` means at least two. **Ready** requires positive integer counts in `certification.passing_seeds` and `certification.required_seeds`, enough passing seeds for both the release and current catalog, and matching physics and policy interface revisions. A visual-only change is compatible.
- A playable release with a missing or inconsistent verdict shows **Preview**. Replaying a video, reading its description or pooling results from other releases cannot establish certification.
- Without a valid replay response the page falls back to the catalog's verified results and local recordings. Robots and scripted studies never request anatomical releases.

#### Describe a silent recording

Describe what the animal does and how the episode ends. Include the important dashboard readings and their units. The player shows the movement description in both views, adds the readings in Dashboard, and connects this text to the video for screen readers.

The publisher supplies the plain text fields `description` and `dashboard_summary` in `latest.json`. For an older release without this text, copy its full 64-character `release` value into [replayDescriptions.ts](src/data/replayDescriptions.ts) as the key. Set `description` and `dashboardSummary` on that entry and review the text against both videos before merging. This updates the site without replacing any media.

Each nonempty field from the manifest takes precedence over the corresponding site entry. A replacement recording has its own release ID and never inherits the previous episode’s text. If a description is missing, the player says so.

### Show a work-in-progress replay

Each animal opens on **Overview**. **Behaviors** lists the model’s movements and any recordings under each one. Back and reload restore the tab for that visit and leave all recordings closed. **Ready** means a verified result meets the current model’s certification requirements for that behavior. The other behaviors show **Preview** with a short reason. Scripted trials always show **Preview**.

The plant is the simulated body and its controls. Each training model shows its current physics, policy interface and visual revisions. Each replay shows only the revisions documented for the recording. An older physics or policy interface revision gets an **Older plant** label. A visual change alone does not affect compatibility.

To share a trial before a model is ready, include a public, silent MP4 in `static/videos/` with a unique name starting with `preview-`. Add one entry to the `replayPreviews` array in [src/data/replayPreviews.ts](src/data/replayPreviews.ts) in the same pull request. For example, a walking trial might use

```ts
{
  species: 'tyrannosaurus_rex',
  embodiment: 'anatomical',
  stage: 'locomote',
  path: '/videos/preview-rex-walk.mp4',
  description: 'The model takes three steps before losing its balance.',
},
```

Use the species, embodiment and stage ID from the [catalog](src/data/species.generated.json). Describe what actually happens in the clip. If available, copy the recorded `physics_revision`, `policy_interface_revision` and `visual_revision` into an optional `plant` object from that stage’s `plant_identity.json`. Leave it out if you cannot confirm the recording’s version. The site will say **Plant revision unknown**. The build checks the identifiers, revision numbers and file. Review **Preview · Not ready yet** on the branch before merging. To replace a preview, update its entry. To retire it, remove the entry and its unused file.

Previews are public, including on the branch. This website-only option leaves the model data, release channels and [behavior badge](#how-release-badges-work) unchanged. “No certification on record” means the catalog contains no matching certification evidence.

### Refresh the data from mesozoic-labs

A copy of the catalog, the training videos, the octopus trials and the model pages' figures is committed here, so building the site never needs mesozoic-labs. `labs-data.json` records which commit the copy comes from.

Run the workflow **Model data from mesozoic-labs** from the Actions tab. It opens a pull request when something changed. It also looks once a week. Its checks start when you press **Approve workflows to run**. If a check fails, a page here still describes the old data: add the change to the same pull request.

It needs one setting, first in the organization and then in this repository: **Settings > Actions > General > Allow GitHub Actions to create and approve pull requests**.

To do the same by hand, with mesozoic-labs checked out next to this repository:

```sh
git -C ../mesozoic-labs pull              # an old copy of it would bring old data back
node scripts/pull-labs-data.mjs           # copy its current commit
node scripts/pull-labs-data.mjs --check   # compare the copy with the recorded commit
```

### Replace a picture on the front page

The front page shows the pictures in `static/img/front/`. To replace one, make the new picture at least 2880 pixels wide and give it the old name, for example:

```sh
node scripts/front-pictures.mjs leg=../new-leg.png
```

This saves it in both sizes that the page needs. It also takes the pictures again that appear when someone shares a link. It needs a browser once: `npx playwright install chromium`.

| Name | What it shows | Shape | Background |
|---|---|---|---|
| `alive-wide` and `half-wide` | The first screen: the living animal, and the same picture with the rear half of the robot | 16:9 | Calm sky behind the headline |
| `alive-tall` and `half-tall` | The same two for upright windows. 1060 pixels of width are enough | 3:5 | Calm sky in the upper half |
| `scale` | The robot and the animal at their real sizes | 16:9 | `#e3e4e4` |
| `leg` | What we're designing now | 16:9 | Black |
| `rig` | What comes next | 1.63:1 | `#e3e4e4` |
| `head` | Another part that people can help with | 16:9 | Black |

- Leave the left half empty. The words stand there. Phones show only a square from the right side.
- The two pictures of a pair have to match exactly, except for the robot. If the edge between animal and robot moves, change `CUT` in [FrontPage](src/components/FrontPage/index.tsx).
- The film `leg-together` (`.mp4` and `.webm`) has to end in exactly the picture of the leg. If there is no new film, delete `film="leg-together"` in [index.tsx](src/pages/index.tsx).
- The words are in [index.tsx](src/pages/index.tsx) too. Check that the caption still says what is a design, what is a simulation and what isn't built yet, and that `alt` still describes the picture.

## Publishing

[Cloudflare](https://developers.cloudflare.com/workers/ci-cd/builds/) publishes the site. It watches this repository and runs `npm run build` for every push. Then it publishes `main` and gives every other branch a preview address of its own. [cloudflare.config.ts](cloudflare.config.ts) says what it publishes. [worker/videos.ts](worker/videos.ts) lets browsers jump inside the videos, which turning an animal needs. If a build fails, the site stays as it was and a branch gets no new preview. The build starts with the type check and the unit tests, so code that fails them isn't published.

The Worker needs these commands, under **Settings > Build**:

| Setting | Command |
|---|---|
| Build command | `npm run build` |
| Deploy command | `npx cf deploy --prebuilt --force` |
| Preview command | `npx cf previews deploy` |

Without `--force`, `cf` refuses to publish after someone changed the Worker in the dashboard. With it, the settings in this repository win. The domain isn't one of them, so it stays.

The browser tests run only in GitHub Actions, and Cloudflare doesn't wait for them. Merge a pull request only when its checks are green.

To go back to what was live before, open the Worker `mesozoic-labs` in the Cloudflare dashboard, go to **Deployments**, select the three dots next to it and **Rollback**. Then repair `main`, because the next push publishes it again.

The website and Playground share a Google Analytics 4 stream. Google loads only after acceptance. On HTTPS production hosts, `mesozoic_cookie_consent` remembers either answer on `mesozoiclabs.com` for up to 180 days. A previous website-only refusal is preserved. Visitors who accepted website-only tracking are asked once about both sites. See the [privacy policy](docs/privacy.md).

Cloudflare builds of `main` use the shared default measurement ID. Set the same `GA_MEASUREMENT_ID` in both Workers under **Settings > Build > Build variables and secrets** to change streams. Branch previews stay off. For local tests, use `GA_MEASUREMENT_ID=G-A11YTEST npm run build` and intercept requests to Google. Localhost uses origin-local storage. To test the shared cookie, route both HTTPS production hostnames to the test builds in an isolated browser context.

Keep **Page changes based on browser history events** enabled in GA4 under **Admin > Data streams > the site > Enhanced measurement > Page views > Show advanced settings**. This counts navigation on both sites without extra page-view events.

## Versions

Every merge into `main` goes live, with or without a new version number. [CHANGELOG.md](CHANGELOG.md) says what the numbers mean and what changed in each version. When you change something that a visitor would notice, add a line under **Unreleased** there.

To make a new version, put these two changes into a pull request:

1. Run `npm version minor --no-git-tag-version`, with `patch` or `major` instead of `minor` if that fits better.
2. In `CHANGELOG.md`, put a heading with the new number and the date right under `## [Unreleased]`, for example `## [1.1.0] - 2027-01-15`.

After the merge, GitHub runs the checks once more. Then it makes the tag `1.1.0` and a [release](https://github.com/mesozoic-labs/website/releases) with that part of the changelog. `npm test` fails if the number and the changelog don't match.

## License

[MIT](LICENSE). The font Mona Sans has [a license of its own](static/licenses/mona-sans.txt).
