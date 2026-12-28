# The robot in nine stages, each paid by itself

**Status, December 2026: a plan. Nothing has been ordered or built, and no shop has made an offer.** Why the stages come
in this order: D82 in the [decision log](../hardware/triceratops_build/DECISION_LOG.md), which calls them steps.

You pay for one stage at a time. Each one ends with something that works, and its tests say whether the money for the
next one is well spent. How to build them stands in [the guide](guide/README.md), so far for the rig and parts of the
first leg.

> [!CAUTION]
> Stage 0 is for everybody. From stage 1 on you work with 48 V and with motors that break fingers. While they have
> power, a second person is near you, and children and visitors are out of the room. Read [Safety](../SAFETY.md) before
> you pay for anything.

## The nine stages

<!-- made by parts/steps.py: steps -->

| Stage | What you have at the end | Likely cost,<br>low to high | Sum so far | How far it is |
| --- | --- | --- | --- | --- |
| 0. Look at it on your computer | A simulated robot that bows for you, and a virtual motor that you have stopped yourself | **$0** | $0 | works today |
| [1. Motor rig](#1-motor-rig) | One motor after the other on a table, measured. You know which ones the robot needs | **$2,800**<br>$2,300 to $4,800 | $2,800 | designed and checked. Files and chapters are here |
| [2. First hind leg with its control box](#2-first-hind-leg-with-its-control-box) | One leg that steps, presses and gestures on a stand | **$4,000**<br>$2,900 to $7,000 | $6,800 | designed and checked. Its order list and building instructions come next |
| [3. First front leg](#3-first-front-leg) | The other leg design, tested before you buy its copy | **$2,500**<br>$1,700 to $4,500 | $9,300 | not designed yet |
| [4. The other two legs](#4-the-other-two-legs) | All four legs | **$5,100**<br>$3,700 to $8,700 | $14,400 | follows from 2 and 3 |
| [5. Body with computer](#5-body-with-computer) | A robot that stands, bows, breathes and walks on a power cable | **$3,900**<br>$3,000 to $6,700 | $18,300 | not designed yet, comes next |
| [6. Battery and wireless stop button](#6-battery-and-wireless-stop-button) | It walks without the cable | **$1,500**<br>$1,300 to $2,600 | $19,800 | not designed yet |
| [7. Head](#7-head) | The face and its moods | **$1,800**<br>$1,300 to $3,000 | $21,600 | bones and electronics are drawn, then a pause until the robot walks |
| [8. Tail, voice, lights, skin](#8-tail-voice-lights-skin) | The finished animal | **$2,400**<br>$1,700 to $4,200 | $24,000 | room, weight and plugs are kept for them |
| [9. Spares, road case, barriers](#9-spares-road-case-barriers) | The first public demo | **$2,600**<br>$1,900 to $4,800 | $26,600 | not planned in detail |
| **Together** |  | **$26,600**<br>$19,800 to $46,200 |  |  |
| **With 7 % in reserve** |  | **$28,500** |  |  |

US dollars, with 8 % sales tax and shipping in the United States. Elsewhere count with your own tax, and with duty on
what comes from abroad.

<!-- end: steps -->

- **Likely** is what to count on.
- **Low** takes the best price that we have seen for every part, **high** a dear shop or a dearer kind.
- **The reserve** is for what breaks and what we forgot.

<!-- made by parts/steps.py: how sure -->

**How sure is that?** Of the $26,600, about $13,100 rest on prices that somebody has seen. About $13,500 are estimated,
most of it for the metal parts of the legs, the skin and the head.

<!-- end: how sure -->

<!-- made by parts/steps.py: leg by leg -->

**Leg by leg costs about $1,000 more** than all four legs at once, because a workshop has to prepare its machines three
times (estimated). In return you pay for no leg twice when the first one shows a mistake.

<!-- end: leg by leg -->

### Not in these sums

<!-- made by parts/steps.py: left out -->

| What | About | Remark |
| --- | --- | --- |
| Tools for the rig | $520 | If you own none. Borrow what you can ([chapter 1](guide/01-before-you-start.md#tools)) |
| Tools for the leg's box | $270 | Lab supply with two outputs, soldering iron, thermometer. Borrow the supply, you need it for one afternoon ([chapter 12](guide/12-wire-the-leg.md#tools)) |
| A second battery | $210 | For a demo of more than half an hour |
| A radio stop with a certificate | $1,900 | If a host asks for one. Perhaps $800 more for its receiver ([the parts record of November 2026](../hardware/triceratops_kickoff/PARTS_PREMIUM.md)) |
| Three extras | $170 | A frill that swings forward, a camera in the snout, a purr that a hand can feel ([the plan for head and tail](expression.md)) |
| Travel, freight to a demo, your own time |  | Nobody has counted them |

<!-- end: left out -->

## Where you can stop

After these stages you have something whole:

<!-- made by parts/steps.py: stop -->

| After stage | Paid so far | What you have |
| --- | --- | --- |
| 1. Motor rig | $2,800 | A test stand for both kinds of motors, and numbers about them that stand in no data sheet |
| 2. First hind leg with its control box | $6,800 | A leg on its stand that you can teach to move. Not for visitors: it breaks hands |
| 5. Body with computer | $18,300 | A robot that walks on a cable, with weights in place of head and tail |
| 6. Battery and wireless stop button | $19,800 | The same robot without the cable. It walks wherever the floor is flat |

<!-- end: stop -->

**Start for less:** stage 0 costs nothing. Stage 1 can begin
[with the smaller motor alone](guide/02-order-the-rig.md#what-it-costs-and-what-can-wait). And
[the head on a stand](../cad/head/README.md) is a small project of its own for your desk, without rig and legs. Its
guide is not written yet.

## When you pay, and when it walks

**Pay** is the likely cost with the reserve. **Wait** is the time until the last parcel is there. **Work** is the time of
one person until everything is built and has passed its tests. The last columns count months from the day on which you
order the rig.

<!-- made by parts/steps.py: pace -->

With 12 hours a week:

| Order | Pay,<br>wait, then work | With $3,000<br>a month | With $2,000<br>a month |
| --- | --- | --- | --- |
| 1. Motor rig | $2,970<br>4 weeks, 43 hours | 0 | 0 |
| 2. Control box | $1,470<br>3 weeks, 40 hours | 2 | 2 |
| 2. First hind leg and its stand | $2,860<br>4 weeks, 40 hours | 2 | 2 |
| 3. First front leg | $2,700<br>4 weeks, 40 hours | 4 | 4 |
| 4. Motors for two legs | $2,090<br>2 weeks, 10 hours | 6 | 6 |
| 4. Metal parts for two legs | $3,360<br>4 weeks, 45 hours | 6 | 6 |
| 5. Body with computer | $4,160<br>4 weeks, 60 hours | 6 | 8 |
| **The robot walks on a cable** | 40 hours | **10** | **11** |
| 6. Battery and wireless stop button | $1,600<br>2 weeks, 20 hours | 10 | 11 |
| **The robot walks without a cable** | 10 hours | **11** | **12** |
| 7. Head | $1,930<br>3 weeks, 45 hours | 10 | 11 |
| 8. Tail, voice, lights, skin | $2,580<br>3 weeks, 50 hours | 10 | 11 |
| 9. Spares, road case, barriers | $2,780<br>2 weeks, 8 hours | 10 | 13 |
| **First public demo** | 25 hours | **13** | **15** |

**The first public demo is possible about 13 months after the first order,** with $3,000 a month and 12 hours a week.
Your time decides more than your money: this is 480 hours of work for one person. With 20 hours a week it is month 11,
with 8 hours month 18, and more money makes nothing faster.

Months from the first order to the first public demo:

| Hours a week | $3,000<br>a month | $2,000<br>a month | $3,000, and all takes a quarter longer | $3,000, and nothing is ordered early |
| --- | --- | --- | --- | --- |
| **8** | 18 | 18 | 22 | 21 |
| **12** | 13 | 15 | 17 | 17 |
| **20** | 11 | 14 | 12 | 13 |

<!-- end: pace -->

What the table assumes:

1. **Everything works at the first try.** The second table shows what happens when it does not.
2. **The drawings are ready when their turn comes.** Today that is true for stage 1 only.
3. **One person does one thing after the other.** The hours of the rig and of the control box stand in their chapters.
   Those of the other stages are guesses, because these stages are not designed yet. Evenings for orders, and the time
   to learn something, come on top.
4. You put aside the same amount at the start of every month, and keep what is left. With $2,000 a month the rig is paid
   for with the second amount, so you begin to save a month before you order.
5. All times are estimated. A single part can hold up a stage for months when it is sold out, such as two parts of
   [the body](#5-body-with-computer).
6. [What is safe to order early](#what-you-may-order-early-and-what-never) is ordered early.

For another amount in a month, and other hours in a week:

```bash
python -m parts.steps --pace 1500 --hours 20
```

## What has to be true before you pay for the next stage

[The guide](guide/README.md#the-gates) calls these places gates A to D. The numbers here are calculated or simulated.
Your tests replace them.

### Gate A, before stage 1: you are ready

You have pressed the red button of the virtual rig, and you have the table, the tools and a second person:
[the check of chapter 1](guide/01-before-you-start.md#check-before-you-go-on). The shops have answered
[your questions](guide/02-order-the-rig.md#ask-before-you-pay), and with their answers the sum still fits.

### Gate B, before stage 2: the motors have answered

The rig asks both motors, one after the other ([chapter 9](guide/09-test-the-motors.md)):

| Question | Go on when | If not |
| --- | --- | --- |
| Does it let go? [`first-motion`](guide/09-test-the-motors.md#does-it-obey) | it does whenever it is told to, and 3 times out of 3 when nobody talks to it | **Nobody goes on with this motor.** Ask its maker |
| Is it fast enough? [`delay`](guide/09-test-the-motors.md#how-long-until-the-torque-arrives) | 99 of 100 jumps arrive within 10 ms | The robot learns to walk again in simulation, with your number |
| Does the simulated robot still walk with all your numbers? | it does | Change the motors, the weight or the walk first |

**How much torque an X4 holds for good decides the most**
([`hold`](guide/09-test-the-motors.md#how-much-torque-does-it-hold-for-good)). The hind knees get hottest when the robot
walks, and there it has no margin: its maker promises 8.5 N·m at rest. The test `inertia` says which column counts. For
a robot of 18.5 kg:

<!-- made by parts/steps.py: motors -->

| The X4 holds, if its rotor is light | or if it is heavy | Then |
| --- | --- | --- |
| 7.9 N·m or more | 8.7 N·m or more | The X4 goes to every place where it is planned. **Order the leg** |
| 7.2 to 7.9 N·m | 7.9 to 8.7 N·m | The X4 stays, but the robot has to rest between walks, or get lighter. **Decide which, then order the leg** |
| 5.8 to 7.2 N·m | 6.2 to 7.9 N·m | The larger X6 goes into both hind knees: about $320 and 1.0 kg more for the robot. The leg is drawn for it, with three other parts. **Order the leg with these** |
| less | less | The X6 in the hind hips too, or a robot that only crawls. **Order nothing.** This plan has to be made again |

**The X6** has to hold 7.8 N·m in a front knee, and 7.0 N·m at the very least. In a hind knee it is 9.1 and 8.2 N·m. If
it holds less, the robot has to get lighter before anybody pays for a front leg.

<!-- end: motors -->

**With the electric parts chosen so far the robot comes to about 20 kg.** The 18.5 kg are an aim, and a heavier robot
needs more torque. Until its body is drawn, the column for 20 kg counts. It stands in
[chapter 9](guide/09-test-the-motors.md#how-much-torque-does-it-hold-for-good), and
[the rig's page](../cad/rig/README.md#what-the-answers-decide) has the numbers for other weights.

### Gate C, before stage 3: the first leg has lived through a stumble

[Chapter 13](guide/13-zero-and-test-the-leg.md) tests the leg on its stand:

| Question | Go on when | If not |
| --- | --- | --- |
| Does it stop? [`stops`](guide/13-zero-and-test-the-leg.md#part-c-the-stop-buttons) | 20 of 20 for each red button, and 10 of 10 with `--standing --sit-down`: the leg stands, and its relay waits as in the robot | This stop circuit goes into no robot |
| Does the foot press as it is told? [`press`](guide/13-zero-and-test-the-leg.md#how-hard-does-the-foot-press) | it does from 20 to 91 N, within 15 % | Something in this leg is wrong. Find it |
| Does the knee stay cool enough? [`warm`](guide/13-zero-and-test-the-leg.md#part-f-heat) | it does not say `TOO LITTLE`, and its last lines still choose the motors that you have | Its last lines have read the table of gate B with the torque that the knee held here. **They count** |
| What does the gear survive? [`stumble`](guide/13-zero-and-test-the-leg.md#part-h-the-stumble-test) | nothing breaks when the foot hits a bar at up to 1.0 m/s | **Order no other X4.** First a softer sole, a rod that gives, or a larger motor |

The last test may break a motor. That is its purpose: one now is cheaper than seven later. The knee feels only at
1.5 m/s what it feels when the whole robot stumbles (simulated). Go on to there if you are ready to lose the motor.

And the stand has to get stronger, because a front leg's stumble is too much for it
([the frame under load](../cad/stand/README.md#the-frame-under-load)).

### Gate D, before stages 4 and 5: the front leg has passed too

- **The front leg passes the same four tests.** Its chapter is not written yet. A stumble hits its hip harder than the
  hip of a hind leg (simulated).
- **Both legs weigh what their drawings say.** With heavier legs the table of gate B changes.
- For the body, **nothing is open any more** in
  [the plan of its electrics](../electrical/robot.md#what-has-to-be-settled-before-anyone-buys), such as the contactors,
  the clamp for twelve motors, and the small controller that cuts the power when a joint runs too fast. Today all of it
  is open.

### Before stages 6 to 9: the robot walks on its cable and stops every time

These stages are not designed yet, and neither are their tests. The design names these numbers today.

**Before the battery, the head and the skin** (stages 6 to 8):

| What you test | The design says |
| --- | --- |
| The robot stands on four scales, with weights in place of head, tail, skin and battery | 18.5 kg together, 19.6 kg at most, and 54.4 to 55.5 % of it on the front feet (simulated) |
| Each red button makes it sit, then takes its power | Every time. After 1.5 s the relay does it, whatever the controller does |
| It walks on its cable until no motor gets warmer | Below 75 °C, where the controller warns |
| How much power it takes for that | 150 to 280 W (assumed, [the robot's current](../electrical/robot.md#how-much-current)). Then the battery lasts 25 to 45 minutes. With more it has to be larger |

**Before a public demo** (stage 9):

| What you test | The design says |
| --- | --- |
| The wireless button makes it sit, and so does a lost signal | Every time |
| The battery guard makes it sit and takes the power before a cell is empty | Every time |
| Head and tail let go when somebody pulls too hard | 7 ± 1.5 N·m at the foot of the neck ([the plan for head and tail](expression.md#head-and-tail-hang-in-bearings-not-on-servos)) |
| A force gauge at every place that can pinch | Up to 160 N today (calculated, [where it pinches](expression.md#where-it-pinches)). That is too much for a finger, so nobody may touch the robot |

Host and insurer also have to agree in writing, and they have to know that no stop of this robot is certified. People
stay 1 m away from everything that the robot can reach (proposed).

## What you may order early, and what never

| Order | Not before | Why |
| --- | --- | --- |
| Control box and circuit boards | The rig has let go of both motors every time | Any leg needs them. If the hind knees get the X6, look at fuses and clamp once more |
| Body | Gate D. It need not wait for the other two legs | Those two are copies |
| Battery, head, tail, skin, things for the demo | The robot walks on its cable. They need not wait for each other | Only then do you know how much power it takes and what weight it carries |

**Never before the tests,** not even with a discount:

- **Metal parts and motors of the first leg** before the rig has answered. The X6 needs other holes and more room.
- **The front leg, and any other X4,** before gate C.
- **Electric parts of the body** while their page has open points.
- **Batteries** before their guard, their charger and their steel box are there, and before
  [Safety](../SAFETY.md#the-whole-robot-later) says how to charge, store and carry them. They age in the drawer, too.

## What works again, and what is left over

<!-- made by parts/steps.py: again -->

| What | Bought in stage | Works again in stage | New it costs |
| --- | --- | --- | --- |
| Motor X4 of the rig | 1 | 2, in the first hind leg | $269 |
| Motor X6 of the rig | 1 | 3, in the knee of the first front leg | $428 |
| Supplies, contactor, clamp, stop button, small controller, box, terminals | 1 | 2, in the control box of the leg | $959 |
| Profiles, brackets, clear sheet, load cell, board | 1 | 2, in the stand of the leg | $270 |
| The spare circuit board | 2 | 5, in the body | $86 |
| *Not counted:* safety relay and stop button of the leg's box | 2 | 5, in the body. But then no leg can go back on its stand | $478 |

<!-- end: again -->

Prices in this table are without tax and shipping. The 48 V supply of the rig later feeds the battery charger, and
perhaps the robot's cable. Nobody has checked the second yet.

**Left over at the end** are the steel disc, the arm and the plates of the rig, the stand of the leg and its control
box. Keep them as long as the robot lives: a motor that sounds odd goes back on the rig, a repaired leg on its stand.
The next robot could use all of it. If you never build one, others may want the load cell, the safety relay and the
rest of the box. We count nothing for that, because nobody has looked for prices of used parts.

## What each sum consists of

- **read**: a shop's price on that day, mostly from a search result. Most shops' own pages could not be opened.
- **estimated**: nobody has seen a price for just this.

Look again before you order. The order lists with part numbers stand in [`parts/`](../parts/README.md), so far for
stage 1 only.

<!-- made by parts/steps.py: sums -->

### 1. Motor rig

| What | Low | Likely | High | Source |
| --- | --- | --- | --- | --- |
| Frame, lever, disc, clear sheet, load cell | $431 | $573 | $1,196 | read, [the rig's list](../cad/rig/README.md#prices) |
| Brake for one more test, an extra | $19 | $32 | $56 | read, [the rig's list](../cad/rig/README.md#prices) |
| Two motors, an X4 and an X6 | $697 | $697 | $1,142 | read 24 Dec 2026, [the rig's list](../cad/rig/README.md#prices) |
| Electronics box with supplies and cables | $819 | $1,079 | $1,852 | read, [the rig's list](../cad/rig/README.md#prices) |
| Sales tax of 8 %, $200 for shipping | $357 | $391 | $540 |  |
| **Stage 1** | **$2,323** | **$2,772** | **$4,786** |  |

- **Frame, lever, disc, clear sheet, load cell:** The plates from the laser shop are estimated.
- **Two motors, an X4 and an X6:** The maker's shop in the United States. High: other shops.

### 2. First hind leg with its control box

| What | Low | Likely | High | Source |
| --- | --- | --- | --- | --- |
| More parts for the box, cables along the leg | $759 | $949 | $1,509 | read, [the list of the leg's electrics](../electrical/bill.yaml) |
| Two circuit boards, made and fitted | $123 | $173 | $314 | estimated, [the board's page](../electrical/pcb/README.md#price) |
| Duty on these boards, 37.5 % | $46 | $65 | $118 | estimated, [the board's page](../electrical/pcb/README.md#shipping-and-duty) |
| Sales tax of 8 %, $90 for shipping | $164 | $185 | $245 |  |
| *Control box* | *$1,093* | *$1,372* | *$2,186* |  |
| Two motors X4 | $538 | $538 | $800 | read 24 Dec 2026, [the rig's list](../cad/rig/README.md#prices) |
| Metal and printed parts of the leg | $776 | $1,446 | $2,710 | estimated, [cad/leg/README.md](../cad/leg/README.md#what-it-costs) |
| Bushings, springs, pins, screws | $149 | $285 | $578 | estimated, [cad/leg/README.md](../cad/leg/README.md#what-it-costs) |
| The stand, on top of the rig's frame | $76 | $97 | $216 | read, [the stand's page](../cad/stand/README.md) |
| Sales tax of 8 %, $120 for shipping | $243 | $309 | $464 |  |
| *First hind leg and its stand* | *$1,783* | *$2,675* | *$4,769* |  |
| **Stage 2** | **$2,875** | **$4,047** | **$6,955** |  |

- **More parts for the box, cables along the leg:** What the leg needs besides the electronics of the rig. The safety
  relay alone is $435 of it.
- **Two circuit boards, made and fitted:** One is the spare. It goes into the body in stage 5.
- **Duty on these boards, 37.5 %:** In the United States, on boards from China. It changes often.
- **Two motors X4:** The third one comes from the rig.
- **Metal and printed parts of the leg:** Worked out from the drawings with a rule. No workshop has been asked yet.
- **Bushings, springs, pins, screws:** Many are sold only in packs, enough for two to four legs.

### 3. First front leg

| What | Low | Likely | High | Source |
| --- | --- | --- | --- | --- |
| Two motors X4 | $538 | $538 | $800 | read 24 Dec 2026, [the rig's list](../cad/rig/README.md#prices) |
| Metal and printed parts of the leg | $776 | $1,446 | $2,710 | estimated |
| Bushings, springs, pins, screws | $50 | $100 | $230 | estimated |
| Cables and plugs along the leg | $64 | $101 | $159 | read, [the list of the leg's electrics](../electrical/bill.yaml) |
| Changes to the stand | $20 | $60 | $150 | estimated, [the stand's page](../cad/stand/README.md#the-frame-under-load) |
| Sales tax of 8 %, $100 for shipping | $216 | $280 | $424 |  |
| **Stage 3** | **$1,663** | **$2,525** | **$4,473** |  |

- **Two motors X4:** The X6 for the knee comes from the rig.
- **Metal and printed parts of the leg:** The same as for the hind leg, until this one is drawn.
- **Bushings, springs, pins, screws:** Less than the first time, because packs are left.
- **Cables and plugs along the leg:** The same as along the hind leg.
- **Changes to the stand:** As it is, a stumble with a front leg is too much for it. The change is not designed yet.

### 4. The other two legs

| What | Low | Likely | High | Source |
| --- | --- | --- | --- | --- |
| Five motors X4 | $1,345 | $1,345 | $2,000 | read 24 Dec 2026, [the rig's list](../cad/rig/README.md#prices) |
| One motor X6 | $428 | $428 | $742 | read 24 Dec 2026, [the rig's list](../cad/rig/README.md#prices) |
| Sales tax of 8 %, $40 for shipping | $182 | $182 | $259 |  |
| *Motors for two legs* | *$1,955* | *$1,955* | *$3,001* |  |
| Metal and printed parts of two legs | $1,300 | $2,370 | $4,390 | estimated |
| Bushings, springs, pins, screws | $110 | $220 | $480 | estimated |
| Cables and plugs along two legs | $127 | $202 | $317 | read, [the list of the leg's electrics](../electrical/bill.yaml) |
| Sales tax of 8 %, $120 for shipping | $243 | $343 | $535 |  |
| *Metal parts for two legs* | *$1,780* | *$3,136* | *$5,722* |  |
| **Stage 4** | **$3,735** | **$5,091** | **$8,724** |  |

- **Metal and printed parts of two legs:** One hind and one front leg. They cost less than two first legs, because about
  half of their parts are the same.

### 5. Body with computer

| What | Low | Likely | High | Source |
| --- | --- | --- | --- | --- |
| Frame of aluminium sheet, skid under the belly | $390 | $680 | $1,350 | estimated |
| Computer Jetson Orin Nano Super, disk of 500 GB | $479 | $519 | $688 | read 24 Dec 2026, [cnx-software.com](https://www.cnx-software.com/2026/07/22/nvidia-increases-the-price-of-jetson-modules-and-devkits-by-up-to-101/) |
| Safety relay and two stop buttons | $465 | $528 | $837 | read, [the list of the leg's electrics](../electrical/bill.yaml) |
| Contactors, clamp, capacitors, fuses, lamps | $400 | $466 | $773 | read, [the plan of the robot's electrics](../electrical/robot.md#what-has-to-be-settled-before-anyone-buys) |
| Converters from 48 V to 24 V and to 12 V | $93 | $94 | $150 | read 24 Dec 2026, [jameco.com](https://www.jameco.com/z/DDR-60L-24-MEAN-WELL-60W-DIN-Rail-Type-DC-DC-Converter-18-75VDC-Input-L-Series-24V-2-5A-Output_2276279.html) |
| Plugs, sockets and wires in the body | $120 | $170 | $300 | estimated |
| Small controller and plugs for the circuit board | $42 | $42 | $57 | read, [the list of the leg's electrics](../electrical/bill.yaml) |
| Motion sensor BNO085 | $25 | $30 | $35 | read 24 Dec 2026, [adafruit.com](https://www.adafruit.com/products/4754) |
| Second small controller | $30 | $45 | $100 | estimated, [the plan of the robot's electrics](../electrical/robot.md#a-stop) |
| Fans, air ducts, filters | $40 | $90 | $180 | estimated, [the parts record of November 2026](../hardware/triceratops_build/design/PARTS_60CM.md) |
| 48 V supply for the cable | $268 | $268 | $308 | read 24 Dec 2026, [bravoelectro.com](https://bravoelectro.com/rsp-1000-48.html) |
| Its case and switch, 10 m of cable | $40 | $90 | $150 | estimated |
| Crane or frame on wheels, with a strap | $200 | $400 | $1,100 | read 24 Dec 2026, [homedepot.com](https://www.homedepot.com/b/Automotive-Shop-Equipment-Engine-Hoists/N-5yc1vZclaz) |
| Weights in place of head, tail, skin, battery | $20 | $40 | $80 | estimated |
| Sales tax of 8 %, $150 for shipping | $359 | $427 | $639 |  |
| **Stage 5** | **$2,972** | **$3,888** | **$6,747** |  |

- **Computer Jetson Orin Nano Super, disk of 500 GB:** The computer costs $399 since July 2026, $249 before. The disk is
  $80 to $140.
- **Safety relay and two stop buttons:** One button on the back, one at the cable.
- **Contactors, clamp, capacitors, fuses, lamps:** With nine fuses and the prices of the parts in the leg's box. Which
  types the robot gets is open.
- **Converters from 48 V to 24 V and to 12 V:** The one for 24 V costs $34 and takes 14 to 20 weeks. The one for 12 V
  costs $60 at Pololu, where it is often sold out.
- **Plugs, sockets and wires in the body:** For four legs and the power cable. A data socket alone is $21, and the body
  has four.
- **Small controller and plugs for the circuit board:** The board itself is the spare one of stage 2.
- **Second small controller:** It cuts the power when a joint runs too fast. Not designed yet.
- **48 V supply for the cable:** It takes 12 to 21 weeks when it is sold out. The rig's supply may do, but nobody has
  checked it.
- **Crane or frame on wheels, with a strap:** It catches the robot when it falls. Folding workshop cranes are $306 to
  $534 at Home Depot, elsewhere from $200. A frame on wheels is $870 to $1,100. Whether the robot can walk under one,
  nobody has checked.

### 6. Battery and wireless stop button

| What | Low | Likely | High | Source |
| --- | --- | --- | --- | --- |
| Two battery packs with six cells each | $214 | $214 | $300 | read 24 Dec 2026, [the list of the leg's electrics](../electrical/bill.yaml) |
| Battery guard | $405 | $440 | $656 | read 24 Dec 2026, [orionbms.com](https://www.orionbms.com/?p=2882) |
| Current sensor of the guard | $95 | $100 | $160 | read 24 Dec 2026, [reach.dog](https://reach.dog/shop/ev-source/products/orion-bms-02-current-sensor) |
| Charger | $175 | $180 | $448 | read 24 Dec 2026, [buddyrc.com](https://www.buddyrc.com/products/icharger-x12) |
| Steel box for charging and storing | $57 | $70 | $124 | read 24 Dec 2026, [store.flitetest.com](https://store.flitetest.com/bat-safe-lipo-charging-box) |
| Radio stop | $150 | $250 | $500 | estimated, [the plan of the robot's electrics](../electrical/robot.md#what-has-to-be-settled-before-anyone-buys) |
| Main fuse, diodes, relay, small parts | $30 | $60 | $120 | estimated |
| Sales tax of 8 %, $80 for shipping | $170 | $185 | $265 |  |
| **Stage 6** | **$1,296** | **$1,500** | **$2,573** |  |

- **Two battery packs with six cells each:** One pack is up to $150 in other shops.
- **Battery guard:** It watches every cell and can switch the battery off. Orion BMS Jr 2, the maker's list price. High:
  a dealer.
- **Current sensor of the guard:** Sold for the larger guard of the same maker. Whether it fits this one is not
  verified.
- **Charger:** It takes its power from the rig's 48 V supply. High: with a supply of its own.
- **Radio stop:** A button in the hand, and a receiver that lets go when the signal is lost. No type is chosen, and no
  price was found.
- **Main fuse, diodes, relay, small parts:** The diodes keep battery and cable apart.

### 7. Head

| What | Low | Likely | High | Source |
| --- | --- | --- | --- | --- |
| Head and neck | $1,090 | $1,503 | $2,520 | estimated, [the plan for head and tail](expression.md) |
| Its converters, fuses and USB hub in the body | $80 | $115 | $160 | estimated, [the plan for head and tail](expression.md) |
| Sales tax of 8 %, $60 for shipping | $154 | $189 | $274 |  |
| **Stage 7** | **$1,324** | **$1,807** | **$2,954** |  |

- **Head and neck:** Skull, jaw, eyes, lids, brows, skin, lights, touch, controller:
  [the head's list of parts](../cad/head/PARTS.md). About half of the amount are servos and electronics with prices from
  shops.
- **Its converters, fuses and USB hub in the body:** Tail and voice use them too.

### 8. Tail, voice, lights, skin

| What | Low | Likely | High | Source |
| --- | --- | --- | --- | --- |
| Tail with two servos | $350 | $491 | $650 | estimated, [the plan for head and tail](expression.md) |
| Loudspeaker, amplifier, two microphones | $40 | $60 | $120 | estimated, [the plan for head and tail](expression.md) |
| Touch pads on the back, light along the spine | $25 | $35 | $70 | estimated, [the plan for head and tail](expression.md) |
| Depth camera, two distance sensors, cables | $329 | $349 | $610 | read 24 Dec 2026, [shop.luxonis.com](https://shop.luxonis.com/products/oak-d-lite-1) |
| Skin of body, legs and tail, soft parts, paint | $700 | $1,190 | $2,300 | estimated, [the parts record of November 2026](../hardware/triceratops_build/design/PARTS_60CM.md) |
| Sales tax of 8 %, $120 for shipping | $236 | $290 | $420 |  |
| **Stage 8** | **$1,680** | **$2,415** | **$4,170** |  |

- **Depth camera, two distance sensors, cables:** The camera OAK-D Lite is $269, a sensor VL53L8CX $25. The cables are
  estimated. High: a camera for dark halls, $529 in our notes.
- **Skin of body, legs and tail, soft parts, paint:** You paint it yourself.

### 9. Spares, road case, barriers

| What | Low | Likely | High | Source |
| --- | --- | --- | --- | --- |
| One spare X4, one spare X6 | $697 | $697 | $1,142 | read 24 Dec 2026, [the rig's list](../cad/rig/README.md#prices) |
| Small spares | $100 | $160 | $300 | estimated, [the parts record of November 2026](../hardware/triceratops_build/design/PARTS_60CM.md) |
| Road case with foam | $550 | $800 | $1,500 | read 24 Dec 2026, [sweetwater.com](https://www.sweetwater.com/store/detail/UTL243036W) |
| Sixteen posts with belts | $220 | $356 | $412 | read 24 Dec 2026, [homedepot.com](https://homedepot.com/p/p/330459957) |
| Liability insurance for one event | $75 | $280 | $1,000 | estimated 24 Dec 2026, [insureon.com](https://www.insureon.com/small-business-insurance/special-event/cost) |
| Sales tax of 8 %, $120 for shipping | $251 | $303 | $468 |  |
| **Stage 9** | **$1,893** | **$2,596** | **$4,822** |  |

- **Small spares:** Rod ends, fuses, plugs, springs.
- **Road case with foam:** A case of 36 × 30 × 24 in is $729 at Sweetwater, elsewhere $480 to $810. It is large enough
  only if head and tail come off. One of 48 in is $1,150 to $1,330. The foam is estimated.
- **Sixteen posts with belts:** For a ring of up to 32 m. Eight cost $178 at Home Depot, elsewhere $110 to $206. The
  host may have some.
- **Liability insurance for one event:** An ordinary stand pays $49 to $278 for a day. No insurer was asked about a
  walking robot.

<!-- end: sums -->

## What has changed since the first plan

These stages cost at least $100 more or less than in the plan of 24 December 2026:

<!-- made by parts/steps.py: moved -->

- **4. The other two legs:** $5,200 then, $5,090 today. The leg that was drawn since then has fewer parts and lighter
  ones. A front leg can take 13 of the hind leg's 27 part numbers as they are.
- **5. Body with computer:** $3,700 then, $3,890 today. The safety relay counts with a dealer's price here too. The rest
  is the rounding of the first sum.
- **8. Tail, voice, lights, skin:** $2,700 then, $2,420 today. The amount for the skin in the old parts record covers
  the head too, whose skin is already in stage 7. And loudspeaker, touch pads and lights cost less than was thought.
- **All nine stages:** $27,000 then, $26,600 today.

<!-- end: moved -->

## Change this page

The amounts, times and reasons stand in [`parts/steps.yaml`](../parts/steps.yaml), or in the list that it names. Change
them there. Then write this page again, with Python 3.10 or newer and PyYAML:

```bash
python -m parts.steps
```

With `--check` behind it the program only looks. Is the page up to date? Is stage 1 still the sum of
[the rig's page](../cad/rig/README.md#prices)? Do the stages still buy exactly the motors of one robot? Does
[the guide](guide/README.md#the-stages) say the same about each stage?
