# Playground

Watch the animals of [Mesozoic Labs](https://mesozoiclabs.com) move through their landscape, life-size and in 3D. Turn the view, come closer, or switch to another animal. On land, the small robot that we're building walks along.

![A Triceratops walks through a misty floodplain](walkers/triceratops_horridus/share.jpg)

## Run it

You need Node 24 (22.19 or later also works).

```sh
npm ci
npm start                          # shows the address, and reloads as you edit
```

Before you open a pull request, run what the [checks](.github/workflows/checks.yml) run:

```sh
npm run build                      # types, files and words, then the finished site in dist/
npx playwright install chromium    # once
npm run test:browser
```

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

1. Build it there: `make.py` of the animal writes a build folder with its skin and its textures.
2. Make the folder `walkers/ANIMAL/` with two files. Copy them from the animal that is most like it:
   - `about.json`: its name, its facts, its place and the first look at it. [`src/walkers.ts`](src/walkers.ts) explains every entry.
   - `skin.json`: how fine its 3D file gets. [`tools/walker.mjs`](tools/walker.mjs) explains every entry.
3. Make its files:

   ```sh
   node tools/walker.mjs ANIMAL ../mesozoic-skins/ANIMAL/adult.xml BUILD   # model.glb and measured.json
   node tools/soles.mjs ANIMAL                                             # its footprints, if it walks
   npm run pictures -- ANIMAL                                              # its first pictures
   ```

4. Run `npm test`. It says what is missing or too large for a phone.

For a finer version, change `skin.json` or take the newer release, and repeat steps 3 and 4.

## Put in a newer robot

The robot has a folder like the animals. [`tools/robot.py`](tools/robot.py) makes its files out of its simulation and says at the top how to call it. Then run `node tools/soles.mjs triceratops_robot` and `npm run pictures`.

## Change a place, or add one

A place is a folder in `places/` with `place.json`, which holds its light, its air and its ground. [`src/places.ts`](src/places.ts) explains every entry. Its pictures come from scripts:

| Place | Scripts |
|---|---|
| `floodplain`: mud, puddles and forest | `tools/floodplain/` |
| `dunes`: rippled sand | `tools/dunes/` |
| `open_sea` and `shelf_sea` | `tools/sea/` |

They need Python with numpy, scipy and Pillow. A place without `plants.bin` has no plants, and one with `"water"` above 0 lies under water.

## What is known, and what is a choice

- **Animals:** the page of each animal links to its guide, which says what was measured, what was estimated and what was chosen. Their movements are animated, not simulated.
- **Places:** they follow what the guides say about the rocks and the plants found with each animal. How everything stands there is a choice.
- **Robot:** it walks in a simulation, along a path that was worked out for it. It hasn't learned to walk yet, and it hasn't been built yet. The page has to say so for as long as that is true.

## How it is published

Cloudflare builds every push with `npm run build` and serves the folder `dist/`, as [`wrangler.jsonc`](wrangler.jsonc) says. The branch `main` goes live, and every other branch gets a test address. If a check in `npm run build` fails, the last good version stays online.

The page needs no server of its own, sets no cookies and counts nobody.

## License

[MIT](LICENSE). It covers the animals as well, except for the measurements and pictures by others that they rest on: each guide in mesozoic-skins lists them with their terms under *Data from others*. The font [Mona Sans](https://github.com/github/mona-sans) comes under the SIL Open Font License, and three.js under the MIT License.
