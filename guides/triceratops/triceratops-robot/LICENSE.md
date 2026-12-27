# License and credit

**Triceratops robot by Michael Kudlaty, Mesozoic Labs**<br>
https://github.com/mesozoic-labs/triceratops-robot<br>
Copyright 2025-2026 Michael Kudlaty

You may build, use, change, share and sell the robot, its parts and its software. In return, pass on the credit.

| What | Where | License |
|---|---|---|
| Software: firmware, ROS 2, shared definition, simulation, tools | `firmware/`, `ros2_ws/`, `robot/`, `simulation/`, `calibration/`, `bench_data/`, `configs/`, `.github/`, scripts in `hardware/` | [Apache License 2.0](LICENSES/Apache-2.0.txt) |
| The machine: models, drawings, wiring, parts lists, building guide, studies | `cad/`, `electrical/`, `machine/`, `print/`, `parts/`, `docs/`, the rest of `hardware/`, the documents in this folder | [CERN Open Hardware Licence 2, Permissive](LICENSES/CERN-OHL-P-2.0.txt) |

[REUSE.toml](REUSE.toml) says it file by file. A license line inside a file counts more than this table.

## How to give credit

The credit line is:

> Triceratops robot by Michael Kudlaty, Mesozoic Labs. https://github.com/mesozoic-labs/triceratops-robot

If you have changed or added something, put "Based on the" in front of it.

- **You share files, changed or not.** Leave the credit and license lines in them, put [NOTICE](NOTICE) next to them,
  and say what you changed. This also holds when you take over only one part, one drawing or one source file.
- **You give or sell somebody a robot or a part built from these files.** Make sure they get the credit line too: on a
  label, in the manual, or on the page that comes with it.
- **You show it** in a video, a photo, a talk or an article. The licenses do not demand credit for that. Please give it
  all the same. For papers, GitHub shows a "Cite this repository" button.

## Work of others in this repository

`hardware/triceratops_build/rl/hold_ppo.py` adapts code from Stable-Baselines3, copyright 2019 Antonin Raffin, under the
[MIT License](LICENSES/MIT.txt).

The motor maker's drawings, 3D files and manuals are not part of this repository. `cad/common/fetch_maker_files.py`
downloads them from the maker.

## Older copies

Everything here was under the MIT License at first. A copy that came with the MIT License keeps it.
