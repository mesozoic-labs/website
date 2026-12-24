# How the models under /play were made

The [README](https://github.com/mesozoic-labs/website#add-an-animal-or-a-robot-to-play) says how to add or replace one. The commands run in the folder of the website, with the other repositories checked out next to it.

## tyrannosaurus_rex

`model.glb` and `body.json` show the adult T. rex of [mesozoic-skins](https://github.com/mesozoic-labs/mesozoic-skins) at commit `4dee1cb`, with its walk. That repository keeps its large files in Git LFS, so install Git LFS before you clone it.

```sh
node scripts/export-exhibit.mjs ../mesozoic-skins/tyrannosaurus_rex/adult.xml static/exhibits/tyrannosaurus_rex
```

## triceratops_robot

`designs/` holds `environments/triceratops_horridus/robot/assets/triceratops_horridus_robot.xml` of [mesozoic-labs](https://github.com/mesozoic-labs/mesozoic-labs), as it was after its changes on 29 November 2026 (commit `2e66335c`) and 11 December 2026 (commit `43608973`).

`skin.glb` comes from an earlier study in [triceratops-robot](https://github.com/mesozoic-labs/triceratops-robot), at commit `698b46c`. Its parts have other names than those of the robot, so `--rename` says which belong together.

```sh
node scripts/export-exhibit.mjs ../triceratops-robot/hardware/triceratops_build/refinement60/models/refined/triceratops.xml static/exhibits/triceratops_robot \
  --onto static/exhibits/triceratops_robot/designs/2026-12-11.xml --texture 512 --triangles 45000 \
  --rename chassis=torso,exterior_jaw=jaw,exterior_left_lid=left_lid,exterior_right_lid=right_lid,left_fore_=fl_,right_fore_=fr_,left_hind_=rl_,right_hind_=rr_
```

## Pictures

`node scripts/exhibit-pictures.mjs` takes `poster.webp`, `poster-dark.webp` and `share.jpg` from the pages themselves.
