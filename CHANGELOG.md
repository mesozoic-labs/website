# Changelog

What changed on [mesozoiclabs.com](https://mesozoiclabs.com), newest first. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The numbers follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html), applied to a website:

- **Major** (2.0.0): a new look for the site, or links to it that stop working.
- **Minor** (1.1.0): something new to see or do, such as a page, an animal or a robot.
- **Patch** (1.0.1): corrections, new data and work behind the scenes.

The [README](README.md#versions) explains how to make a new version.

## [Unreleased]

### Added

- [Build guides](https://mesozoiclabs.com/builds): how to build our robots yourself. The first one is for the 60 cm *Triceratops* robot. It has its stages with their costs, chapters with steps to tick off, order lists, and the files for a workshop in one download. Nobody has built the robot yet, and every page says how far it is.
- A guide also works on a phone at the bench and on paper. A printed chapter has a box at each step, and an empty column for what you measure.
- Your ticks stay in your own browser. When a guide changes, it tells you what is new since you began. If something could hurt you, a red box says so on every page that it concerns.
- The front page, the timeline and the pages of an animal or a toy lead to the build guide of the robot that belongs to them.

### Changed

- The whole site has a new look, with large pictures, one font, black, white and gray.
- The front page is about the *Triceratops* robot that we're building. It shows the design of its hind leg, what comes next and where help is needed.
- The menu is shorter: Robot, Playground, Join in and GitHub. The other pages are linked at the bottom of every page.
- The *Keuppia* has a corrected body, with new pictures, a new 3D model and new measurements.
- The *Stegosaurus* has a corrected body, with new pictures, a new 3D model and new measurements. A new picture shows the bones inside it, with most of the replicas in another color.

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
