---
sidebar_position: 1
slug: /
description: Get started with the open-source Mesozoic Labs project. Set up MuJoCo, explore animal and robot models and choose a behavior to train.
---

# Welcome to Mesozoic Labs

**Mesozoic Labs** designs physical robots inspired by Mesozoic animals. We start with anatomy, then develop robot models where a build is feasible. All current movement trials take place in simulation.

## Quick Links

- [Install the tools](/docs/getting-started/installation)
- [Run your first simulation](/docs/getting-started/quick-start)
- [Train a model](/docs/training/ppo) or [choose a behavior recipe](/docs/training/recipes)
- [Browse the code on GitHub](https://github.com/mesozoic-labs/mesozoic-labs)

## What is Mesozoic Labs?

These docs cover the simulation tools behind the [animal collection](/animals). We use articulated MuJoCo models to study how animals walk, swim and control their limbs. In water, a giant finned octopus steers with paired fins. On a dry tabletop, a smaller octopus robot curls one arm with three tendons. Both trials have replays and measurements in [Aquatic models](/docs/aquatic-models).

Our first [flight experiment](/docs/flight-models) starts a [*Quetzalcoatlus northropi* model](/animals/quetzalcoatlus_northropi) in midair. Compare its glide with a fall from the same height under gravity alone.

How do we choose the size of a skull or the number of plates along a spine? Explore the [fossil record](/animals/fossil-record) to compare the specimens, the published measurements and the choices behind each model.

## Key Features

- **Physics-Based Models** - Articulated MuJoCo models inspired by Mesozoic animals
- **Reinforcement Learning** - PPO and SAC algorithms for training locomotion
- **Behavior Recipes** - All nine land models train Hold → Recover → Locomote → Follow Direction, as declared in `configs/<species>/<embodiment>/stages.toml`
- **Nine training models across seven species** - Anatomical models of T-Rex, Velociraptor, Brachiosaurus, Dibothrosuchus, Compsognathus, Allosaurus and Triceratops, plus the Compsognathus robot and the 60 cm Triceratops robot. Each model has a species and an embodiment (`anatomical` or `robot`)
- **Sim-to-Real Roadmap** - Planned hardware, system-identification, and transfer experiments; not yet validated
- **Open Source** - Fully open codebase for research and education

The [animal collection](/animals) also includes scripted [Triceratops](/animals/triceratops) and [Stegosaurus](/animals/stegosaurus) studies alongside the [Nanaimoteuthis swimmer](/animals/nanaimoteuthis_haggarti) and [Keuppia tabletop model](/animals/keuppia_levante).

## Training catalog and published policy results

Each model page lists its dimensions, training stages and test criteria. A preview replay shows a movement in progress. Only verified results count toward certification.

<details>
<summary>Browse the nine training models</summary>

- [Velociraptor mongoliensis (Anatomical)](/docs/models/velociraptor_mongoliensis/anatomical)
- [Tyrannosaurus rex (Anatomical)](/docs/models/tyrannosaurus_rex/anatomical)
- [Brachiosaurus altithorax (Anatomical)](/docs/models/brachiosaurus_altithorax/anatomical)
- [Dibothrosuchus elaphros (Anatomical)](/docs/models/dibothrosuchus_elaphros/anatomical)
- [Compsognathus longipes (Anatomical)](/docs/models/compsognathus_longipes/anatomical)
- [Compsognathus longipes (Robot)](/docs/models/compsognathus_longipes/robot)
- [Allosaurus fragilis (Anatomical)](/docs/models/allosaurus_fragilis/anatomical)
- [Triceratops horridus (Anatomical)](/docs/models/triceratops_horridus/anatomical)
- [Triceratops horridus (Robot)](/docs/models/triceratops_horridus/robot)

</details>

## Project Status

See the [project timeline](/timeline) for simulation results and planned hardware experiments that have not yet been validated.
