# Changelog

What changed on [mesozoiclabs.com](https://mesozoiclabs.com), newest first. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The numbers follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html), applied to a website:

- **Major** (2.0.0): a new look for the site, or links to it that stop working.
- **Minor** (1.1.0): something new to see or do, such as a page, an animal or a robot.
- **Patch** (1.0.1): corrections, new data and work behind the scenes.

The [README](README.md#versions) explains how to make a new version.

## [Unreleased]

### Added

- [Build](https://mesozoiclabs.com/builds) in the menu: the guides for building our robots yourself. The first one is for the 60 cm *Triceratops* robot. It has its stages with their costs, chapters with steps to tick off, order lists, and the files for a workshop in one download. Nobody has built the robot yet, and every page says how far it is.
- A guide also works on a phone at the bench and on paper. A printed chapter has a box at each step, and an empty column for what you measure.
- Your ticks stay in your own browser. When a guide changes, it tells you what is new since you began. If something could hurt you, a red box says so on every page that it concerns.
- The home page, the timeline and the pages of an animal or a toy lead to the robot that belongs to them.

### Changed

- The first public demo of the *Triceratops* robot is planned for 2028. The plan was the third quarter of 2027. The robot is now to be built in nine stages, each tested before the next one is paid for.
- The *T. rex* robot has no year on the timeline any more. It comes after the *Triceratops* robot.
- The build journal is called *Journal* in the menu, because *Build* now stands beside it.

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
