# Playground

Watch the animals of [Mesozoic Labs](https://mesozoiclabs.com) move through their landscape in 3D. Turn the view, come closer, or switch to another animal. On land, the small robot that we're building walks along, so far only in simulation.

![A Triceratops walks through a misty floodplain](walkers/triceratops_horridus/share.jpg)

## Run it

Run the commands below from `apps/playground/` in a full checkout of [the website repo](../../README.md). Open `/play/` on the Vite development server. Use Node 24.11 or later on the Node 24 LTS line. Node 22.19 or later on the Node 22 LTS line also works.

```sh
npm ci
npm start                          # shows the address, and reloads as you edit
```

Run `npm run check` for ESLint, Prettier, strict TypeScript and unit tests. Use `npm run lint` for ESLint, `npm run typecheck` for the compiler alone and `npm run format` to apply Prettier to JavaScript and TypeScript. ESLint uses Babel to parse TypeScript 7 syntax. The TypeScript compiler checks types, undeclared names and unused declarations. Edit shared files once at the repository root.

For the [browser checks](../../.github/workflows/checks.yml), run

```sh
npm run build                      # types, files and words, then the finished site in dist/
npx playwright install chromium webkit    # once
npm run test:browser
```

The [consent test](#cookies-and-analytics) needs a separate build with a test measurement ID.

### Python tools

The Python helpers in `tools/` use Ruff for linting and formatting. In a Python virtual environment, run

```sh
python -m pip install -r requirements-lint.txt
ruff check tools
ruff format --check tools
```

Use `ruff format tools` to apply formatting. These checks run in CI without loading the 3D or simulation libraries. Running the site only needs Node.

## Dependency updates

[Dependabot](../../.github/dependabot.yml) checks npm packages, GitHub Actions and the Ruff pin in `requirements-lint.txt` on Mondays. It groups minor and patch updates by ecosystem and opens separate pull requests for major upgrades. Review the changes and wait for CI and the Cloudflare preview before merging.

GitHub manages **Dependabot alerts** and **Dependabot security updates** separately under the repository's security settings. When enabled, security fixes can arrive before the next weekly check.

Miniflare `5.20261217.1` pins `ws` to `8.23.1`. The npm override applies only to that Miniflare version. When upgrading Cloudflare's tools, check `npm ls ws` and remove the override once the upstream dependency includes the fix.

## Shared design

The [shared menu](../../src/data/navigation.json), [scene registry](../../src/data/scenes.json), [CSS](../../src/css/mesozoic.css), [color mode](../../src/colorMode.js), [consent logic](../../src/components/CookieConsent) and brand assets come from the website directly. Both builds work independently from one checkout. The browser uses one theme preference and one consent choice across the website and `/play/`.

## What is where

| Folder | What is in it |
|---|---|
| `walkers/` | A folder for each animal and for the robot: its 3D file, what was measured, its words and its first pictures |
| `places/` | A folder for each landscape: its land, its plants, its light and its air |
| `src/` | The page and the 3D view, in TypeScript with [three.js](https://threejs.org) |
| `tools/` | The scripts that make the files in `walkers/` and `places/` |
| `tests/` | The checks |

Each animal folder has one entry in the shared scene registry. Its ID matches an anatomical model in
the [Labs catalog](../../src/data/species.generated.json). Only species with a prepared 3D scene appear
in the Playground. The robot is a companion in the land scenes.

## Add an animal, or a finer version of one

The animals are built in [mesozoic-skins](https://github.com/mesozoic-labs/mesozoic-skins). Take one from a release. The **Sources** link in each animal’s `about.json` follows its `sculpt` guide on `main`. To reproduce the shipped model, check out the exact `skinCommit` recorded beside that link.

1. Build it there: `make.py` of the animal writes its skin and its textures into `build/ANIMAL`.
2. Make the folder `walkers/ANIMAL/` with two files. Copy them from the animal that is most like it:
   - `about.json`: its name, its facts, its place and the first look at it. [`src/walkers.ts`](src/walkers.ts) explains every entry.
   - `skin.json`: how fine its 3D file gets. [`tools/walker.mjs`](tools/walker.mjs) explains every entry. The parts are those that `adult.xml` lists as `<skin>`.
3. Make its 3D file, and its footprints if it walks:

   ```sh
   node tools/walker.mjs ANIMAL ../../../mesozoic-skins/ANIMAL/adult.xml ../../../mesozoic-skins/build/ANIMAL
   node tools/soles.mjs ANIMAL
   ```

4. Register its folder ID, permanent URL slug and return profile slug in [scenes.json](../../src/data/scenes.json). Use `null` for an unpublished profile. The first animal is the default. Both the website and the viewer read this list.
   Look at it with `npm start`. Change `"view"` and `"tall"` in `about.json` until no words lie on it, in a wide window and in a tall one.
5. Make its first pictures with `npm run pictures -- ANIMAL`.
6. Run the checks. `npm run build` says what is missing, too old or too large for a phone. After it, `npm run test:browser` tries the whole page.

For a finer version, change `skin.json`, or take the newer release and update both `madeFrom` and `skinCommit` in `about.json`. Get the full commit with `git rev-parse HEAD` in the skins checkout. Then go on from step 3.

### Reproduce the Quetzalcoatlus glide

The [flight rig](https://github.com/mesozoic-labs/mesozoic-skins/tree/a0e9a5cd9db83ef5c7ac73481c3bf098044c4ab8/quetzalcoatlus_northropi/sculpt)
uses the same shoulder joints as the [MuJoCo model](https://github.com/mesozoic-labs/mesozoic-labs/tree/main/environments/quetzalcoatlus_northropi).
Check out both repositories beside `website`. Use the Labs commit in [labs-data.json](../../labs-data.json)
and the skins commit in [about.json](walkers/quetzalcoatlus_northropi/about.json). Build the skin following
its guide, keeping `skin.npz` and `textures/` under `mesozoic-skins/build/quetzalcoatlus_northropi/`.
With the training environment activated, run these commands from `apps/playground/`.

```sh
animal=quetzalcoatlus_northropi
build=$(realpath "../../../mesozoic-skins/build/$animal")
(cd ../../../mesozoic-labs && python -m environments.quetzalcoatlus_northropi.anatomical.audit --trace "$build/flight.npz")
node tools/walker.mjs "$animal" "../../../mesozoic-labs/environments/$animal/anatomical/assets/${animal}_anatomical.xml" "$build" "$build/flight.npz"
npm run pictures -- "$animal"
```

The 10 m span and joint poses come from the skinned model and the four-second trace. The camera follows
the mean descent. To repeat the scene, the export keeps the smaller changes in height and blends the last
pose back to the first over a third of a second. The terrain passes at the trial's mean forward speed.
The riverbed and 15 m viewing height are staging choices. The [animal profile](https://mesozoiclabs.com/animals/quetzalcoatlus_northropi)
shows the measured descent. For another glider, set `flightHeight` in `about.json`, give the exporter
the trace as a fourth argument and skip the footprints. If the head is fixed to the torso, set `head` in
`skin.json` to its centre in the torso's local MuJoCo coordinates.

### Reproduce the Stegosaurus export

Use [mesozoic-skins 0.2.0](https://github.com/mesozoic-labs/mesozoic-skins/tree/e77b5cddff61c61c577af91288d8291a958721b2) with its Git LFS files. The published mesh and walk use the textures packed into `stegosaurus_stenops.blend`. To keep their coordinates aligned with the release, extract those maps for step 1 above. Run this in the root of mesozoic-skins using Python 3.13 with NumPy and `bpy==5.2.6`. Use a fresh build folder. The Playground only reads the relief depths from `skin.npz`.

```python
from pathlib import Path

import bpy
import numpy as np

animal = 'stegosaurus_stenops'
out = Path('build', animal)
textures = out / 'textures'
textures.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(Path(animal, animal + '.blend').resolve()), use_scripts=False)
depths = {}
for image in bpy.data.images:
    name = Path(image.name).name
    (textures / name).write_bytes(image.packed_file.data)
    if name.endswith('_relief.png'):
        part = name.removesuffix('_relief.png')
        # 0.2.0 sculpt/skin.py puts 0.02 mm per step in the 16-bit map.
        depths[part + '_depth'] = 65535 * 0.02 / 1000
np.savez(out / 'skin.npz', **depths)
```

Continue at step 3 with `ANIMAL` set to `stegosaurus_stenops`. The [model notice](walkers/stegosaurus_stenops/NOTICE) credits the original scan.

## Put in a newer robot

The robot has a folder like the animals. [`tools/robot.py`](tools/robot.py) makes its files out of a recorded walk, the simulation model that walked, and a 3D file that shows the robot. It says at the top how to call it. Then write the new height into the robot's `about.json`, and run `node tools/soles.mjs triceratops_robot` and `npm run pictures`.

The present robot was made from [this model](https://github.com/mesozoic-labs/mesozoic-labs/blob/main/environments/triceratops_horridus/robot/assets/triceratops_horridus_robot.xml) and the two files in `tools/robot/`:

```sh
python tools/robot.py tools/robot/walk.npz triceratops_horridus_robot.xml walkers/triceratops_robot --look tools/robot/look.glb --bare
```

## Change a place, or add one

A place is a folder in `places/` with `place.json`, which holds its light, its air and its ground. [`src/places.ts`](src/places.ts), [`src/light.ts`](src/light.ts) and [`src/air.ts`](src/air.ts) explain every entry. Its pictures come from scripts:

| Place | Scripts |
|---|---|
| `floodplain`: mud, puddles and forest | `tools/floodplain/` |
| `dry_river`: the last pools of a sand river, and open trees on its banks | `tools/dry_river/` |
| `dunes`: rippled sand | `tools/dunes/` |
| `open_sea` and `shelf_sea` | `tools/sea/` |

They need Python with numpy, scipy and Pillow. After you move the sun of the floodplain, run its `mud.py` and `plants.py` again, because the shade of leaves and trees is painted. In the dry river, `soil.py` and `plants.py` depend on the sun. The plants of both places are built from the forms in `tools/plantkit/`. A place without `plants.bin` has no plants, and one with `"water"` above 0 lies under water.

## What is known, and what is a choice

- **Animals:** the page of each animal links to its guide, which says what was measured, what was estimated and what was chosen. Their movements are animated, not simulated.
- **Places:** they follow what is known of the rocks where each animal was found, and the sea floors follow today's. How everything stands there is a choice.
- **Robot:** it walks in a simulation. This walk was scripted, not learned, and the robot hasn't been built yet. The page has to say so for as long as that is true.

## How it is published

The [deployment guide](../../DEPLOYMENT.md) covers both Workers. Use the existing `playground` Worker with root `apps/playground`. `npm run build` creates `dist/play/`, tests the generated routes and writes the redirects and missing-page response at the root of `dist/`. Deploy the whole `dist/` directory. Open `/play/` on the preview hostname.

Run `npm run deploy -- --dry-run` to check Cloudflare packaging and `npm run deploy:preview -- --dry-run` to validate preview arguments. [cloudflare.config.ts](cloudflare.config.ts) declares the path route. [wrangler.jsonc](wrangler.jsonc) mirrors it for compatibility with existing tooling. Custom domains stay in the dashboard.

### Cookies and analytics

The website and Playground share a Google Analytics 4 stream and a preference cookie, `mesozoic_cookie_consent`. The cookie remembers either answer on `mesozoiclabs.com` for up to 180 days. Google loads only after acceptance. Use **Cookie preferences** in the menu to change the choice on both sites. See the [privacy policy](https://mesozoiclabs.com/docs/privacy).

Only Cloudflare builds of `main` use the default measurement ID. Keep any `GA_MEASUREMENT_ID` override identical in both Workers. Leave **Page changes based on browser history events** enabled in GA4 Enhanced measurement so each animal change counts once. Branch previews and ordinary local builds have analytics off.

For the consent test, run `GA_MEASUREMENT_ID=G-A11YTEST npm run build` and then `node --test tests/browser/consent.test.mjs`. The test serves the build at the production hostname inside an isolated browser and replaces Google's script with a test double.

## License

[MIT](LICENSE), with these exceptions:

- **Animals:** the measurements and pictures by others that they rest on keep their own terms. Each guide in mesozoic-skins names them.
- **Robot:** it comes from [triceratops-robot](https://github.com/mesozoic-labs/triceratops-robot), which has [its own licenses](https://github.com/mesozoic-labs/triceratops-robot/blob/main/LICENSE.md). Keep its [notice](walkers/triceratops_robot/NOTICE) with every copy.
- **What the page uses:** three.js and the decoder of meshoptimizer come under the MIT License, and the font [Mona Sans](https://github.com/github/mona-sans) under the SIL Open Font License. The build includes these licenses and the walker notices in `licenses.txt`.
