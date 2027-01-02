---
sidebar_position: 2
description: Train any Mesozoic Labs model on land, in water or in the air using Google Colab, GitHub Actions or a local checkout.
---

# Quick Start

All 13 models train with PPO in [Google Colab](#train-a-model-in-google-colab), [GitHub Actions](#train-with-github-actions) or [a local checkout](#train-a-model-locally). To see a movement before training, try a [walk](/docs/models/stegosaurus_stenops/anatomical#run-the-simulation), a [swim](#try-a-scripted-cephalopod-trial) or a [glide](/docs/flight-models#run-the-glide).

## Try a scripted cephalopod trial

From a local checkout, install the core dependencies and run either trial.

```bash
python -m pip install -c constraints.txt -e .
python -m environments.nanaimoteuthis_haggarti.anatomical.validate
python -m environments.keuppia_levante.anatomical.validate
```

The *Nanaimoteuthis* trial tests fin propulsion and turning in still water. The *Keuppia* trial measures a single tendon-driven arm on a dry deck. Both print their measurements and pass/fail checks. [Watch the replays and reproduce the results](/docs/aquatic-models).

## Train a model in Google Colab

1. Open the [SB3 training notebook](https://colab.research.google.com/github/mesozoic-labs/mesozoic-labs/blob/main/notebooks/sb3_training.ipynb). In section 2, choose `SPECIES`, `EMBODIMENT` and `BEHAVIOR`. All 11 species have an `anatomical` model. Compsognathus and Triceratops also have a `robot` model.
2. Set `ALGORITHM = "ppo"` and check `SEED` and `USE_GOOGLE_DRIVE`. Choose `MODE = "preflight"` to check the settings without training, or `MODE = "train"` to train.
3. For a short run, set `TOTAL_TIMESTEPS` to the last column below. Leave it blank to use the default. A full Hold run can take hours.
4. Choose **Runtime → Run all**. The notebook installs the dependencies, runs the task and displays the results.

| First task | `SPECIES` | `BEHAVIOR` | Default steps | Short run |
| --- | --- | --- | ---: | ---: |
| Stand on land | `velociraptor_mongoliensis` or another species in the land curriculum | `hold` | 11,000,000 | 65,536 |
| Adjust a walk | `stegosaurus_stenops` | `locomote` | 3,360 | 168 |
| Hold position with fins | `nanaimoteuthis_haggarti` | `hold` | 11,000,000 | 5,120 |
| Hold position with a jet | `keuppia_levante` | `hold` | 11,000,000 | 5,120 |
| Control a glide | `quetzalcoatlus_northropi` | `glide` | 32,000 | 800 |
| Hold a steady descent | `quetzalcoatlus_northropi` | `hold` | 800 | 800 |

For [Stegosaurus](/docs/models/stegosaurus_stenops/anatomical) and [Quetzalcoatlus](/docs/models/quetzalcoatlus_northropi/anatomical), use `preflight` or `train`. Choose a positive multiple of 168 steps for walking or 800 for gliding.

For [aerial training](/docs/flight-models#train-aerial-behaviors), choose `hold`, `recover`, `locomote` or `follow_direction`. Each task defaults to 800 steps. You can start any task independently or transfer from the preceding one. Aerial runs are experimental and have no certification gate.

For [swimming certification](/docs/aquatic-models#train-for-certification), keep `RUN_KIND = "certify"`. Train `hold`, `recover`, `locomote` and `follow_direction` in that order. After Hold, leave `TRUNK_FROM = "auto"` to find the previous stage’s verified run. For a short, independent test of any swimming behavior, select `RUN_KIND = "screen"` and 5,120 steps. Screens cannot unlock later stages.

The land curriculum covers Velociraptor, T. rex, Brachiosaurus, Dibothrosuchus, Compsognathus, Allosaurus and Triceratops, including both robot models. Train one behavior per session. Start with `hold`, then choose `recover`, `locomote` and `follow_direction` in order. Each later stage needs the previous stage’s certified checkpoint and normalization statistics. Leave `TRUNK_FROM = "auto"` to find compatible runs. See [Behavior Recipes](/docs/training/recipes) for checkpoint reuse.

## Train with GitHub Actions

1. Under **Actions**, open [Train a model](https://github.com/mesozoic-labs/mesozoic-labs/actions/workflows/train.yml) and choose **Run workflow**. You need write access to the repository. You can also enable Actions in your own fork.
2. Choose a branch, species and embodiment. Enter the behavior from the table above, or leave it blank for the model’s first task. Choose a seed and enter a short step budget. A blank budget uses the model default, which can exceed the 320-minute training limit.
3. Run `preflight` to check the selection. Start another run with the same settings in `train` mode to train the model.
4. On the run page, download `training-<run_id>-<attempt>` under **Artifacts** within 14 days. It includes `console.log` and the run files. Anyone signed in to GitHub can download artifacts from a public repository.

For swimmers, select `main` and leave `run_kind` on `certify` for the curriculum. After Hold, put the previous successful **Train a model** run’s numeric Actions ID in `parent_run`. Keep `trunk_from` on `auto` or enter the certified run ID within that artifact. For an independent test, select `screen` and leave `parent_run` blank.

## Train a model locally

Follow the [installation guide](installation.md#local-install). From the repository root, check a configuration with the same model and behavior as in Colab or Actions.

```bash
python -m pip install -c constraints.txt -e ".[train,viz]"
python -m environments.shared.train --species stegosaurus_stenops --embodiment anatomical \
  run --mode preflight --behavior locomote --total-timesteps 168
```

Change `--mode preflight` to `--mode train` to train. To try a robot, use `--species compsognathus_longipes` or `--species triceratops_horridus` with `--embodiment robot` and `--behavior hold`. Use the step budget for standing on land.

## Find your results

Training writes `<species>/<embodiment>/<tree>/<run_id>/` under `logs/` locally or `MyDrive/mesozoic-labs/logs/` when you enable Drive. A Colab runtime without Drive loses its files when the runtime is deleted. The Actions artifact preserves the same folder structure.

- **Land curriculum** — A PPO certification run saves the stages under `ppo/<run_id>/stages/` and the report under `ppo/<run_id>/reports/`.
- **Swimming curriculum** — Check `ppo/<run_id>/certification.json` for the verdict and `ppo/<run_id>/reports/summary.md` for the measurements.
- **Stegosaurus, independent swimming screens and Quetzalcoatlus** — Open `ppo_screen/<run_id>/run.json` for the species, embodiment and behavior. Read `evaluation.json` for walking or gliding and `reports/summary.md` for swimming.

The [Drive layout](https://github.com/mesozoic-labs/mesozoic-labs/blob/main/docs/DRIVE_LAYOUT.md) explains how the summary notebook separates these evaluations from certified curriculum results.

## Train a land animal locally

The following examples use Velociraptor to show how the land curriculum works. Complete the [local setup](#train-a-model-locally) first.

### View the Model

Open the viewer from the repository root on a computer with a display.
On macOS, use `mjpython` in place of `python`.

```bash
python -m environments.velociraptor_mongoliensis.scripts.view_model --embodiment anatomical
```

### Train with Curriculum Learning

Start with a Velociraptor learning to hold its stance. A full run can take hours.

```bash
python -m environments.shared.train --species velociraptor_mongoliensis --embodiment anatomical \
  curriculum --algorithm ppo --target hold
```

Omit `--target hold` to run the full curriculum in one command. The trainer
advances from Hold to Recover, Locomote and Follow Direction. Use
`--target locomote` to stop after walking. Each stage writes `gate_verdict.json`.
The next stage starts only if its parent passes.

The [model page](/docs/models/velociraptor_mongoliensis/anatomical) lists the
training budget and pass criteria for each stage. To reuse a certified
checkpoint with `--trunk-from`, resume a run or train a single stage by hand,
see [Behavior Recipes](/docs/training/recipes#on-the-command-line).

### Evaluate a Trained Policy

Set `CHECKPOINT` to the path of your saved policy ZIP file. Keep its
`_vecnorm.pkl` normalization file in the same directory.

```bash
python -m environments.shared.train --species velociraptor_mongoliensis --embodiment anatomical \
  eval "$CHECKPOINT" --algorithm ppo --no-render
```

Omit `--no-render` to watch the evaluation on a computer with a display.

### Override Hyperparameters

```bash
# Change the learning rate and survival reward without editing the TOML files
python -m environments.shared.train --species velociraptor_mongoliensis --embodiment anatomical \
  train --stage 1 --override ppo.learning_rate=1e-3 env.alive_bonus=3.0
```

### Run Tests

Install the test dependencies and run the Velociraptor suite.

```bash
python -m pip install -c constraints.txt -e ".[test]"
python -m pytest environments/velociraptor_mongoliensis/tests
```

## Run a Gymnasium simulation in Python {#basic-training-loop-python}

This example samples random controls to exercise the environment. It runs without a trained policy. Replace the Gymnasium ID with any [registered model ID](/docs/api/overview#gymnasium-registration) to try another model.

```python
import gymnasium as gym

import environments  # Registers the MesozoicLabs environments

with gym.make("MesozoicLabs/VelociraptorMongoliensis-Anatomical-v0") as env:
    obs, info = env.reset(seed=42)
    for step in range(1000):
        action = env.action_space.sample()
        obs, reward, terminated, truncated, info = env.step(action)
        if terminated or truncated:
            obs, info = env.reset()
```
