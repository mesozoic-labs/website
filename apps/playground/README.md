# Playground

Watch the animals of [Mesozoic Labs](https://mesozoiclabs.com) move through their landscape in 3D. Turn the view, come closer, or switch to another animal. On land, the small robot that we're building walks along, so far only in simulation.

![A Triceratops walks through a misty floodplain](walkers/triceratops_horridus/share.jpg)

## Run it

Use Node 24.11 or later on the Node 24 LTS line. Node 22.19 or later on the Node 22 LTS line also works.

```sh
npm ci
npm start                          # shows the address, and reloads as you edit
```

Run `npm run check` for ESLint, Prettier, strict TypeScript and unit tests. Use `npm run lint` for ESLint, `npm run typecheck` for the compiler alone and `npm run format` to apply Prettier to JavaScript and TypeScript. ESLint uses Babel to parse TypeScript 7 syntax. The TypeScript compiler checks types, undeclared names and unused declarations. Edit the shared files in the website and sync them here.

For the [browser checks](.github/workflows/checks.yml), run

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

[Dependabot](.github/dependabot.yml) checks npm packages, GitHub Actions and the Ruff pin in `requirements-lint.txt` on Mondays. It groups minor and patch updates by ecosystem and opens separate pull requests for major upgrades. Review the changes and wait for CI and the Cloudflare preview before merging.

GitHub manages **Dependabot alerts** and **Dependabot security updates** separately under the repository's security settings. When enabled, security fixes can arrive before the next weekly check.

Miniflare `5.20261217.1` pins `ws` to `8.23.1`. The npm override applies only to that Miniflare version. When upgrading Cloudflare's tools, check `npm ls ws` and remove the override once the upstream dependency includes the fix.

## Shared design

The [website menu](https://github.com/mesozoic-labs/website/blob/main/src/data/navigation.json) supplies the labels, order, destinations, mobile shortcut and cookie preferences label. The build reads the synced copy in `src/navigation.json` and embeds the links in every page. Visitors can use the menu even if the website is unavailable. The [shared design check](.github/workflows/shared-design.yml) compares the main branches daily and can also run manually.

The [website](https://github.com/mesozoic-labs/website) owns the wordmark, favicon, Apple touch icon, color mode script, analytics consent scripts (`headScript.ts` and `consent.ts`) and shared styles for type, spacing, colors, navigation, focus and turn controls. Their local copies keep the viewer independent of another server. Edit the originals there. To refresh or compare them, run `npm run sync:design` or `npm run check:design` here with the website checked out in `../website`. Append `-- /path/to/website` for another location.

Both sites follow the system by default. Selecting Light or Dark saves `theme` in local storage. Selecting System clears it. The inline script passes the choice in a temporary URL fragment when visitors follow links between the two sites and restores any section anchor on arrival.

## What is where

| Folder | What is in it |
|---|---|
| `walkers/` | A folder for each animal and for the robot: its 3D file, what was measured, its words and its first pictures |
| `places/` | A folder for each landscape: its land, its plants, its light and its air |
| `src/` | The page and the 3D view, in TypeScript with [three.js](https://threejs.org) |
| `tools/` | The scripts that make the files in `walkers/` and `places/` |
| `tests/` | The checks |

Nothing else has to know about a new folder in `walkers/`: the page, its addresses and the checks find it by themselves.

## Add an animal, or a finer version of one

The animals are built in [mesozoic-skins](https://github.com/mesozoic-labs/mesozoic-skins). Take one from a release.

1. Build it there: `make.py` of the animal writes its skin and its textures into `build/ANIMAL`.
2. Make the folder `walkers/ANIMAL/` with two files. Copy them from the animal that is most like it:
   - `about.json`: its name, its facts, its place and the first look at it. [`src/walkers.ts`](src/walkers.ts) explains every entry. Its address on the page comes from its name.
   - `skin.json`: how fine its 3D file gets. [`tools/walker.mjs`](tools/walker.mjs) explains every entry. The parts are those that `adult.xml` lists as `<skin>`.
3. Make its 3D file, and its footprints if it walks:

   ```sh
   node tools/walker.mjs ANIMAL ../mesozoic-skins/ANIMAL/adult.xml ../mesozoic-skins/build/ANIMAL
   node tools/soles.mjs ANIMAL
   ```

4. If the animal has a profile on mesozoiclabs.com, put its full URL in `"profile"` in `about.json`. Add the scene to [the website’s links](https://github.com/mesozoic-labs/website/blob/main/src/data/links.ts) when it goes live.
   Look at it with `npm start`. Change `"view"` and `"tall"` in `about.json` until no words lie on it, in a wide window and in a tall one.
5. Make its first pictures with `npm run pictures -- ANIMAL`.
6. Run the checks. `npm run build` says what is missing, too old or too large for a phone. After it, `npm run test:browser` tries the whole page.

For a finer version, change `skin.json`, or take the newer release and write its number into `"madeFrom"` in `about.json`. Then go on from step 3.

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
| `dunes`: rippled sand | `tools/dunes/` |
| `open_sea` and `shelf_sea` | `tools/sea/` |

They need Python with numpy, scipy and Pillow. After you move the sun of the floodplain, run its `mud.py` and `plants.py` again, because the shade of leaves and trees is painted. A place without `plants.bin` has no plants, and one with `"water"` above 0 lies under water.

## What is known, and what is a choice

- **Animals:** the page of each animal links to its guide, which says what was measured, what was estimated and what was chosen. Their movements are animated, not simulated.
- **Places:** they follow what is known of the rocks where each animal was found, and the sea floors follow today's. How everything stands there is a choice.
- **Robot:** it walks in a simulation. This walk was scripted, not learned, and the robot hasn't been built yet. The page has to say so for as long as that is true.

## How it is published

Use the Cloudflare CLI (`cf`) for production and preview deployments, as on the main website. Here, `npm run build` checks the types and tests, then Vite generates `dist/`. The `cf` commands package those static files directly. The [Worker configuration](cloudflare.config.ts) keeps real animal pages and the custom 404 page. The dashboard owns the domain `play.mesozoiclabs.com`.

Use these Workers Builds settings for the existing `playground` Worker. The GitHub app **Cloudflare Workers and Pages** needs access to this repository.

| Setting | Command |
| --- | --- |
| Build | `npm run build` |
| Deploy from `main` | `npm run deploy` |
| Deploy a branch preview | `npm run deploy:preview` |

After building, `npm run deploy -- --dry-run` packages the site locally without uploading. To check preview arguments only, run `npm run deploy:preview -- --dry-run`.

Workers Builds stores its commands outside Git. Keep [wrangler.jsonc](wrangler.jsonc) for existing Wrangler commands until both commands above have run successfully in the dashboard. During the transition, keep the Worker name, compatibility date, preview settings and 404 behavior identical. Leave custom domains out of both files.

### Cookies and analytics

The website and Playground share a Google Analytics 4 stream and a preference cookie, `mesozoic_cookie_consent`. The cookie remembers either answer on `mesozoiclabs.com` for up to 180 days. Google loads only after acceptance. Use **Cookie preferences** in the menu to change the choice on both sites. See the [privacy policy](https://mesozoiclabs.com/docs/privacy).

Only Cloudflare builds of `main` use the default measurement ID. Keep any `GA_MEASUREMENT_ID` override identical in both Workers. Leave **Page changes based on browser history events** enabled in GA4 Enhanced measurement so each animal change counts once. Branch previews and ordinary local builds have analytics off.

For the consent test, run `GA_MEASUREMENT_ID=G-A11YTEST npm run build` and then `node --test tests/browser/consent.test.mjs`. The test serves the build at the production hostname inside an isolated browser and replaces Google's script with a test double.

## License

[MIT](LICENSE), with these exceptions:

- **Animals:** the measurements and pictures by others that they rest on keep their own terms. Each guide in mesozoic-skins names them.
- **Robot:** it comes from [triceratops-robot](https://github.com/mesozoic-labs/triceratops-robot), which has [its own licenses](https://github.com/mesozoic-labs/triceratops-robot/blob/main/LICENSE.md). Keep its [notice](walkers/triceratops_robot/NOTICE) with every copy.
- **What the page uses:** three.js and the decoder of meshoptimizer come under the MIT License, and the font [Mona Sans](https://github.com/github/mona-sans) under the SIL Open Font License. The build writes their texts into `licenses.txt`.
