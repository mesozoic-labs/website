# Mesozoic Labs website and Playground

[mesozoiclabs.com](https://mesozoiclabs.com) runs two apps from this repository. Both use Node 24 and npm. Install and run each app from its own directory with its own lockfile.

| App | Directory | Production | Cloudflare Worker |
|---|---|---|---|
| Website, animal profiles and Docs (Docusaurus) | Repository root | [Home](https://mesozoiclabs.com/) | `mesozoic-labs` |
| Playground (Vite and Three.js) | [apps/playground](apps/playground/README.md) | [Playground](https://mesozoiclabs.com/play/) | `playground` |

The [simulation and training code](https://github.com/mesozoic-labs/mesozoic-labs) stays in its own repository. See [deployment and migration](DEPLOYMENT.md) for build roots, watch paths, redirects, rollout order and rollback.

## Shared design and routes

Edit [navigation.json](src/data/navigation.json) once for both menus. Use a website-relative `path` for a page. The `playground` entry opens the selected animal's scene when available. The `mobileShortcut` flag keeps Animals visible on phones. Docusaurus also manages the Docs submenu.

[scenes.json](src/data/scenes.json) pairs stable scene slugs with animal IDs and return profiles. The first entry is the default at `/play/`. Keep published slugs stable when changing a display name. See [adding an animal](apps/playground/README.md#add-an-animal-or-a-finer-version-of-one).

Both builds use [shared CSS](src/css/mesozoic.css), [the theme script](src/colorMode.js), [consent logic](src/components/CookieConsent), the [wordmark](static/img/mesozoic-labs.svg), [cookie icon](static/img/cookie.svg), [favicon](static/favicon.ico) and [Apple touch icon](static/apple-touch-icon.png) directly. Each deployment bundles what it needs. No sync command is needed. Both apps read the same `theme` setting in local storage. System clears that key.

Run checks for shared changes in both directories. The [Checks workflow](.github/workflows/checks.yml) selects each affected app and reports one **Web checks** result for the PR.

## Run the website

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
| Model facts, stage criteria and PPO screen budgets | `src/data/species.generated.json` | The species catalog of mesozoic-labs |
| Public land certification verdicts | [Hub reader](worker/hub.ts) and [status file](worker/certification.ts) | The current public Hugging Face commit for each species, embodiment and algorithm |
| Published clean and dashboard replays | [Public replay reader](src/components/AnimalPage/replays.ts) | Cloudflare R2 |
| Training videos and their first frames | `static/videos/*_ppo_*.mp4`, `static/img/posters/` | mesozoic-labs |
| Walk videos | `static/videos/*_reference_walk.mp4`, `static/img/posters/` | The `render_review` scripts of mesozoic-labs |
| Rotating views and cards | `static/videos/turntables/`, `static/img/animals/` | `render_turntables.py` in mesozoic-labs |
| Pictures of the front page and of shared links | `static/img/front/`, `static/img/share/` | Rendered from the robot's CAD files, its simulation model and the animals of mesozoic-skins, [see below](#replace-a-picture-on-the-front-page) and [SOURCES.md](static/img/front/SOURCES.md) |
| Octopus trials and Quetzalcoatlus glide | `src/data/studies/` | `environments/<species>/anatomical/` in mesozoic-labs |
| Footfall and anatomy figures | `docs/models/*/img/` | mesozoic-labs, as listed in `scripts/pull-labs-data.mjs` |
| Text, page layout and other figures | `docs/`, `blog/`, `src/`, `static/img/` | Written here |

Don't edit the generated files by hand. [SOURCES.md](static/img/animals/SOURCES.md) records how each picture was made. Link readers to the current sculpt guide on `mesozoic-skins/main`. For a rendered image, recording or 3D export, cite the exact skins commit in the credits and rebuild instructions.

The [data update](#refresh-the-data-from-mesozoic-labs) checks the [flight guide](docs/flight-models.mdx)'s `validation.json` alongside the two octopus trials. To reproduce the glide, run `python -m environments.quetzalcoatlus_northropi.anatomical.validate` in mesozoic-labs at the revision in `labs-data.json`.

### Hugging Face links

Each model in the land curriculum links to its species repository from **Simulations**, or from the separate Triceratops training page. [`huggingFaceRepository`](src/data/animals.ts) follows the [Labs publisher](https://github.com/mesozoic-labs/mesozoic-labs/blob/main/environments/shared/hub.py) naming convention for anatomical PPO. Use the full species ID even for a short page address. For example, `/animals/triceratops` uses `triceratops_horridus` and links to `mesozoic-labs/triceratops-horridus-anatomical-ppo`.

For octopuses, Quetzalcoatlus and Stegosaurus, link to the species package in `environments/<species>/` on GitHub. Verify new repository links without signing in before adding them. The site needs no access token.

### Featured simulations

Use [Trial and TrialResults](src/components/AnimalPage/Trial.tsx) at the top of each species’ **Simulations** page. Show one playable animal simulation, its guide, code and credits, then four measurements with a source. Explain any difference between the recording and the measured run. Keep [catalog measurements](src/components/AnimalPage/trialReadings.ts) tied to the featured revision. Additional trials, model comparisons and training results follow the measurements.

Animal profiles prefer a reviewed [skin reconstruction](src/components/FossilStudy/ProfileStudy.tsx). A species without a published skin keeps its MuJoCo turntable. An unavailable poster falls back to the simulation model. Inspect in 3D loads the mesh on demand, so the poster still works without WebGL.

When publishing a Playground skin, verify the rights for the lab model and its inputs. Register the mesh and pose in [viewer.ts](src/components/FossilStudy/viewer.ts), the scale in [profileSkins.ts](src/data/profileSkins.ts) and the pinned sources in [Credits.tsx](src/components/FossilStudy/Credits.tsx) and [the media notices](static/licenses/fossil-media.txt). Add the exact profile route to [fossil-cards.json](src/data/fossil-cards.json) with a unique image key, alternative text and credit. Run `node scripts/skin-posters.mjs <image-key>` with Playwright Chromium installed. The profile and share card use the same poster. Keep the simulation recordings and collection turntables separate.

[SimulationPreview](src/components/SimulationPreview) shares the walks across the Triceratops and Stegosaurus profiles, simulation pages and anatomical model guides. The animal profiles can play a walk in the reconstruction viewer. Training results, the MuJoCo turntables and robot designs live under the animal’s **Simulations** link. The shared [species navigation](src/components/AnimalPage/SpeciesNav.tsx) forwards old study fragments and keeps the selected model when moving between pages. The walk posters are stills from the lab’s scripted reference walks. They omit the measurement overlays to leave space for playback controls. Playback shows the full recording. To regenerate the stills from the project root, run

```bash
ffmpeg -ss 7.2 -i static/videos/triceratops_horridus_anatomical_reference_walk.mp4 -vf 'crop=800:344:0:46,pad=800:500:0:18,fillborders=top=18:bottom=138:mode=smear' -frames:v 1 -quality 90 static/img/posters/triceratops_horridus_anatomical_reference_walk.webp
ffmpeg -ss 4.04 -i static/videos/stegosaurus_stenops_anatomical_reference_walk.mp4 -vf 'crop=960:446:0:0,pad=960:600:0:12,fillborders=top=12:bottom=142:mode=smear' -frames:v 1 -quality 90 static/img/posters/stegosaurus_stenops_anatomical_reference_walk.webp
```

Every animal in the collection has a profile, one cited fossil record and a simulations page. [CatalogClip](src/components/AnimalPage/CatalogClip.tsx) features five scripted walks and the Compsognathus standing trial. [ScriptedReplay](src/components/AnimalPage/ScriptedReplay.tsx) loads marine trials only on request. [FlightRecording](src/components/GlideComparison/FlightRecording.tsx) shares the scripted glide and bank correction between the Quetzalcoatlus pages and the model guide. Keep the selected episode, caption, duration, plant revision, source links, [media credits](static/licenses/animal-media.txt) and [render notes](static/img/animals/SOURCES.md) in sync. Cite fossil measurements in the species’ own `fossils.mdx` and distinguish reconstruction choices from preserved evidence.

The trained Triceratops standing preview uses one immutable public episode. Update its [release folder](src/components/AnimalPage/interpretation.ts), measurements and source link together. The Triceratops **Simulations** page, **Movement tests** and the board below use the release reader to check publication status.

### Behavior certification board

[Join in](https://mesozoiclabs.com/collaborate#certification) lists opportunities across land, marine and aerial species. The [Worker](worker/certification.ts) generates [certification-status.json](https://mesozoiclabs.com/certification-status.json) on demand and caches it at the edge for 15 minutes, or one minute after a partial check. Open the page again after that interval to see newly published releases. Changes to model requirements and archived trials arrive with the [model data update](.github/workflows/labs-data.yml).

- `behaviors` has one row per catalog deliverable. The [board and simulation badges](src/data/certification.ts) share the same verdicts. Staged land models use the latest public Hugging Face release for their species and embodiment. Swimmers use the reviewed paired results in the training catalog. The land publisher does not support swim certificates.
- **Ready to contribute** offers preview reviews, replication of provisional results, improvements after verified failures and recertification of retired passes. A missing land stage becomes available only after its parent passes at the same Hub revision. Swimmers begin at Hold. One verified paired pass unlocks the next swim stage and a second distinct passing seed confirms replication. Ask the team about checkpoint access and work in progress.
- **Verify a result** by following **Hugging Face record** to the exact land model commit checked. In the `mesozoic-certification/v2` file, `source` identifies the authority by habitat and on each row. `hubRevision` tracks the public land model revision. `catalogCommit` identifies the requirements and reviewed swim results. Unknown counts and unavailable revisions are null. The file omits training seed IDs, run IDs and checkpoint paths.
- `studies` covers standalone walk and flight tasks. A swimmer’s independent screen is an option inside its own certification task. The historical marine trials remain on the simulations pages, outside the board and status file. Independent training tasks and their default budgets come from `workflow` and `screen_budgets` in the version 7 catalog. [studies.ts](src/data/studies.ts) supplies short notebook runs, scripted checks and guide links. The site reads recorded measurements from the synced validation files. Passing a scripted check does not certify a policy. [Coverage tests](tests/certification.test.mjs) flag a collection animal missing from the board.

Run `npm run build` and `npm run serve` for a local preview. The build generates `build/certification-status.json` with the same code. To refresh that snapshot alone, run `node scripts/certification-status.mjs` after the build. Only public metadata is requested. Offline builds still show the catalog and studies. A mismatched catalog revision or a snapshot older than a day suppresses live recommendations.

### Published replays

The manual publishing workflow selects one episode for each behavior and publishes both views to R2 and Hugging Face. Opening the **Simulations** page of a model in the land curriculum or the legacy Triceratops **Movement tests** requests the public `latest.json` for each anatomical PPO deliverable (`hold`, `recover`, `locomote`, `follow_direction`). For example, the Tyrannosaurus walk uses

```text
https://media.mesozoiclabs.com/replays/tyrannosaurus_rex/anatomical/ppo/locomote/latest.json
https://huggingface.co/mesozoic-labs/tyrannosaurus-rex-anatomical-ppo/tree/main/locomote
```

The reader checks the `mesozoic-replay/v1` identity and the release folder shared by `clean.mp4`, `dashboard.mp4` and `poster.webp`. Each replay shows the recorded plant, or **Plant revision unknown** for earlier releases without it. Opening the replay loads the player with **Clean** selected. **Dashboard** shows that episode with readings. Existing previews, historical recordings and scripted demonstrations remain separate choices, including when a release is missing or invalid.

Allow browser reads from `https://mesozoiclabs.com`, `https://www.mesozoiclabs.com` and any specific preview origin you use in the R2 CORS policy. Allow GET, HEAD and the Range request header. Bypass edge caching of `/latest.json`, including missing responses. The player requests a fresh media pointer on each visit. The certification badge follows the board’s refresh interval, so a recording and the badge may update at different times. Keep release files immutable. All publishing credentials stay outside this website.

#### How release badges work

Training Ops verifies each land group before publishing it to Hugging Face. The [Hub reader](worker/hub.ts) lists public models under `mesozoic-labs` and reads the files for each behavior at that repository’s commit SHA. Anatomical and robot PPO models have separate repositories. The website never reads weights or queries private jobs. Private or gated uploads cannot establish a public pass.

- [Group verification](worker/hubEvidence.ts) checks `<behavior>/release.json` for the species, embodiment, algorithm, behavior, gate, default seed and distinct passing runs. The `replay.json` at the same revision must agree on the release status and seed counts and supply the recorded model revisions. An explicit preview without a group remains a preview. Missing or conflicting evidence cannot earn **Ready**.
- `certified` means one passing training seed. `replicated` means at least two. **Ready** requires enough passing seeds for the release and current catalog, with matching gate kind, physics and policy interface revisions. A visual-only change is compatible.
- To update the board, publish the verified group and replay metadata together in the model repository. Reopen the board after the cache expires and check the revision link. Changes to requirements still arrive through the catalog update. The R2 pointer controls playback only. The site never falls back to a catalog pass, an older release or a video when a Hub check fails.

#### Describe a silent recording

Describe what the animal does and how the episode ends. Include the important dashboard readings and their units. The player shows the movement description in both views, adds the readings in Dashboard, and connects this text to the video for screen readers.

The publisher supplies the plain text fields `description` and `dashboard_summary` in `latest.json`. For an older release without this text, copy its full 64-character `release` value into [replayDescriptions.ts](src/data/replayDescriptions.ts) as the key. Set `description` and `dashboardSummary` on that entry and review the text against both videos before merging. This updates the site without replacing any media.

Each nonempty field from the manifest takes precedence over the corresponding site entry. A replacement recording has its own release ID and never inherits the previous episode’s text. If a description is missing, the player says so.

### Show a work-in-progress replay

Each animal opens on **Overview**. **Behaviors** lists the model’s movements and any recordings under each one. Back and reload restore the tab for that visit and leave all recordings closed. **Ready** means a verified result meets the current model’s certification requirements for that behavior. The other behaviors show **Preview** with a short reason. Scripted trials always show **Preview**.

The plant is the simulated body and its controls. Each land curriculum model shows its current physics, policy interface and visual revisions. Swimmers have a four-stage curriculum with paired tests and separate PPO screens. Walk and glide pages show independent PPO budgets and evaluation metrics. Each replay shows only the revisions documented for the recording. An older physics or policy interface revision gets an **Older plant** label. A visual change alone does not affect compatibility.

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

The catalog, training videos, trials and model figures are committed here, so building the site never needs mesozoic-labs. `labs-data.json` records the source commit. It can stay the same across many upstream commits when the files we use are unchanged. The `--check` option compares the files with the recorded commit. Run the update to check for newer data.

New snapshots require catalog schema 7. The importer reads `workflow` and `screen_budgets` alongside stages, and takes the trial records from `environments/<species>/anatomical/assets/validation.json`. It checks the schema and reads every required file before changing the site. You can still verify a recorded schema 6 snapshot with `--check` against its original source layout.

**Model data from mesozoic-labs** checks upstream `main` daily at 05:23 UTC. You can also run it from the Actions tab on `main`. The workflow opens a pull request when the copied files or their source need updating. It leaves an open `labs-data` pull request alone so you can edit the guides on that branch. Review the training order, prerequisites and pass criteria before merging. The next run picks up any further changes.

By default, enable **Settings → Actions → General → Allow GitHub Actions to create and approve pull requests** in the organization and repository. On the pull request, press **Approve workflows to run** to start the checks.

To start checks automatically, [register a private GitHub App](https://docs.github.com/apps/creating-github-apps/registering-a-github-app/registering-a-github-app) for the organization. Disable webhooks and install it on `mesozoic-labs/website` only. Grant **Contents** read access and **Pull requests** read and write access. Under **Settings → Secrets and variables → Actions** in the repository, save its private key as the secret `LABS_SYNC_APP_PRIVATE_KEY`, then set the variable `LABS_SYNC_APP_CLIENT_ID` to its client ID. The workflow pushes the branch with the built-in token and uses the App only to open the pull request. Remove the variable to return to manual approval of checks.

Run **Model data from mesozoic-labs** on `main` from the Actions tab to test the App. Under **update**, **Verify GitHub App access** requests a short-lived token with the two repository permissions, even when no files changed. If GitHub skips that step on a manual run, check that you saved the client ID as a repository variable.

To refresh the data locally, check out mesozoic-labs next to this repository.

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

[Cloudflare](https://developers.cloudflare.com/workers/ci-cd/builds/) publishes the site. It runs `npm run build` for changes to the website or its shared inputs. Then it publishes `main` and gives every other branch a preview address of its own. [cloudflare.config.ts](cloudflare.config.ts) says what it publishes. [worker/videos.ts](worker/videos.ts) lets browsers jump inside the videos, which turning an animal needs. If a build fails, the site stays as it was and a branch gets no new preview. The build starts with the type check and the unit tests, so code that fails them isn't published.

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

Cloudflare builds of `main` use the shared default measurement ID. Set the same `GA_MEASUREMENT_ID` in both Workers under **Settings > Build > Build variables and secrets** to change streams. Branch previews stay off. For local tests, use `GA_MEASUREMENT_ID=G-A11YTEST npm run build` and intercept requests to Google. Localhost uses origin-local storage. To test the shared cookie, map the HTTPS production host to both local builds in an isolated browser context. Serve `/play/*` from `apps/playground/dist/` and the other paths from `build/`.

Keep **Page changes based on browser history events** enabled in GA4 under **Admin > Data streams > the site > Enhanced measurement > Page views > Show advanced settings**. This counts navigation on both sites without extra page-view events.

### Measuring the fossil-to-project journey

The site uses GA4's existing `page_view` for visits to a fossil record, a simulation or `/robot`. After consent the [journey module](src/clientModules/journey.ts) also sends four events. No new cookie or visitor ID is needed.

| Event | When it fires | Event parameters |
| --- | --- | --- |
| `fossil_walk_click` | The reader chooses **Watch the simulated walk** on a fossil page. Tab and footer visits are still counted by page views. | `animal` |
| `fossil_trial_click` | The reader follows the main fossil page link to a balance, robot, flight, arm or swimming trial. | `animal` |
| `simulation_play` | A featured video starts playing on a profile, simulation page or model guide, or an on-demand marine GIF loads after Play. Counted once per clip per page visit, even after pauses, buffering or fragment jumps. | `animal`, `clip` |
| `project_github_click` | A visitor follows a link to either engineering repository, including files and guides. This excludes website media credits, skins and the organization page. | `repository` |

In GA4 **Admin → Custom definitions**, register the event-scoped dimensions `animal` (the public profile slug), `clip` (walk, balance, dashboard, arm, swim, glide, bank) and `repository` (mesozoic-labs, triceratops-robot) to break down the events. Event totals work without those dimensions. Use **Realtime** to confirm collection after deployment. Keep automated checks on the test ID. Previews intentionally send nothing.

1. In **Explore**, segment sessions by **Landing page** matching `^/animals/[a-z_]+/fossils/?$` or equal to a single path such as `/animals/triceratops/fossils`. To isolate organic traffic, filter **Session default channel group** to **Organic Search**. Include **Session source** = `google` for Google alone.
2. For each animal, compare sessions reaching its `/simulations` path, playing its clip, visiting `/robot` or clicking a project link against all sessions in the same landing segment. Use **Sessions** and a session segment per outcome. Count each outcome independently because visitors can play on the profile or go straight to GitHub. Avoid summing custom clicks and Enhanced measurement's outbound `click`.
3. For the ordered journey, use a closed **Funnel exploration** with indirectly following steps, allowing other actions in between. Start with the fossil `page_view`, then the matching simulations `page_view`, `simulation_play`, the `/robot` page view and `project_github_click`. Use **Page path** for page steps. This funnel counts users. A click does not prove a visit, star or contribution on GitHub.
4. For returning visitors, break down **Total users** by **New / returning** on simulation and robot pages. This shows return visits to the site. To check return to a particular page, use a cohort with that path in both inclusion and return criteria. All reports reflect consenting traffic only.

## Versions

Every merge into `main` goes live, with or without a new version number. [CHANGELOG.md](CHANGELOG.md) says what the numbers mean and what changed in each version. When you change something that a visitor would notice, add a line under **Unreleased** there.

To make a new version, put these two changes into a pull request:

1. Run `npm version minor --no-git-tag-version`, with `patch` or `major` instead of `minor` if that fits better.
2. In `CHANGELOG.md`, put a heading with the new number and the date right under `## [Unreleased]`, for example `## [1.1.0] - 2027-01-15`.

After the merge, GitHub runs the checks once more. Then it makes the tag `1.1.0` and a [release](https://github.com/mesozoic-labs/website/releases) with that part of the changelog. `npm test` fails if the number and the changelog don't match.

## License

[MIT](LICENSE). The font Mona Sans has [a license of its own](static/licenses/mona-sans.txt).
