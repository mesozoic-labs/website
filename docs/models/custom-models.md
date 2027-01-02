---
sidebar_position: 99
description: Register a land, marine or aerial model in Mesozoic Labs and configure its training workflow.
---

# Custom Models

Start with a species and an embodiment. Use `anatomical` for animal proportions or `robot` for a buildable robot. Give each pair an entry in `configs/species_manifest.toml` and set its `workflow` to match the task.

| Workflow | What to build | Configuration under `configs/<species>/<embodiment>/` |
| --- | --- | --- |
| `curriculum` | [Four stages on land](#stage-manifest) | `stages.toml` and one file per stage |
| `walk` | [Adjustments to a scripted walk](/docs/models/stegosaurus_stenops/anatomical#train-a-walking-policy) | `walk.toml` |
| `swim` | [Free swimming](/docs/aquatic-models#add-another-marine-animal) | `swim.toml` |
| `glide` | [Wing pitch control](/docs/flight-models#add-another-glider) | `glide.toml` |

## Architecture Overview

Keep each model under `environments/<species>/<embodiment>/`. Put the MuJoCo model in `assets/<species>_<embodiment>.xml`. Shared motion code for water, flight and walking lives in `environments/shared/motion/`. Test the model with the [shared training command](/docs/getting-started/quick-start#train-a-model-locally) and add it to the species choices in the SB3 notebook and the [training workflow](https://github.com/mesozoic-labs/mesozoic-labs/blob/main/.github/workflows/train.yml).

The instructions below cover the land curriculum. The species base class holds the shared behavior of its anatomical and robot models.

```
environments/<species>/
├── __init__.py
├── base_env.py                # <Species>Env (subclasses BaseDinoEnv): observation, action, rewards
├── <embodiment>/
│   ├── __init__.py
│   ├── env.py                 # <Species><Embodiment>Env: the embodiment's body data
│   └── assets/
│       └── <species>_<embodiment>.xml   # MuJoCo MJCF model
├── scripts/
│   └── view_model.py          # Model viewer (takes --embodiment)
└── tests/
    └── test_<embodiment>_env.py  # Environment tests
```

Add the [stage manifest](#stage-manifest) and training settings under `configs/<species>/<embodiment>/`. The [species manifest](https://github.com/mesozoic-labs/mesozoic-labs/blob/main/configs/species_manifest.toml) determines the order and membership of the public catalog.

## MuJoCo XML Format

Dinosaur models are defined using MuJoCo's MJCF XML format. Here's a minimal skeleton:

```xml
<mujoco model="custom_dino">
  <compiler angle="degree" coordinate="local" inertiafromgeom="true"/>
  <option timestep="0.002" integrator="RK4"/>

  <worldbody>
    <light diffuse=".5 .5 .5" pos="0 0 3" dir="0 0 -1"/>
    <geom type="plane" size="50 50 0.1" rgba=".9 .9 .9 1"/>

    <body name="torso" pos="0 0 1.5">
      <joint type="free"/>
      <geom type="capsule" size="0.3 0.5" mass="10"/>

      <!-- Add limbs here -->
      <body name="right_thigh" pos="0.2 0 -0.3">
        <joint name="right_hip_pitch" type="hinge" axis="0 1 0" range="-60 60"/>
        <geom type="capsule" fromto="0 0 0 0 0 -0.4" size="0.08" mass="2"/>

        <body name="right_shin" pos="0 0 -0.4">
          <joint name="right_knee" type="hinge" axis="0 1 0" range="-120 0"/>
          <geom type="capsule" fromto="0 0 0 0 0 -0.35" size="0.06" mass="1.5"/>
        </body>
      </body>
      <!-- Mirror for left side, add tail, neck, etc. -->
    </body>
  </worldbody>

  <actuator>
    <position name="right_hip_pitch" joint="right_hip_pitch" kp="100"/>
    <position name="right_knee" joint="right_knee" kp="100"/>
    <!-- One actuator per controllable joint -->
  </actuator>
</mujoco>
```

## Walking model requirements

1. **Free joint on torso** — The root body must have a `type="free"` joint
2. **Bipedal or quadrupedal stance** — At least 2 legs with hip, knee, and ankle joints
3. **Joint limits** — All hinge joints need `range` attributes to prevent unnatural poses
4. **Actuators** — One position or motor actuator per controllable joint
5. **Appropriate mass distribution** — Heavier torso, lighter extremities for stability
6. **Contact geoms** — Feet need contact geometry for ground interaction

## Existing Species as Reference

Use the generated specifications on the [T-Rex](./tyrannosaurus_rex/anatomical),
[Velociraptor](./velociraptor_mongoliensis/anatomical), [Brachiosaurus](./brachiosaurus_altithorax/anatomical), and
[Dibothrosuchus](./dibothrosuchus_elaphros/anatomical) model pages for the current compiled
dimensions. Look at the corresponding MJCF
files under `environments/<species>/<embodiment>/assets/` for detailed examples.

## Creating the Environment

Subclass `BaseDinoEnv` once per species, in `environments/<species>/base_env.py`,
and implement the species' observation, action and reward code there; each
embodiment subclasses that species base in `environments/<species>/<embodiment>/env.py`
with its body data:

```python
# environments/custom_dino/base_env.py
from environments.shared.base_env import BaseDinoEnv

class CustomDinoEnv(BaseDinoEnv):
    def __init__(self, **kwargs):
        super().__init__(model_path=str(self.MODEL_PATH), **kwargs)


# environments/custom_dino/anatomical/env.py
from pathlib import Path

from environments.custom_dino.base_env import CustomDinoEnv
from environments.shared.model_id import ModelId

class CustomDinoAnatomicalEnv(CustomDinoEnv):
    embodiment = "anatomical"
    MODEL_PATH = ModelId("custom_dino", "anatomical").asset_path(Path(__file__).resolve().parents[2])
    # plus FOOT_SUPPORT and REWARD_PROBE, as on the existing embodiment classes
```

Gymnasium registration needs no code: `import environments` registers every
model of `configs/species_manifest.toml` as `MesozoicLabs/<Species>-<Embodiment>-v0`,
here `MesozoicLabs/CustomDino-Anatomical-v0`, with the entry point its
manifest table names, `environments.custom_dino.anatomical.env:CustomDinoAnatomicalEnv`.

## Stage Manifest

Use `mesozoic.stage-manifest/v2` for each curriculum model. To update a v1 manifest,
declare each stage's `warm_start_from` dependency and mark the stages that
publish policies with `deliverable = true`. Preserve the numbered stage IDs.

Create `configs/<species>/<embodiment>/stages.toml` with one entry per stage.
The land curriculum trains Hold → Recover → Locomote → Follow Direction.
Each stage after Hold starts from the preceding stage’s certified checkpoint.
The Velociraptor manifest shows how to declare the full sequence.

```toml
schema = "mesozoic.stage-manifest/v2"

[[stages]]
id = "hold"
config = "hold.toml"
legacy_number = 1
recipe = "hold"
deliverable = true

[[stages]]
id = "recover"
config = "recover.toml"
warm_start_from = "hold"
recipe = "recover"
deliverable = true

[[stages]]
id = "locomote"
config = "locomote.toml"
legacy_number = 2
warm_start_from = "recover"
recipe = "locomote"
deliverable = true

[[stages]]
id = "follow_direction"
config = "follow_direction.toml"
warm_start_from = "locomote"
recipe = "follow"
deliverable = true
```

The repository tests require all four stages for each curriculum model.

- Use an `id` matching `^[a-z][a-z0-9_]*$`. The IDs `hold`, `recover`, `locomote` and `behavior` are reserved. Decision D-D82 retired `stance`, `recovery` and `locomotion`.
- Set `config` to the stage’s TOML filename. Each `warm_start_from` must name an earlier entry.
- Keep `legacy_number = 1` for Hold and `legacy_number = 2` for Locomote, even though Locomote now runs third. Number 3 stays reserved for the removed hunt. Refer to `recover` and `follow_direction` by ID alone.
- Use `deliverable = true` for each stage that publishes its certified checkpoint. A v2 manifest needs at least one deliverable.
- Set `recipe` to the behavior label. A label can match a stage ID only when it resolves to that stage. The `hold` label trains Hold alone (decisions D-D35, D-D38 and D-D82).

`stand`, the hold
label until D-D38, and `stance`, until D-D82, are refused at load, naming `hold`;
`walk`, the locomote label until D-D82, naming `locomote`; and `hunt`, removed
with the hunt nodes by decision D-D59, naming `locomote`. See [Behavior Recipes](/docs/training/recipes) for how the
manifest drives training and publication.

## Config Files

Create the TOML configs the manifest names, one per training stage, under
`configs/<species>/<embodiment>/`, each named by its stage with no number
(`hold.toml`, `recover.toml`, `locomote.toml` and `follow_direction.toml`). The hold stage's
`hold.toml`:

```toml
[stage]
name = "hold"
description = "Learn to stand without falling"

[env]
forward_vel_weight = 0.0
alive_bonus = 1.0
energy_penalty_weight = 0.0005
max_episode_steps = 500

[ppo]
learning_rate = 3e-4
n_steps = 2048
batch_size = 64

[sac]
learning_rate = 3e-4
batch_size = 256

[curriculum]
timesteps = 1000000
min_avg_reward = 50.0
min_avg_episode_length = 400
required_consecutive = 3
```

## Add the Model to the Public Catalog

`configs/species_manifest.toml` (schema version 3) has one table per species
and one per embodiment. Add the species table and its first embodiment table,
copying an existing pair:

```toml
[species.custom_dino]
display_order = 7
display_name = "Custom dino"

[species.custom_dino.embodiments.anatomical]
tagline = "Small Bipedal Theropod"
gait = "Bipedal"
specialty = "Small-bodied bipedal walking"
env_entrypoint = "environments.custom_dino.anatomical.env:CustomDinoAnatomicalEnv"
model_path = "environments/custom_dino/anatomical/assets/custom_dino_anatomical.xml"
training_backends = ["stable-baselines3"]
training_notebooks = ["sb3_training"]
result_summary_paths = []
```

Update the presentation metadata, environment entry point, MJCF model path,
notebook IDs, and result-summary paths. Add
`[[species.<species>.embodiments.<embodiment>.success_metrics]]` entries that state the actual success semantics
for every supported backend. Stage videos and curated result summaries are
optional, but any declared artifact must exist and include the required
backend and provenance metadata.

### Per-deliverable success semantics

Every behavior the model publishes — each stage its `configs/<species>/<embodiment>/stages.toml`
flags `deliverable = true` — needs a `[[species.<species>.embodiments.<embodiment>.deliverable_metrics]]` entry
stating what "success" means for that checkpoint:

```toml
[[species.custom_dino.embodiments.anatomical.deliverable_metrics]]
deliverable = "locomote"             # a recipe label, or a deliverable stage id
backends = ["stable-baselines3"]
key = "command_tracking"
label = "Locomote command tracking (command_tracking/v1)"
definition = "The locomote checkpoint the handoff choice selected clears the command_tracking/v1 walk-profile panel: ..."
```

Every committed locomote stage states its deliverable this way since its node follows a live
command (decision D-D62); `configs/species_manifest.toml` holds the full
definitions. A locomote stage that is still command-free and gated by
`reward_and_length/v1` should say so in its definition instead.

`deliverable` resolves exactly as the training notebook's `BEHAVIOR` knob
does: a recipe label names its deepest deliverable in manifest order (`"hold"`
the hold node and `"recover"` the recover node, so every committed model
names its deliverables by label), and a stage id must be a deliverable. The generator fails
closed on an unknown deliverable or label, on a backend the model does not
train, and on two entries for the same stage and backend, and it requires a
`stable-baselines3` entry for every deliverable the stage manifest declares.
A hold stage that is still gated by `reward_and_length/v1` should say so in
its definition rather than claim certified hold quality.

### Stage videos

`[[species.<species>.embodiments.<embodiment>.stage_videos]]` entries are keyed by stage id:

```toml
[[species.custom_dino.embodiments.anatomical.stage_videos]]
stage = "locomote"                   # the stage id; a legacy integer (2) is an accepted alias
path = "media/videos/<species>_<embodiment>_ppo_stage2_best.mp4"
algorithm = "PPO"
backend = "stable-baselines3"
model_revision_status = "historical"
verification_status = "unverified"
```

The id is the spelling that survives renumbering; a legacy integer resolves
through the stage manifest's `legacy_number` mapping, and naming one stage
both ways is rejected as a duplicate. Use the ID for `recover` and `follow_direction`, which have no legacy number.

Do not copy observation, action, or compiled-model dimensions into the
manifest. The generator derives those values from the environment and MJCF,
and reads stages and gates from the model's TOML files.

From the repository root, regenerate the checked-in public data
(`media/species.generated.json`, the root README's blocks and
`docs/SPECIES_CATALOG.md`), then verify that nothing is stale:

```bash
python -m environments.shared.species_catalog
python -m environments.shared.species_catalog --check
```

The check also confirms that every implemented model is represented in the
manifest and that all declared configs, notebooks, videos, and summaries are
valid.

This website copies the catalog from `media/`, as its README explains. The
model's animal page also needs a still image and a rotating view, which the
generator does not make: the still is
`static/img/animals/<species>-<embodiment>.webp` in the website repository.
With that repository checked out next to this one,
`python -m tools.render_turntables <species>-<embodiment>` renders the view
from the model's MJCF into its `static/videos/turntables/`. The website's
`npm test` fails for a catalog model without them.
