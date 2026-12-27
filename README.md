# Mesozoic Labs website

The source of [mesozoiclabs.com](https://mesozoiclabs.com): the animal collection with its 3D explorer, 3D models to play with, the build guides of the robots, the build journal and the documentation of the training models. It is a [Docusaurus](https://docusaurus.io) site with [three.js](https://threejs.org) for the 3D views.

The simulations and training code are in [mesozoic-labs](https://github.com/mesozoic-labs/mesozoic-labs).

## Run it

You need Node 24 (22.19 or later also works).

```sh
npm ci
npm start            # local site that reloads as you edit
```

Before you open a pull request, run the checks that the [workflow](.github/workflows/checks.yml) runs:

```sh
npm run build        # type check, unit tests, build, checks of the built pages, packing for Cloudflare
npm run test:a11y    # needs two browsers, see ACCESSIBILITY.md
```

`npx tsc --noEmit` runs only the type check and `npm test` only the unit tests. `npm run serve` shows the built site, and `npx cf dev` shows it the way Cloudflare serves it. [ACCESSIBILITY.md](ACCESSIBILITY.md) lists the browser tests and the checks to make by hand.

## Where the data comes from

| What | Where it is here | Where it comes from |
|---|---|---|
| Model facts, stages and pass criteria | `src/data/species.generated.json` | The species catalog of mesozoic-labs |
| Training videos and their first frames | `static/videos/*_ppo_*.mp4`, `static/img/posters/` | mesozoic-labs |
| Walk videos | `static/videos/*_reference_walk.mp4`, `static/img/posters/` | The `render_review` scripts of mesozoic-labs |
| Rotating views and cards | `static/videos/turntables/`, `static/img/animals/` | `render_turntables.py` in mesozoic-labs |
| 3D models and their sizes | `static/models/`, `src/data/modelDimensions.generated.json` | `export_specimens.py` in mesozoic-labs |
| Animals and robots to play with | `static/exhibits/` | mesozoic-skins, mesozoic-labs and triceratops-robot, [see below](#add-an-animal-or-a-robot-to-play) |
| Build guides | `guides/` | The robots' own repositories, [see below](#refresh-the-build-guide) |
| Octopus trials | `src/data/studies/` | `examples/` in mesozoic-labs |
| Footfall and anatomy figures | `docs/models/*/img/` | mesozoic-labs, as listed in `scripts/pull-labs-data.mjs` |
| Text, page layout and other figures | `docs/`, `blog/`, `src/`, `static/img/` | Written here |

Don't edit the generated files by hand. [SOURCES.md](static/img/animals/SOURCES.md) records how each picture was made.

### Refresh the data from mesozoic-labs

A copy of the catalog, the training videos, the octopus trials and the model pages' figures is committed here, so building the site never needs mesozoic-labs. `labs-data.json` records which commit the copy comes from.

Run the workflow **Model data from mesozoic-labs** from the Actions tab. It opens a pull request when something changed. It also looks once a week, and brings new robot designs for `/play`. Its checks start when you press **Approve workflows to run**. If a check fails, a page here still describes the old data: add the change to the same pull request. If `npm test` refuses a robot's new design, delete that design and take `source` out of the robot's `exhibit.json` until the robot is repaired in mesozoic-labs. Then put `source` back and copy the data by hand, as below.

It needs one setting, first in the organization and then in this repository: **Settings > Actions > General > Allow GitHub Actions to create and approve pull requests**.

To do the same by hand, with mesozoic-labs checked out next to this repository:

```sh
git -C ../mesozoic-labs pull              # an old copy of it would bring old data back
node scripts/pull-labs-data.mjs           # copy its current commit
node scripts/pull-labs-data.mjs --check   # compare the copy with the recorded commit
```

### Refresh the build guide

The pages under `/builds` show a copy of each robot's build guide. The guide is written in the robot's own repository, and its `docs/site.yaml` says which files belong to it. The copy in `guides/` is the same byte for byte. Don't edit it here, because the next copy brings the old text back. `copy.json` in each robot's folder records the commit.

Run the workflow **Build guides of the robots** from the Actions tab. It opens a pull request for each robot whose guide changed, with everything in it that builders have to know. It also looks once a week. For a "Stop" don't wait for Monday: run it yourself, and merge its pull request the same day. It needs the same setting as the workflow above, and its checks also start when you press **Approve workflows to run**.

If the site can't show something in the guide, the workflow fails and names the file and the line. Repair it in the robot's repository.

To do the same by hand, with triceratops-robot checked out next to this repository:

```sh
git -C ../triceratops-robot pull
node scripts/take-guide.mjs triceratops --from triceratops-robot=../triceratops-robot           # copy its current commit
node scripts/take-guide.mjs triceratops --from triceratops-robot=../triceratops-robot --check   # compare the copy with the recorded commit
```

A copy comes only from a commit on GitHub's main branch. For a look at a guide that isn't there yet, add `--draft`. Its pages then say that they are a draft, search engines are told to leave them out, and the check in GitHub Actions stays red until you take the copy again without it.

A commit that is older than the copy is refused, because a "Stop" for builders could vanish with it. Pull first. If you really want the older one, add `--back`.

### Add an animal or a robot to Play

Every folder in `static/exhibits/` is a page under `/play` that asks one question. To add one, add a folder. The page, the row of questions at its top and the link on the animal's own page then appear by themselves.

`toy` in `exhibit.json` sets the kind of question. With `balance`, an animal loses its tail and falls. With `push`, visitors push a robot over.

| File in the folder | What it holds | Who makes it |
|---|---|---|
| `exhibit.json` | The texts and their sources | You. [types.ts](src/components/PlayPage/types.ts) explains each entry |
| `model.glb`, `body.json` | An animal, what its parts weigh and where its feet are | `scripts/export-exhibit.mjs` |
| `designs/2026-12-11.xml` | A robot, named after the day its file last changed in mesozoic-labs | The weekly job above |
| `skin.glb` | A robot's skin, if it has one | `scripts/export-exhibit.mjs` |
| `poster.webp`, `poster-dark.webp`, `share.jpg` | Still pictures: what visitors see until the 3D model is there, and the preview of a shared link | `scripts/exhibit-pictures.mjs` |

You need two things once: Git LFS before you clone mesozoic-skins, and a browser for the pictures (`npx playwright install chromium`).

**A more detailed version of an animal.** Export it into the same folder again, then take its pictures again:

```sh
node scripts/export-exhibit.mjs ../mesozoic-skins/tyrannosaurus_rex/adult.xml static/exhibits/tyrannosaurus_rex
node scripts/exhibit-pictures.mjs tyrannosaurus_rex
```

The export prints its weight, how fast it walks and how far its balance point is in front of the model's zero point, which in the T. rex is at its hips. Check that its `exhibit.json` still names the right numbers and [SOURCES.md](static/exhibits/SOURCES.md) the right commit.

However detailed the model is, the export keeps about 50,000 triangles, so that the page loads quickly on a phone. The top of the script lists the options that change this.

**A new animal.** Export its MuJoCo model from mesozoic-skins or mesozoic-labs into a new folder, as above. Copy `exhibit.json` from the T. rex, change its texts and `page`, and remove `order`, so that the page comes last. `npm start` shows it. Take its pictures at the end.

**A new version of a robot.** Its `exhibit.json` names its file in mesozoic-labs as `source`. When that file changes, the weekly job adds it as another design and opens a pull request. Visitors can then compare the designs. If the new one looks different, take the pictures again. Delete the older ones you no longer want to show.

**A new robot.** Copy `exhibit.json` from the Triceratops robot, change its texts, `page` and `source`, and remove `order`. Once the robot's file is on the main branch of mesozoic-labs, copy the data [by hand](#refresh-the-data-from-mesozoic-labs). That puts the file into `designs/`, together with all other new data. To look at it earlier, put a copy of the file into `designs/` yourself, and delete that copy before you run the script. Take the pictures at the end. This works for a robot that is described in a single file, that its motors hold up and that falls more easily sideways than forward. A file that names other files, such as meshes, can't be shown yet.

`npm test` checks every folder. It says, for example, if an animal can't stand, if a robot falls over by itself or if a skin doesn't fit a new design. [SOURCES.md](static/exhibits/SOURCES.md) records how each model was made.

### Add a robot to Build

`src/data/robots.json` lists the robots. Until a robot has a guide, `plan` says in a sentence or two what is planned, and `/builds` shows that.

1. Write the guide in the robot's own repository. [What a second robot needs](https://github.com/mesozoic-labs/triceratops-robot/blob/main/docs/for-other-robots.md#show-it-on-the-website) explains how, and how two robots share the chapters of the motor rig.
2. In `src/data/robots.json`, give the robot its `repository` and its `letters`, the two that its part numbers begin with, and remove `plan`.
3. In `static/_redirects`, remove the two lines that send the robot's address to its place on `/builds`, and send its long name to its own page. `npm test` says which lines it expects.
4. Take the first copy [by hand](#refresh-the-build-guide), into the same pull request. Without it the site doesn't build.

Its pages, menu, addresses, ticks and downloads and the links from its animal and its toy then appear by themselves. `animal` and `toy` in the list say which ones those are.

`tests/fixtures/guides/` holds three invented robots, which the tests build pages from. To see them, run `node tests/make-guides.mjs ../invented-robots` and then `GUIDES_FROM=../invented-robots npm start`.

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

Visitors are counted with Google Analytics, and only after they accept cookies. Only Cloudflare's builds of `main` count visits. To use another Google Analytics property, set `GA_MEASUREMENT_ID` in the Worker under **Settings > Build > Build variables and secrets**. Google's script counts page changes inside the site by itself. For that, **Page changes based on browser history events** has to stay on in the property, under **Admin > Data streams > the site > Enhanced measurement > Page views > Show advanced settings**. It is on by default.

## Versions

Every merge into `main` goes live, with or without a new version number. [CHANGELOG.md](CHANGELOG.md) says what the numbers mean and what changed in each version. When you change something that a visitor would notice, add a line under **Unreleased** there.

To make a new version, put these two changes into a pull request:

1. Run `npm version minor --no-git-tag-version`, with `patch` or `major` instead of `minor` if that fits better.
2. In `CHANGELOG.md`, put a heading with the new number and the date right under `## [Unreleased]`, for example `## [1.1.0] - 2027-01-15`.

After the merge, GitHub runs the checks once more. Then it makes the tag `1.1.0` and a [release](https://github.com/mesozoic-labs/website/releases) with that part of the changelog. `npm test` fails if the number and the changelog don't match.

## License

[MIT](LICENSE), except for `guides/`. Those are copies from the robots' repositories and keep the licenses that stand there.
