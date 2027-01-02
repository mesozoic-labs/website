---
title: Aquatic models
description: Train two free-swimming cephalopods in MuJoCo, inspect their reports and reproduce the scripted fin and arm trials.
---

# Aquatic models

*Nanaimoteuthis* swims with paired fins. *Keuppia* uses a simulated mantle jet and a tendon-driven arm. Both train as free bodies in still seawater. [Train either animal](#train-a-swimmer) to hold station, swim, follow a direction or recover after a disturbance.

Open a simulation below and press **Play swim** or **Play arm curl** to watch the scripted trial. The dry *Keuppia* trial isolates the arm mechanism. The [open-water model](https://github.com/mesozoic-labs/mesozoic-labs/blob/main/environments/keuppia_levante/OPEN_WATER.md) removes the mount and the deck for training.

| Model | What the trial measures | Simulation |
| --- | --- | --- |
| *Nanaimoteuthis haggarti*, 7.98 m in the neutral pose | Whole-animal travel and change of heading over six fin strokes | [Fin trials](/animals/nanaimoteuthis_haggarti/simulations#replay) |
| *Keuppia levante*, 31.6 cm when stretched out | Movement and return of one tendon-driven arm on a fixed body | [Arm curl](/animals/keuppia_levante/simulations#replay) |

## Reproduce the trials

From the repository root, install the core dependencies and run both validators. They print JSON measurements and exit with a nonzero status if a check fails. The swimmer also saves the four in-water pose traces for replay.

```bash
python -m pip install -c constraints.txt -e .
python -m environments.nanaimoteuthis_haggarti.anatomical.validate --output swim.json --trajectory swim.npz
python -m environments.keuppia_levante.anatomical.validate --json arm.json
```

To render your own GIFs, install the visualization dependencies. These commands use EGL for offscreen rendering on Linux. On a desktop with a working MuJoCo OpenGL backend, you can omit `MUJOCO_GL=egl`.

```bash
python -m pip install -c constraints.txt -e ".[viz]"
MUJOCO_GL=egl python -m environments.nanaimoteuthis_haggarti.anatomical.render --trajectory swim.npz --output swim.gif
MUJOCO_GL=egl python -m environments.keuppia_levante.anatomical.render --output arm.gif
```

## How the giant swimmer turns

Four actuators flap and pitch the two fins. The eight arms trail passively. Equal strokes on both sides drive the free body forward, mantle first. To turn, the controller reduces the pitch amplitude of the inside fin to one quarter while keeping the flap angles equal. Each 12-second trial begins at rest. Forward and left are relative to the mantle's **starting** heading. Distances track the whole animal's center of mass, while yaw measures the change in mantle heading.

| Command | Forward | Left | Yaw | Maximum vertical excursion |
| --- | ---: | ---: | ---: | ---: |
| Hold fins neutral | 0.000 m | 0.000 m | 0.00° | 0.166 m |
| Straight | 2.542 m | 0.000 m | 0.00° | 0.130 m |
| Left turn | 2.141 m | +0.405 m | +11.03° | 0.130 m |
| Right turn | 2.141 m | −0.405 m | −11.03° | 0.130 m |

The swimmer sinks with still fins. Two more trials use neutral buoyancy. With still fins the animal stays at rest. With straight strokes and water forces disabled its center of mass shifts at most 0.62 mm. Contacts are switched off for every part of this model, so neighboring arms can pass through each other. Rerun the validator with `--timestep-factor 0.25` for the 1 ms check. Straight travel then measures 2.538 m and the two turns reach ±11.05°. [Recorded swim validation and input hashes](https://github.com/mesozoic-labs/mesozoic-labs/blob/main/environments/nanaimoteuthis_haggarti/anatomical/assets/validation.json)

Ikegami and colleagues identified *Nanaimoteuthis* as a long-bodied finned octopus from the shape of its fossil lower jaws. They used the proportions of living relatives to estimate total length. No other part of the body has been found. The length of 8 m is a choice within the published estimate. The mantle, head, fins, arms and web follow living finned octopuses, which glide with the arms together and the web folded around them. The model keeps that pose. The visible web, the central row of suckers and the paired filaments called *cirri* have no mass and feel no water. Without the web the model weighs 3.2 t, and the estimate for the whole animal is 4.2 t. The two-second stroke is a choice too, and probably far too fast. Small living finned octopuses take 3 to 9 seconds for a stroke when they cruise, and an animal of this size would probably be slower still. [Proportions review](https://github.com/mesozoic-labs/mesozoic-labs/blob/main/docs/reviews/NANAIMOTEUTHIS_PROPORTIONS_2026_12.md) · [Ikegami et al., *Science* (2026)](https://doi.org/10.1126/science.aea6285)

## How the small arm curls

The model takes its lengths from the *Keuppia* holotype. It measures 112 mm from the back of the body to the eyes, and its arms are about 188 mm long from the mouth. The fossil is pressed flat, so the width of the body is an estimate and its height a choice. This fossil and a second one show two rows of circular suckers. Their number and sizes in the model are estimates, and their rims and recessed centers follow the bending arms. The pupils and the funnel follow living octopuses, and the skin color is chosen. Three simulated cables run through guides spaced around the center of the forward arm. They end about 14 cm beyond its first joint and leave the last 3.5 cm free. An off-center pull bends that arm while the other seven arms respond passively to gravity and the deck. [Proportions review](https://github.com/mesozoic-labs/mesozoic-labs/blob/main/docs/reviews/KEUPPIA_PROPORTIONS_2026_12.md) · [Fuchs, Bracchi and Weis, *Palaeontology* (2009)](https://doi.org/10.1111/j.1475-4983.2008.00828.x)

During the six-second dry trial a 0.376 N pull shortened one cable by **2.93 mm** and moved the unloaded tip **123.6 mm**. A pull on the opposite pair followed by release brought the tip within **1.73 mm** of its starting point. MuJoCo's default soft contacts let the loaded arm creep across the deck, so that figure is the 6-second reading of a tip still moving about 1 mm/s. With near-rigid Coulomb friction the arm stops about 2.4 mm from its start and stays there. The result depends on the friction of the deck, which has a coefficient of 0.5. Of the coefficients tried from 0.26 to 1.00, those from 0.43 to 0.58 and from 0.78 up bring the tip back within 10 mm. With the others it is still up to 26 mm away after six seconds. The trial measures a fixed-base mechanism. Testing a physical arm would also require characterizing cable stretch, friction and actuator response. [Recorded arm validation](https://github.com/mesozoic-labs/mesozoic-labs/blob/main/environments/keuppia_levante/anatomical/assets/validation.json)

## Add another marine animal

Keep the body, buoyancy assumptions, collision geometry, actuator commands and acceptance thresholds with the animal. Use specimen measurements to set the model scale and identify which soft tissues come from a living analogue. Attach arm surfaces and their suckers to the moving segments. Keep the contact and fluid-force geometry explicit so a change to the visible skin can be checked against the same scripted motion.

Choose the scene and measurements for the behavior you want to test.

| Behavior | Scene | Measurements |
| --- | --- | --- |
| Dry crawling | Gravity, a load-bearing surface and arm contact geoms | Forward travel, arm-ground forces, slip |
| Seafloor crawling | Submerged body with buoyancy and fluid forces, plus a colliding seabed | Travel, depth, arm-seabed forces, slip |
| Open-water swimming | Free body in the water preset with clearance from terrain | Center-of-mass travel, heading, vertical excursion, contacts |
| Crossing a shoreline | A water surface and a model that varies buoyancy and fluid forces with the immersed part of each link | Depth, submerged volume and load transferred to land |

For fully submerged models, include `../../../shared/motion/still_seawater.xml` from an MJCF in `environments/<species>/anatomical/assets/`. The preset applies a uniform density of 1,025 kg/m³, dynamic viscosity of 0.00105 Pa·s and zero current throughout the scene. *Nanaimoteuthis* offsets 99.95% of each link's weight at its center of mass. This leaves 15.5 N of net weight and no passive righting torque. The load is a design choice based on the fins' lift capacity. For a species with known displaced volume and center of buoyancy, apply the buoyant force there. The uniform medium is suitable for comparing prescribed strokes. Resolving fin wakes or flow at the surface calls for a different fluid model.

MuJoCo 3.10's ellipsoid model supplies the velocity-dependent terms of added mass. The [swimmer solver](https://github.com/mesozoic-labs/mesozoic-labs/blob/main/environments/shared/motion/hydrodynamics.py) also accounts for the water that accelerates with each moving segment, including roughly 295 kg broadside on each 77 kg fin. It recomputes the water inertia and the forces from the moving frames at every physics step. Load this swimmer with `model = load_swimmer()` and use `solver = AddedMass(model)`, `solver.step(data)` and `solver.forward(data)` for the complete calculation. The XML alone retains the neutral reference. [Cephalopod physics review](https://github.com/mesozoic-labs/mesozoic-labs/blob/main/docs/reviews/CEPHALOPOD_PHYSICS_REVIEW_2026_12.md) · [Shared water preset and measurements](https://github.com/mesozoic-labs/mesozoic-labs/tree/main/environments/shared/motion#add-another-fully-submerged-animal) · [MuJoCo fluid forces](https://mujoco.readthedocs.io/en/3.10.0/computation/fluid.html)

A new swimmer can pass its compiled MJCF, body name and controller to `environments.shared.motion.open_water.sample_swimmer(model, root_body, control, seconds)`. Pass `step=solver.step` when using the added-mass solver. The body must contain the moving animal as its subtree and face along local +X. The controller receives `(model, data)` and sets actuator commands each physics step. The returned trace contains poses for replay, and `trace.metrics()` reports displacement, turn angle, depth change and peak simultaneous contacts. Record a neutral control and a fluid-off run alongside the commanded motions. Set tolerances for the new body size and stroke period.

<a id="train-the-preliminary-control-tasks" />

## Train a swimmer

Choose [*Nanaimoteuthis*](/docs/models/nanaimoteuthis_haggarti/anatomical#train-in-open-water) or [*Keuppia*](/docs/models/keuppia_levante/anatomical#train-in-open-water). Both use PPO to train one behavior per session. In the default `certify` run, start with Hold and follow the sequence below. For a short test of any task, [run an independent screen](#run-an-independent-screen).

| Stage | Behavior | What the policy must do |
| --- | --- | --- |
| 1 | `hold` | Stay within the depth, tilt and drift limits for 10 seconds. |
| 2 | `recover` | After a vertical push, regain station by 10 seconds and hold through 40 seconds. |
| 3 | `locomote` | Hold station or track a level cruise through either turn direction. |
| 4 | `follow_direction` | Track a left or right climb or dive. |

The trainer tests the policy on eight starts held out of training. **Every start must pass at both 2 ms and 1 ms** without a physics fault. One verified passing training seed unlocks the next stage for that model. Two distinct passing training seeds establish replication. The [certification board](/collaborate#certification) shows published evidence and the next task for each swimmer. The scripted recordings above stay separate from training results.

### Train for certification

1. Open the [SB3 notebook](https://colab.research.google.com/github/mesozoic-labs/mesozoic-labs/blob/main/notebooks/sb3_training.ipynb). In section 2, choose `SPECIES = "keuppia_levante"` or `"nanaimoteuthis_haggarti"`, `EMBODIMENT = "anatomical"` and `ALGORITHM = "ppo"`. Enable Drive so your earlier runs remain available.
2. Choose `MODE = "train"`, `RUN_KIND = "certify"` and `BEHAVIOR = "hold"`. Leave `CHECKPOINT_PATH` blank. Keep the model and evaluation settings unchanged. A blank step budget requests **11,000,000 steps** for Hold and 5,120 for each later stage.
3. Select **Runtime → Run all**. Open `certification.json` and `reports/summary.md` in `<species>/anatomical/ppo/<run_id>/` under the [log root](/docs/getting-started/quick-start#find-your-results).
4. After a verified pass, select the next behavior. Leave `TRUNK_FROM = "auto"` to find the prerequisite in the same log folder, or enter its run ID. A screen or a standalone policy file cannot supply the required evidence.

In [GitHub Actions](/docs/getting-started/quick-start#train-with-github-actions), select `main` and set `run_kind` to `certify`. For Hold, leave `parent_run` blank. For each later stage, enter the numeric Actions run ID from the previous successful **Train a model** run’s `/actions/runs/` URL. The workflow retrieves the prerequisite artifact. Use `trunk_from = auto` or the certified run ID inside that artifact.

For a local session, install the training dependencies in the repository root. Run Hold first, then run Recover only after Hold passes.

```bash
python -m pip install -c constraints.txt -e ".[train,viz]"
python -m environments.shared.train --species keuppia_levante --embodiment anatomical \
  run --mode train --run-kind certify --behavior hold
python -m environments.shared.train --species keuppia_levante --embodiment anatomical \
  run --mode train --run-kind certify --behavior recover --trunk-from auto
```

### Run an independent screen

For one PPO update, set `RUN_KIND = "screen"` and `TOTAL_TIMESTEPS = 5120`. In GitHub Actions, select `run_kind = screen` and leave `parent_run` blank. Any of the four tasks can run independently. The trainer writes `ppo_screen/<run_id>/` under the model’s log folder. Screens measure performance without certifying or unlocking a behavior.

At 100 decisions per second, one update covers 51.2 simulated seconds. Try either command from the same checkout.

```bash
python -m environments.shared.train --species keuppia_levante --embodiment anatomical \
  run --mode train --run-kind screen --behavior hold --total-timesteps 5120
python -m environments.shared.train --species nanaimoteuthis_haggarti --embodiment anatomical \
  run --mode train --run-kind screen --behavior follow_direction --total-timesteps 5120
```

To reopen a completed report in Colab, set `MODE = "view"` and `REPORT_DIR` to the absolute path of the run directory. Select **Run all** again.

Each run compares the policy and neutral controls on the same starts at 2 ms and 1 ms. Begin with `reports/summary.md` and `reports/report.png`. Check `reports/pairs.csv` for timestep disagreements and `reports/episodes.csv` for the first limit each trial crossed. Evaluations measure whole-body water forces and mechanical work by default. For *Keuppia*, work measures what the jet and tendons transfer to the body. It excludes energy carried away by expelled water. See the [swimming task definitions](https://github.com/mesozoic-labs/mesozoic-labs/blob/main/environments/shared/motion/SWIMMING.md) for the criteria.

To check the saved *Keuppia* policy on two more starts, load its checkpoint with zero additional decisions. Set `RUN_DIR` to the absolute path of your Hold run. Only load checkpoints you trust.

```bash
python -m environments.shared.motion.train_marine keuppia_levante --behavior hold \
    --checkpoint "$RUN_DIR/hold.zip" --timesteps 0 --eval-seeds 9002 8007 \
    --record-forces
```

### Reproduce the fin steering pilot

The earlier *Nanaimoteuthis* pilot uses a single steering action. Its fins keep driving forward even at zero steering. The pilot tests a turn against a one-second yaw disturbance on 60 combinations of target, starting bearing and disturbance. Its scripted controller passed all 60 cases with the present body. The [original PPO study](https://github.com/mesozoic-labs/mesozoic-labs/blob/main/docs/reviews/CEPHALOPOD_PHYSICS_REVIEW_2026_12.md#14-ppo-with-the-distilled-tasks) used an earlier model.

```bash
python -m environments.shared.motion.train_marine nanaimoteuthis_haggarti --behavior heading_pilot --seed 0 --timesteps 65536
```
