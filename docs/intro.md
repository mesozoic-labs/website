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

These docs cover the simulation tools behind the [animal collection](/animals). We use articulated MuJoCo models to study how animals walk, swim and glide. In water, a giant finned octopus steers with paired fins. On a dry tabletop, a smaller octopus model curls one arm with three tendons. Both trials have replays and measurements in [Aquatic models](/docs/aquatic-models).

The [flight guide](/docs/flight-models) starts a [*Quetzalcoatlus northropi* model](/animals/quetzalcoatlus_northropi) in midair. Compare its glide with a fall from the same height under gravity alone.

How do we choose the size of a skull or the number of plates along a spine? Explore the [fossil record](/animals/fossil-record) to compare the specimens, the published measurements and the choices behind each model.

## Key Features

- **Physics-Based Models** - Articulated MuJoCo models inspired by Mesozoic animals
- **13 models across 11 species** - Each animal has an anatomical model. Compsognathus and Triceratops also have robot models.
- **Training on land, in water and in the air** - Train any model with PPO in [Google Colab](/docs/getting-started/quick-start#train-a-model-in-google-colab) or [GitHub Actions](/docs/getting-started/quick-start#train-with-github-actions).
- **Behavior Recipes** - Nine models share a four-stage land curriculum with PPO or SAC. Both swimmers follow a [four-stage PPO curriculum](/docs/aquatic-models#train-for-certification) in open water. Stegosaurus trains to adjust its walk and Quetzalcoatlus trains to control a glide.
- **Sim-to-Real Roadmap** - Planned tests of hardware and the transfer of learned behavior from simulation
- **Open Source** - Fully open codebase for research and education

Compare the footfalls of [Triceratops](/animals/triceratops) and [Stegosaurus](/animals/stegosaurus), or explore how [Nanaimoteuthis](/animals/nanaimoteuthis_haggarti) and [Keuppia](/animals/keuppia_levante) use different controls to swim.

## Training catalog and published policy results

Each model page lists its dimensions, training tasks and evaluation criteria. A preview replay shows a movement in progress. Only verified results count toward certification.

<details>
<summary>Browse all 13 training models</summary>

- [Velociraptor mongoliensis (Anatomical)](/docs/models/velociraptor_mongoliensis/anatomical)
- [Tyrannosaurus rex (Anatomical)](/docs/models/tyrannosaurus_rex/anatomical)
- [Brachiosaurus altithorax (Anatomical)](/docs/models/brachiosaurus_altithorax/anatomical)
- [Dibothrosuchus elaphros (Anatomical)](/docs/models/dibothrosuchus_elaphros/anatomical)
- [Compsognathus longipes (Anatomical)](/docs/models/compsognathus_longipes/anatomical)
- [Compsognathus longipes (Robot)](/docs/models/compsognathus_longipes/robot)
- [Allosaurus fragilis (Anatomical)](/docs/models/allosaurus_fragilis/anatomical)
- [Triceratops horridus (Anatomical)](/docs/models/triceratops_horridus/anatomical)
- [Triceratops horridus (Robot)](/docs/models/triceratops_horridus/robot)
- [Stegosaurus stenops (Anatomical)](/docs/models/stegosaurus_stenops/anatomical)
- [Nanaimoteuthis haggarti (Anatomical)](/docs/models/nanaimoteuthis_haggarti/anatomical)
- [Keuppia levante (Anatomical)](/docs/models/keuppia_levante/anatomical)
- [Quetzalcoatlus northropi (Anatomical)](/docs/models/quetzalcoatlus_northropi/anatomical)

</details>

## Project Status

See the [project timeline](/timeline) for simulation results and planned hardware experiments that have not yet been validated.
