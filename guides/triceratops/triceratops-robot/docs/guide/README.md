# Build your own Triceratops

**Only stage 1, the motor rig, is ready to be ordered and built.** The first leg is drawn and checked on the computer.
Its order list comes next, so please order nothing for it yet.
[Where it stands](../../hardware/triceratops_build/PAUSED.md).

This guide is to take you from a first look to a robot of your own, also if you have never built one and have nobody to
ask. You begin on your computer, for nothing. Then you build one stage at a time, and pay for the next one only when the
last one works. Each stage has its chapters, and each chapter takes you step by step.

![A Triceratops with scaly brown skin, seen from the side. Where its left hind leg should be, the skin is open, and the robot's leg of bare aluminium stands on the floor](../images/robot/becoming.jpg)

*The leg is exactly as it is drawn. Whatever is not drawn yet still wears the skin of the living animal. None of it has
been built.*

**What it is going to be:** a Triceratops that walks on four legs, 60 cm tall and 1.2 m long. It is meant to behave like
an animal: tilt its head at a stranger, bow, flinch at a noise and fall asleep. [Expression](../expression.md) says how.
Twelve motors will move its legs. A small computer on board will run ROS 2, the common software for robots, and a
gait that was learned in simulation.

## What is true today

**Status, December 2026: the motor rig is designed and checked on the computer, the legs and the body are not finished.
Nobody has built, bought or measured any of it.** You can do stages 0 and 1 with this repository. The other stages are
drawn in part or not at all.

These numbers carry the plan, and nobody has proved them:

| Number | Today it is | You find out in |
| --- | --- | --- |
| How much torque a motor holds for as long as you like. The hind knees need 7.9 to 8.7 N·m | a promise of the maker: 8.5 N·m for the smaller motor, the X4 | [chapter 9](09-test-the-motors.md) |
| How heavy the turning part inside the X4 is. It costs torque in every step | two figures of the maker, ten times apart: one in the data sheet, one in the shop | [chapter 9](09-test-the-motors.md) |
| That a motor lets go when nobody talks to it for 0.05 seconds | a promise of the maker | the first run in chapter 9 |
| The weight of the robot | [calculated: about 20 kg](../../simulation/CHANGES.md). The aim is 18.5 kg | stage 5 |
| Every price | read in a shop or a search result, or estimated. No shop has made an offer | [chapter 2](02-order-the-rig.md) |
| Every time | estimated | your own notes |

> [!CAUTION]
> **Not a toy, and nothing for children.** From stage 1 on you work with 48 V and with motors that break fingers. Read
> [Safety](../../SAFETY.md) before you buy anything: what can hurt you at each stage, what the red button does not do,
> and what to do when something goes wrong.

## The stages

![Ten stages from the computer to the first public demo, with a gate after each one](../images/guide/steps.svg)

| Stage | What you have at the end | How far it is |
| --- | --- | --- |
| **0. Look at it on your computer** | A simulated robot that bows for you, and a virtual motor that you have stopped yourself | works today |
| **1. Motor rig** | One motor after the other on a table, measured. You know which ones the robot needs | designed and checked. Files and chapters are here |
| **2. First hind leg with its control box** | One leg that steps, presses and gestures on a stand | designed and checked. Its order list and building instructions come next |
| **3. First front leg** | The other leg design, tested before you buy its copy | not designed yet |
| **4. The other two legs** | All four legs | follows from 2 and 3 |
| **5. Body with computer** | A robot that stands, bows, breathes and walks on a power cable | not designed yet, comes next |
| **6. Battery and wireless stop button** | It walks without the cable | not designed yet |
| **7. Head** | The face and its moods | [bones](../../cad/head/README.md) and electronics are drawn, then a pause until the robot walks |
| **8. Tail, voice, lights, skin** | The finished animal | [room, weight and plugs](../expression.md) are kept for them |
| **9. Spares, road case, barriers** | The first public demo | not planned in detail |

**What each stage costs,** what that rests on, and where you can stop: [the stages and their costs](../steps.md).

**You keep the motor rig.** Its frame carries the first leg later. After that it tests a motor that sounds odd, or the
motors of your next robot.

**You learn** in stage 0 how the robot moves and what a stop does. In stage 1 you learn to drill, wire, stop and
measure: everything that the legs ask of you later, with one motor behind a clear sheet.

**Time:** an evening for stage 0. For stage 1 [39 to 47 hours of work](01-before-you-start.md#how-much-time), some
evenings for the orders, and weeks of waiting for the parcels. For the other stages there is only a
[first estimate](../steps.md#when-you-pay-and-when-it-walks).

**The head can also be a project of its own,** on a stand on your desk, without rig and legs. Its guide is not written
yet.

### The gates

Nothing for the next stage has to be bought before the tests of this one have passed. The numbers behind this table:
[what has to be true before you pay](../steps.md#what-has-to-be-true-before-you-pay-for-the-next-stage).

| Gate | Go on, and pay, only when | It stands in |
| --- | --- | --- |
| **A** before the rig | You have pressed the red button of the virtual rig. Room, table, money and a second person are there | [the check of chapter 1](01-before-you-start.md#check-before-you-go-on) |
| **B** before the hind leg | Both motors let go every time. Their numbers say which motors the leg gets | [chapter 9](09-test-the-motors.md), [what the answers decide](../../cad/rig/README.md#what-the-answers-decide) |
| **C** before the front leg | The leg stands, each red button takes its power at once, and it lives through a stumble | [chapter 13](13-zero-and-test-the-leg.md) |
| **D** before the other two legs and the body | The front leg has passed its tests too, and nothing in the body's plan is open | not written yet |

Gate B has a second half: before more motors are ordered, the simulated robot has to walk once more, with the measured
numbers. Walks are trained in [mesozoic-labs](https://github.com/mesozoic-labs/mesozoic-labs). So
[send us your numbers](../../CONTRIBUTING.md#send-in-measurements).

## What you can do today, for nothing

### Let the robot bow

Ten minutes. You need [Git](https://git-scm.com/downloads), [Python](https://www.python.org/downloads/) 3.12, 3.13 or
3.14, and 700 MB of space. Open a terminal, a window for typed commands, and type these lines. On Ubuntu
`sudo apt install git python3-venv` brings both.

```bash
git clone https://github.com/mesozoic-labs/triceratops-robot.git
cd triceratops-robot
python3 -m venv simulation/.venv
source simulation/.venv/bin/activate
python -m pip install -r simulation/requirements.txt
python -m simulation.view
```

A window shows the robot. Type `bow`, `tilt`, `yawn`, `sit` or `look_around` into the terminal and press Enter. To end
it, close the window, or type `quit`. The commands for Windows, and more to try, stand in
[`simulation/`](../../simulation/README.md#look-at-it).

### Press the red button of a virtual motor

Half an hour, with Ubuntu 24.04. In Windows [an Ubuntu inside it](06-set-up-the-computer.md#windows-and-macos) does as
well. You run the real program of the controller with motors that exist only in your computer, and stop one in the
middle of a turn. **Parts A and B of [chapter 6](06-set-up-the-computer.md) lead you through every command.** In short,
in the folder of the repository:

```bash
sudo apt install build-essential cmake
firmware/start_virtual_board.sh --profile bench --missing 2
```

In a second terminal, in the same folder:

```bash
python3 -m venv ~/trike
source ~/trike/bin/activate
pip install -e ros2_ws/src/trike_bench
export TRIKE_ROBOT=practice
python -m trike_bench setup-drive
python -m trike_bench first-motion
```

And while the motor turns, in a third:

```bash
echo stop > /tmp/trike_board.control
```

If you like this, you will like the rig. If you do not, you know it before you have paid for anything.

### Look at the parts

- The pictures of every step in [chapter 4](04-build-the-rig.md) and [chapter 5](05-wire-the-rig.md)
- The [drawings of the rig](../../machine/rig/) as PDF. The STEP files beside them are 3D models: open them with a free
  program such as [FreeCAD](https://www.freecad.org/)

## The chapters

**Stage 1, the motor rig**

| Chapter | What you have at the end |
| --- | --- |
| [1. Before you start](01-before-you-start.md) | A clear yes or no, the table, all tools |
| [2. Order the rig](02-order-the-rig.md) | Everything that shops have ready |
| [3. Order the made parts](03-order-made-parts.md) | The plates that a laser cuts for you |
| [4. Build the rig](04-build-the-rig.md) | A motor on a frame, behind a clear sheet |
| [5. Wire the rig](05-wire-the-rig.md) | A box that gives it 48 V, and a red button that takes the power away |
| [6. Set up the computer](06-set-up-the-computer.md) | The tools, tried on virtual motors |
| [7. Flash the Teensy](07-flash-the-teensy.md) | The program on the small controller board |
| [8. Set up the drives](08-set-up-the-drives.md) | A motor with a name and a number |
| [9. Test the motors](09-test-the-motors.md) | The numbers that decide which motors the robot gets |

**In this order:** 1, 2, 3. While the parcels travel, 6 and 7. Then 4, 5, 8, 9.

**Stage 2, the first hind leg.** You can read what is there. Do not order anything from it: the leg will change.

| Chapter | What you have at the end |
| --- | --- |
| 10. Order the leg | not written yet |
| [The leg stand](../../cad/stand/BUILD.md) | Turns the frame of the motor rig into a stand for the leg |
| 11. Build the leg | not written yet |
| [12. Wire the leg](12-wire-the-leg.md) | A box with two red buttons for three motors |
| [13. Zero and test the leg](13-zero-and-test-the-leg.md) | A leg that knows its zero, stops, carries and has met a bar |

## Help, and what you may do

**Something does not work, or you do not understand a sentence?** [Open an
issue](https://github.com/mesozoic-labs/triceratops-robot/issues/new/choose). [Contributing](../../CONTRIBUTING.md)
says how to send in measurements and how to change a part.

**You may build the robot, change it and sell it,** as long as you pass on
[the credit](../../LICENSE.md#how-to-give-credit). It meets no safety standard, so it is not ready for a school, a
museum or a public show: [who should not build this](../../SAFETY.md#who-should-not-build-this).
