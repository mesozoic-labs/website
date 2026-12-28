# Website accessibility checks

Use [WCAG 2.2 Level AA](https://www.w3.org/TR/WCAG22/) as the target for changes to the site.

## Run the browser tests

From the folder that holds this file, with Node 24, run the following commands.

```sh
npm ci
npx playwright install chromium webkit
GA_MEASUREMENT_ID=G-A11YTEST npm run build
npm run test:a11y
```

With an existing Chromium installation, set `CHROMIUM_PATH` to its executable and install only `webkit`. The example build uses a placeholder measurement ID so the cookie prompt appears. The tests decline analytics, or accept it with a stand-in for Google's script, so nothing is counted. A local build without a measurement ID skips the cookie tests.

Playwright starts a local server for the built files on port 4173. It checks every generated HTML route and several alternative animal views in light mode at 1280 pixels and dark mode at 320 pixels with reduced motion. It runs axe-core’s WCAG A and AA rules and best-practice checks, checks for page-level horizontal scrolling, and exercises keyboard navigation, the change on the front page, the animal filters, rotation controls, tables, code wrapping, the 3D explorer, the questions under `/play` and the build guide: its ticks, its order lists, its pictures and its printed pages. The interactive explorer test needs WebGL 2. These tests use Chromium. The one that clicks the rotation controls also runs in WebKit, Safari's engine, which once hid them behind the video. So do the two for `/play` and the one for the front page.

To focus on one flow, use a test title or route, for example `npm run test:a11y -- --grep "3D explorer"`.

## Continuous integration

Site pull requests run all interactions in both viewports, and four of them also in WebKit. After building with the placeholder ID above, reproduce that selection with

```sh
CI=true npm run test:a11y -- --forbid-only --grep-invert @scan
```

The [checks](.github/workflows/checks.yml) run the full suite nightly at 04:37 UTC, including all routes tagged `@scan`. Both runs require the test analytics ID and fail on skipped cases. The 3D explorer and the questions under `/play` have a two-minute timeout for software WebGL.

## Manual checks

Automated tests cover only part of WCAG. Before making a conformance claim, include manual assessment of all content and interactions, including these checks.

- Use the keyboard alone. Check both directions of the tab order, skip navigation, visible focus, jump links, the menu and dialogs. Escape should close a dialog and return focus to its opener. In a build guide, tick a step with the space bar and listen for what changes above it. In an order list that shows only what is missing, the focus has to go on to the next row.
- Try NVDA with Firefox and VoiceOver with Safari. Navigate by landmarks, links and headings. Listen for menu state, filter results, model changes, loading errors and scale measurements. Verify that silent recordings and charts have equivalent text in context.
- Use one pointer without dragging. Check turning, tilting, panning, zooming and resetting a specimen. Check that motion can be paused and stays off by default with reduced motion enabled. Under `/play`, movement that starts by itself has to end within five seconds.
- Check mobile portrait and landscape, 200% text size, 400% zoom from a 1280-pixel viewport, increased text spacing and forced colors. Read long labels and code, and scroll wide tables using arrow keys. The tables of a build guide change into lists below 600 pixels: listen whether each value is still read with the name of its column. On a phone, open a picture of a guide, zoom into it and go back with the phone's own button: the page has to be where it was.
- Print a chapter of a build guide from the dark site, once with and once without background graphics. Every word has to be black on white, and each step needs its box.
- Check light and dark mode, including hover, selection, focus and disabled states. Review images and text over graphics manually when the scanner cannot determine the background.
