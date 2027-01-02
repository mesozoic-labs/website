---
sidebar_position: 1
description: Train a Velociraptor with Proximal Policy Optimization (PPO) in Stable-Baselines3. Run one stage or start the full training sequence.
---

# PPO Training

Proximal Policy Optimization (PPO) is a policy gradient method for reinforcement learning.

Train any of the 13 models in [Google Colab](/docs/getting-started/quick-start#train-a-model-in-google-colab), [GitHub Actions](/docs/getting-started/quick-start#train-with-github-actions) or [a terminal](/docs/getting-started/quick-start#train-a-model-locally). Start with `hold` for the land curriculum and the two swimmers or `locomote` for Stegosaurus. For Quetzalcoatlus, choose `glide` for the original bank test or `hold` for the first of [four aerial behaviors](/docs/flight-models#train-aerial-behaviors).

The examples below use Velociraptor to show how PPO works in the land curriculum.

## Overview

PPO is known for:

- Stable training
- Good sample efficiency
- Easy hyperparameter tuning

## Basic Usage

```python
from stable_baselines3 import PPO
from stable_baselines3.common.vec_env import DummyVecEnv, VecNormalize
from stable_baselines3.common.monitor import Monitor

from environments.velociraptor_mongoliensis.anatomical.env import VelociraptorMongoliensisAnatomicalEnv

def make_env():
    env = VelociraptorMongoliensisAnatomicalEnv(forward_vel_weight=0.0, alive_bonus=1.0)
    return Monitor(env)

vec_env = DummyVecEnv([make_env])
vec_env = VecNormalize(vec_env, norm_obs=True, norm_reward=True)

model = PPO("MlpPolicy", vec_env, learning_rate=3e-4)
# Illustrative standalone run, not a committed curriculum-stage budget.
model.learn(total_timesteps=10_000, progress_bar=True)
model.save("velociraptor_mongoliensis_anatomical_hold")
```

Or use the shared training CLI from the repository root with curriculum learning:

```bash
# Single stage; the current budget comes from its TOML config
python -m environments.shared.train --species velociraptor_mongoliensis --embodiment anatomical \
  train --stage 1 --algorithm ppo

# The advancing stages in manifest order (per-stage hyperparameters applied automatically)
python -m environments.shared.train --species velociraptor_mongoliensis --embodiment anatomical \
  curriculum --algorithm ppo

# Train through Locomote and look for certified Hold and Recover stages in sibling runs
python -m environments.shared.train --species velociraptor_mongoliensis --embodiment anatomical \
  curriculum --algorithm ppo --target locomote --trunk-from auto
```

## PPO Hyperparameters

Each curriculum stage has a `[ppo]` table in its
[stage configuration](hyperparameters.md#config-files). Follow Direction
inherits the Locomote settings. Some models override `ent_coef_decay_timesteps`
for the shorter training budget. See [PPO parameters](hyperparameters.md#ppo-parameters)
for the rollout size, clipping range and other optimizer settings.

## Curriculum and Recipes

The default `curriculum --algorithm ppo` run trains Hold → Recover → Locomote →
Follow Direction. Use `--target hold`, `--target recover` or `--target locomote`
to stop after that stage.

Each stage writes a verdict in `gate_verdict.json`. The next stage needs a
certified parent checkpoint and its VecNormalize statistics. See
[Behavior Recipes](recipes.md#on-the-command-line) for checkpoint reuse and
commands for a single stage.

Every stage holds the statistics of the observation's last three inputs, the
command, at mean 0 / variance 1 while it trains, so the policy reads the raw
command and every VecNormalize sidecar carries that identity (decision D-D60;
[Hyperparameters](hyperparameters.md#commands)). A hold stage, whose command is
always zero, trains exactly as it would without holding those statistics.

## Published Results

The [generated model pages](/docs/models/velociraptor_mongoliensis/anatomical)
list current training budgets and gates. When a run summary is available,
check its model revision, verification status and evaluation conditions
before comparing algorithms. See [how results are published](recipes.md#publication-per-deliverable).
