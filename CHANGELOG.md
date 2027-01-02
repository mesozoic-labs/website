# Changelog

What changed on [mesozoiclabs.com](https://mesozoiclabs.com), newest first. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The numbers follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html), applied to a website:

- **Major** (2.0.0): a new look for the site, or links to it that stop working.
- **Minor** (1.1.0): something new to see or do, such as a page, an animal or a robot.
- **Patch** (1.0.1): corrections, new data and work behind the scenes.

The [README](README.md#versions) explains how to make a new version.

## [Unreleased]

### Added

- [Train four experimental gliding behaviors](https://mesozoiclabs.com/docs/flight-models#train-aerial-behaviors) with *Quetzalcoatlus*. Compare a policy with fixed wing settings, then check whether the model actually turns.

- Train any of the 13 models across 11 species in [Google Colab or GitHub Actions](https://mesozoiclabs.com/docs/getting-started/quick-start#train-a-model-in-google-colab). Each model page lists its training settings, including the Stegosaurus walk, both cephalopod swims and the Quetzalcoatlus glide.

- [Join in](https://mesozoiclabs.com/collaborate#certification) now shows which land behaviors have public certification and how to help test walks, swims and glides. Filter by habitat, open a task or download the generated status file.
- Turn [*Quetzalcoatlus northropi*](https://mesozoiclabs.com/animals/quetzalcoatlus_northropi) to see how its long fingers support the wings. Watch a [scripted glide and bank recovery](https://mesozoiclabs.com/animals/quetzalcoatlus_northropi/simulations), [compare the descent with free fall](https://mesozoiclabs.com/docs/flight-models) and follow the pterosaur in the [Playground](https://mesozoiclabs.com/play/quetzalcoatlus/).
- Published replays appear under the matching behavior. Switch between the clean recording and its dashboard, check the recorded plant, or open that behavior on Hugging Face.
- Switch between **Animal profile**, **Fossil record** and **Simulations** for all eleven species. Start a glide, walk, balance trial, arm curl or swim from the profile. Follow the fossil evidence to a recording, measurements and project code.
- Check the model sources and media licenses from each species page, including the Open Duck Mini v2 credits for the Compsognathus robot.
- Watch [Stegosaurus](https://mesozoiclabs.com/play/stegosaurus/) walk along a dry riverbed in the [Playground](https://mesozoiclabs.com/play/). On land, our small robot walks beside the animals.

### Changed

- The [certification board](https://mesozoiclabs.com/collaborate#certification) and simulation badges now check public Hugging Face releases for land certifications and reviewed paired tests for swimming. Open **Hugging Face record** to inspect the exact model revision. The downloadable status file now uses `mesozoic-certification/v2`.

- The [training guides](https://mesozoiclabs.com/docs/training/recipes) and the nine land curriculum model tables now show which checkpoint to use at each step. Train Hold, Recover, Locomote and Follow Direction in that order. The site checks for new model data daily.

- Each animal’s **Simulations** page opens with a playable trial, links to the guide and code, and four measurements with a source. Additional trials and training results follow.

- Triceratops and Stegosaurus now link each fossil record to a playable simulation, the code for the walk and the robot project. The Triceratops results compare adult and robot training side by side. With consent, we count walk links, featured video starts and clicks to the two engineering repositories.

- Behavior badges update with the published replay when you reopen Behaviors. Ready requires a verified release for the current physics and controls, or a verified catalog result when no release is available.
- One cookie choice now covers the website and Playground for up to 180 days. Both ask before loading analytics, and you can change your answer on either site.
- The menu, browser tab and blog now show our *Triceratops* logo with its orange eye.
- The whole site has a new look, with large pictures, one font, black, white and gray.
- The front page is about the *Triceratops* robot that we're building. It shows the design of its hind leg, what comes next and where help is needed.
- The menu opens with Animals and includes Docs. The footer groups links under Explore, Resources and Community, with privacy, licenses and attribution in a separate row.
- The *Keuppia* has a corrected body, with new pictures and new measurements.
- The *Stegosaurus* has a corrected body, with new pictures and new measurements. A new picture shows the bones inside it, with most of the replicas in another color.

### Fixed

- Back and reload restore the animal tab you were reading. Browser shortcuts still work when the tabs have focus.
- Screen readers can distinguish the model and behavior for each replay. Published recordings can include text about the movement and dashboard readings.
- The header and home page adapt to enlarged text. Selected tabs and replay views remain distinct in high contrast.
- The Triceratops and lettering stay visible on dark mobile headers and menus. The orange eye keeps its color.
- Screen readers can identify the progress bar as “Loading page” during slow navigation.

### Removed

- The two 3D models to play with and the 3D explorer on the animals' pages. Five of the animals now move in the playground, and the old addresses under `/play` lead there.

## [1.0.0] - 2026-12-26

The first numbered version. It lists the main changes since the site got its own repository on 23 December 2026. The commit history has the older ones.

### Added

- Two 3D models to play with at [/play](https://mesozoiclabs.com/play): a *T. rex* that loses its tail, and our planned *Triceratops* robot in the physics software that we train it in.

### Changed

- The *Velociraptor*, the *Triceratops* and the *Nanaimoteuthis* have corrected bodies, with new pictures, 3D models and measurements.
- Google Analytics counts each page view once. Until 24 December 2026, a click from page to page counted twice, so older page view numbers are too high.
- Cloudflare now publishes the site, and only if its automatic checks pass.

### Fixed

- Declining or resetting cookies stops Google Analytics in every open tab.
- The buttons that turn an animal work in Safari.
- The cookie question no longer pushes the page down.
- The model pages have proper titles and training tables that are easier to read.
- The facts about our planned robot are up to date, such as its weight and the next hardware test.
