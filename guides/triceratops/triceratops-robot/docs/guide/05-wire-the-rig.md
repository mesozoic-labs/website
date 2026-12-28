# 5. Wire the rig

**You need:** the finished rig from [chapter 4](04-build-the-rig.md) and the electric parts from
[chapter 2](02-order-the-rig.md). **From part E on** also the computer from
[chapter 6](06-set-up-the-computer.md) and the Teensy with its program from [chapter 7](07-flash-the-teensy.md). Neither
of the two needs anything from this chapter. Do them before part E.

**Status, December 2026: designed, calculated and simulated. Not bought, not built.** Nobody
has held these parts yet. Where a bought part may look different from the drawing, the text says so.

**What you will have at the end:** a steel box that gives one motor 48 V and talks to it, a red button that cuts this
power whatever any program does, and a three-minute test that shows every day whether the button still works.

![What is joined with what: supplies, contactor, relay module, Teensy, motor](images/rig-wiring/blocks.svg)

<!-- table: cost -->
**Cost:** $820 to $1,850, likely $1,080, before tax and shipping. Parts for $950 of it are
used again in the leg. Motors, load cell and tools are not included.
<!-- end -->

**Why it is built this way,** every price, and what happens when a single part fails:
[`electrical/rig/README.md`](../../electrical/rig/README.md).

| Part | What you do | Time (estimated) |
| --- | --- | --- |
| [A](#part-a-the-box) | Box: holes, rails, modules | 3 hours |
| [B](#part-b-wire-the-box) | 11 steps of wiring in the box | 3 hours |
| [C](#part-c-cables) | Cables of the button, the sensors, the motor and the supply | 1 hour |
| [D](#part-d-tests-without-power) | Tests with the meter, without power | 1.5 hours |
| [E](#part-e-24-v-and-the-teensy) | 24 V and the Teensy | 45 minutes |
| [F](#part-f-48-v-without-a-motor) | 48 V without a motor | 45 minutes |
| [G](#part-g-the-first-motor) | The first motor | 30 minutes |

Take two days. You need no soldering iron.

## What cuts the power

1. **The red button.** It has two contacts that open when you press. The first one opens the coil of the contactor K1
   directly. No chip and no program is involved. The second one opens the coil once more through relay 1, and it tells
   the Teensy to stop the motor.
2. **The Teensy's permit.** K1 stays closed only while the Teensy agrees. K1 opens when the USB cable is pulled, when
   the bus rises above 54 V, when a working motor falls silent, and about one second after the Teensy's own program
   hangs. When the computer freezes, K1 opens too: after about one second if a motor works, and
   **after 2 seconds if no motor works.** Whenever the Teensy has taken its permit back, and after each start, it agrees
   again only once it has seen K1 open.
3. **The motor itself.** When it hears nothing for 0.05 seconds, it lets go. No real motor has shown us this yet:
   chapter 9 tests it.
4. **Your hand.** The OUTPUT button of the 48 V supply and the switch of the power strip work even when everything
   else has failed.

**Nothing starts by itself** after a stop, a power cut or a restart. K1 holds itself through one of its own contacts.
Once it has opened, it needs a new press on START.

**The weak point: there is only one contactor.** Its contacts can weld together. Then the red button still stops the
motor through the Teensy, but the 48 V stay on. You see it at once: **the voltmeter in the door stays lit.** Then do
what stands under [If the power does not go](#if-the-power-does-not-go).

**This is enough for a motor that is screwed to a frame behind a sheet. It is not enough for the leg,** which can fall
on you or trap your hand. The box of the leg has two contactors, a safety relay that tests both before every start, a
second red button and a chip that watches the Teensy ([chapter 12](12-wire-the-leg.md)).

## Safety

- **Mains voltage, the voltage of a wall outlet, can kill.** Never open the two supplies. Pull their mains plugs before
  you work on the wires that lead to them.
- **The voltmeter decides.** Lit means 48 V at the motor: keep your hands out. Reach in only when all three are true:
  **it was lit before, it is dark now, and OUTPUT is off.** A voltmeter that was never lit proves nothing.
- **Never bridge a contact of the stop circuit,** not even for one test.
- **Never plug a motor in or out while the voltmeter is lit.**
- **Never hold START down,** and never lay anything on it. It sits on top of the box. If you hold it while the red
  button is turned back, the power comes back at once.
- **Do not go on after a stop that you cannot explain.**
- **48 V welds rings and tools to wires.** No rings, no watch. Measure with one hand: clip the black probe to its
  place and use the red one.
- **The motor breaks fingers.** It runs only behind the clear sheet of chapter 4.
- **Not alone.** From part F on somebody else is within earshot and knows the red button and the switch of the strip.

## Tools

<!-- table: tools -->
| Tool | In the list | It must |
| --- | --- | --- |
| Multimeter with a beeper and a diode test, and one test lead with a clip | `METER` | be made for CAT II 300 V or better, and show 0.1 Ω and 60 V DC |
| Crimping tool for insulated lugs, red and blue | `CRIMPER-LUGS` | have a ratchet |
| Wire stripper, side cutters | `STRIPPER` | strip 26 to 14 AWG |
| Step drill up to 22 mm or more, metric drill bits of 1 to 10 mm in steps of 0.5 mm, center punch, half-round file, small hacksaw | `STEP-DRILL` | go through steel of 2 mm. The step drill has 12 steps from 3/16 to 7/8 in, or steps of 12, 16, 20 and 22 mm. Chapter 5 says where to file a little |
| Screwdrivers: flat 0.4 × 2.5 mm for the small terminals, PH1, PH2. Wrenches: 7, 8 and 10 mm, and an adjustable one that opens to 30 mm | `SCREWDRIVERS` |  |
<!-- end -->

The tool for the ferrules comes with `FERRULE-KIT`.

## How to read the pictures and tables

- **`K1: 13`** means terminal 13 of part K1. The names of the parts are in the first picture of part A. **F** is the
  big feed terminal of a distribution block.
- **Go by the print on your part, not by the place in the drawing.** Bought modules have their terminals in an order of
  their own. If yours has other names, stop. Look into its data sheet, find the terminal that does the same, and write
  the new name into the table before you connect anything.
- **0 V and earth are two things.** 0 V is the minus side of the supplies. Earth, in the US called ground, is the third
  pin of the mains plug and all metal that you can touch. The two meet at one point only, through wire 104.
- **Every wire has a number.** Put it on both ends. Wires below 700 keep number and place when the box is used for the
  leg.
- **In a distribution block and in a lever connector all terminals are joined.** Any free one will do. The numbers only
  help to count.
- **Lengths** have something in hand. Lay the wire first, then shorten it.
- **"Leg of R11"** in a table is no wire: it is the resistor's own leg. Push thin tube over its bare part.
- **The pictures are maps.** Your wires may take other ways. Keep the thick ones 20 mm away from the thin green ones,
  and let them cross at right angles.

<!-- table: colors -->
| Color | Meaning |
| --- | --- |
| red | 48 V, plus. Always the thick wire |
| black | 0 V |
| yellow | 24 V, plus. Also behind a contact, where it is on only while the contact is closed |
| blue | 24 V, minus. Also from the coil back to it. Twisted with a white wire it is CAN low |
| green | signals of the Teensy, 0 to 3.3 V |
| white | 3.3 V. Twisted with a blue wire it is CAN high |
| green-yellow | earth and frame |
<!-- end -->

**Ends.** A stranded wire gets a ferrule where it goes into a terminal, unless the table says something else. Strip it
as long as the metal part of the ferrule, push the ferrule on until no copper shows, crimp, and tug.

| Wire | Ferrule |
| --- | --- |
| 14 AWG | 2.5 mm² |
| 18 AWG | 1 mm² |
| 20 AWG | 0.5 mm² |
| 24 AWG | 0.25 mm². If your set has none: 0.5 mm², the bare end folded double |
| 26 AWG | 0.25 mm² or 0.5 mm², the bare end folded double |
| 20 AWG into a terminal of K1 | 1 mm², the bare end folded double. Otherwise the big clamp does not hold it |
| Two ends in one small terminal: two of 20 AWG, or one and the leg of a resistor | 1 mm², both in the same ferrule |
| Into a lever connector | none: 11 mm of bare wire. Open the lever, push the wire in, close the lever |

- At K1 two wires stand side by side, each with its own ferrule, one on each side of the screw.
- The distribution blocks and the terminals XS and XM have no screws. Push the ferrule in until it stops. To take it
  out, press the colored lever beside it with a screwdriver.
- Ring lugs and blade receptacles: blue ones for 14 AWG, red ones for 20 AWG, with the tool for insulated lugs.

**After each step of parts B and C** go down its table with the meter: less than 0.5 Ω between both ends of every wire.
Then tug at both ends. A wire that moves gets a new ferrule.

## Part A. The box

### A1. Lay everything out

![Where everything sits on the mounting plate](images/rig-wiring/box-layout.svg)

The box stands on a long side, with its door hinged at the bottom. K1 must stand upright: with a DC coil it works
properly only in this position (maker).

<!-- table: devices -->
| In the pictures | What it is | In the parts list | How it is held |
| --- | --- | --- | --- |
| **PS1** | 48 V supply | `PSU-60V-15A` | stands on the table |
| **F1** | Fuse 1 (48 V) | `FUSE-FKS-10A` in `FUSE-HOLDER-ST4` | its holder clips onto the rail |
| **D1** | Diode against a swapped supply | `KBPC3510` | screw M5, flat on the plate |
| **K1** | Contactor | `LC1D09BD` | clips onto the rail, upright |
| **U2** | Regen clamp | `ODRIVE-REGEN-CLAMP` | screws M4 |
| **R2** | Brake resistor 2 Ω | `ODRIVE-REGEN-CLAMP` | screws M4, flat on the plate |
| **XD0** | 0 V star point | `PTFIX-BU` | clips onto the rail |
| **XD1** | BUS + block | `PTFIX-RD` | clips onto the rail |
| **H3** | Voltmeter | `VOLTMETER-22` | in hole S, in the door |
| **PE** | Earth stud of the box | `EARTH-STUD-M6` | in hole B |
| **PS2** | 24 V adapter | `ADAPTER-24V-60W` | stands on the table |
| **F4** | Fuse 4 (24 V) | `FUSE-ATO-1A` in `FUSE-HOLDER-ST4` | its holder clips onto the rail |
| **XD2** | 24 V + block | `PTFIX-RD` | clips onto the rail |
| **XD3** | 24 V − block | `PTFIX-BU` | clips onto the rail |
| **KR** | Relay module | `RELAY-4DPDT-24V` | clips onto the rail |
| **TH1** | Thermal switch 85 °C | `KSD301-85C` | under a screw of R2 |
| **S0** | Emergency stop | `XALK178F` | on the board of the rig, with wood screws: chapter 4 |
| **S2** | START button | `XB5AA31` | in hole P |
| **XS** | Terminals of the stop cable | `PT-2.5` | clips onto the rail |
| **XR** | Lever connector, watching contacts | `WAGO-221-415` | foam tape |
| **TA** | Teensy 4.1 on its terminal adapter | `TEENSY-TERMINALS` for `TEENSY-4.1` | standoffs M3 |
| **XD4** | 0 V block of the logic | `PTFIX-BU` | clips onto the rail |
| **U3** | CAN module | `CAN-UNIT-U085` | standoffs M3 or foam tape |
| **U5** | Load-cell amplifier | `ADS1220-MODULE` | standoffs M3 or foam tape |
| **U6** | USB isolator | `USB-ISOLATOR` | standoffs M3 or foam tape |
| **XM** | Terminals of the measuring cables | `PT-2.5` | clips onto the rail |
| **WH** | Lever connector, CAN high | `WAGO-221-415` | foam tape |
| **WL** | Lever connector, CAN low | `WAGO-221-415` | foam tape |
| **WV** | Lever connector, bus voltage | `WAGO-221-415` | foam tape |
| **XP** | Lever connector, 3.3 V | `WAGO-221-415` | foam tape |
| **XA** | Lever connector, 3.3 V | `WAGO-221-415` | foam tape |
<!-- end -->

1. Take the mounting plate out of the box and lay it on the table, the long side toward you. Write "UP" on its upper
   edge.
2. Lay all parts on it as in the picture. The sizes in the picture are rounded, and those of KR, TA, U5 and U6 are not
   certain. Your parts may need a little more or less. Every terminal must be reachable with a screwdriver.
3. Mark the holes for the rails, R2, D1, U2 and the modules through the parts.
4. Clamp the plate onto waste wood at the edge of the table, with the two F-clamps of chapter 4. Never hold it by hand
   under the drill. **Glasses on, no gloves.** Drill 4.5 mm for M4, 3.5 mm for M3 and 5.5 mm for M5. Deburr both sides.

**Right when** everything lies on the plate without touching, nothing stands over its edge, and the holes at its corners
stay free.

### A2. Holes in the walls and in the door

![Holes in the walls and in the door](images/rig-wiring/box-holes.svg)

**Before you drill,** hold each part against its place with the mounting plate inside. A gland needs room for its nut,
and the voltmeter needs about 60 mm behind the closed door. Measure the thread of each part. The sizes below are the
usual ones.

<!-- table: holes -->
| Hole | For | Where, how large | Along the mounting plate | In front of the plate |
| --- | --- | --- | --- | --- |
| A | M20 gland, supply lead | left wall, 20.5 mm | 60 mm below the upper edge | 60 mm |
| B | M6 earth stud | left wall, 6.5 mm | 116 mm below the upper edge | 40 mm |
| C | M12 gland, 24 V adapter | left wall, 12.5 mm | 160 mm below the upper edge | 60 mm |
| D | M12 gland, wire to the frame | left wall, 12.5 mm | 195 mm below the upper edge | 60 mm |
| F | M20 gland, motor lead | right wall, 20.5 mm | 47 mm below the upper edge | 60 mm |
| J | rubber grommet, USB | right wall, 20 mm | 178 mm below the upper edge | 60 mm |
| K | M16 gland, emergency stop | right wall, 16.5 mm | 213 mm below the upper edge | 45 mm |
| M | M16 gland, load cell | right wall, 16.5 mm | 213 mm below the upper edge | 109 mm |
| N | M16 gland, thermistors | right wall, 16.5 mm | 213 mm below the upper edge | 141 mm |
| P | START button | upper wall, 22.3 mm | 28 mm from the left edge | 130 mm |
| S | round voltmeter | door, 22.3 mm | 140 mm from the left edge, 60 mm below the upper edge |  |
<!-- end -->

**The step drill makes all of the big ones.** With steps in inches these are right: 12.7 mm for C and D, 20.6 mm for A,
F and J, 22.2 mm for P. For K, M and N stop at 15.9 mm. With steps in millimeters stop at 12, 16, 20 and 22 mm. Where
the part does not go in, file until it does.

**Hole S has the shape of your voltmeter.** [Try it with a 9 V battery](#a5-look-at-the-parts) before you cut. A round
one needs a hole of 22.3 mm. The one in the list needs a window of 46 × 27 mm around the same middle, with the long side
level. Draw the window and hold your part against it. Drill two holes of 20 mm side by side, each 11.5 mm from the
middle, so that 3 mm of steel stay between them. Then saw and file up to the line.

1. For hole S measure how far the mounting plate sits from the left and from the upper edge of the box. Add that to the
   numbers in the table.
2. Put masking tape on the walls, mark the centers and punch them.
3. **Glasses on, no gloves.** Drill every mark with a 3 mm bit first, from outside, the door closed.
4. **Nobody holds the box by hand for the big holes.** A step drill can catch in thin steel. Then it tears the box
   around, with all its edges. The two F-clamps hold it: take them off the rig, and stand the box at the edge of the
   table.

   | Hole in | The box stands | Both clamps hold |
   | --- | --- | --- |
   | Left or right wall | on the opposite wall, its open side toward you | the wall that lies on the table, through the open door |
   | Upper wall, door | as it will later, on waste wood. The open door lies flat in front of it, on wood of the same thickness | the edge of the door |

   If a rim keeps the clamps out, screw a long board to the back of the box, through the holes that are there for the
   wall, and clamp the board.
5. Open the holes with the step drill: the walls from outside, the door from inside. Slowly, both hands on the drill,
   and with less push when a step is about to break through. It can twist the drill out of your hands too.
6. Deburr both sides and vacuum out all chips. One chip under a board is a short circuit.
7. **Put both clamps back on the rig now,** as in [step 8 of
   chapter 4](04-build-the-rig.md#step-8-table-stop-button-tape-earth-screw).

**Right when** each part goes through its hole without force.

### A3. Rails and parts

The mounting plate still lies on the table, because the nuts sit behind it.

1. Saw the rail into 332, 162 and 114 mm. Deburr. Screw each piece down at both ends with M4 × 12, the long one in the
   middle too.
2. Clip on the parts in the order of the picture, with an end stop at both ends of each row. XS is a row of 6 single
   terminals, XM one of 8. Number them from left to right.
3. Put a fuse of 10 A into F1 and one of 1 A into F4. **The one in F1 must be marked 80 V.** A common 32 V car fuse can
   keep burning at 48 V.
4. Scrape the paint off under R2 and D1 if there is any. Screw them flat onto the bare metal: R2 with M4 × 12, D1 with
   the M5 × 25 through its middle. TH1 waits for its test in A5.
5. Screw U2 down with M4 × 20, as its manual shows.
6. Put TA, U3, U5 and U6 on nylon standoffs. If a module has no holes, use the foam tape. **No screw or bare metal may
   touch the underside of a board.** The Teensy stays in its bag.
7. Stick the lever connectors XR, XP, XA, WH, WL and WV to the plate with foam tape. Write their names beside them.

**Right when** no part moves when you push it.

### A4. The mounting plate goes into the box

1. Scrape the paint off around hole B, inside and outside, in a ring as wide as a toothed washer.
2. Put a screw M6 × 25 through it from outside, with a toothed washer on each side of the wall, and tighten the nut.
   This is the earth stud **PE**. Its ring lugs go on inside, with a toothed washer under each and the second nut on
   top.
3. The door gets the same: use its own earth stud, or drill 6.5 mm near the hinge and use the second M6 screw.
4. Put the mounting plate into the box, with a toothed washer under each of its nuts. Hold it by its edges.
5. Put START into hole P, the voltmeter into S, and the glands and the grommet into the side walls.

**Right when** the meter shows less than 0.5 Ω from the PE stud to a bare spot of the mounting plate and of each wall,
and the door closes without touching anything. **If it shows more,** there is paint under a washer.

### A5. Look at the parts

Do this before you wire them.

| Part | Do | Right when |
| --- | --- | --- |
| Voltmeter H3 | Hold its two ends to a 9 V battery, the red wire or the terminal + to the + of the battery | It lights up and shows about 9. Dark: turn the battery round. Still dark: it is one for AC or broken. Send it back |
| Thermal switch TH1 | Meter at its two blades. Then hold its metal cap into boiling water with pliers, the blades up and dry | Below 0.5 Ω. OL after half a minute in the water. Below 0.5 Ω again when it is cool. Then put it under one screw of R2, the cap flat on the plate |
| Relay module KR | It has four relays with two changeover contacts each. We call the two of relay 1 `1A` and `1B`. Each has three terminals: C, NO and NC. Find them by the print, check with the meter, and stick tape with our names beside them. You need 1A-C, 1A-NO, 1B-C, 1B-NO, 2A-C, 2A-NC, 3A-C, 3A-NO, 3B-C and 3B-NO. V+ may be marked VCC | C to NC below 0.5 Ω, C to NO shows OL |
| USB isolator U6 | Look for a small switch that sets the speed. Not every board has one. Set it to 12 Mbit/s, also called full speed or FS | 12 Mbit/s. On 1.5 Mbit/s the computer finds no board |
| Clamp U2 | It has a row of small switches. The one marked `OTP EN` belongs to a temperature sensor that you do not have. Push it to OFF. If yours are only marked S1 to S4, push all four to OFF | OFF. Left on, the clamp may switch itself off and burn nothing. Its lamps show that in part F |
| Resistors | Measure each one and put its name on a flag of tape | R6 100 kΩ, R14 5.1 kΩ, R18 4.7 kΩ, R11 1 kΩ, R12 and R13 120 Ω, R15 to R17 10 kΩ. Each within 2 % |
| Emergency stop S0 | Open its yellow box. Meter at 11 and 12, then at 21 and 22 | Below 0.5 Ω, and OL while the button is pressed. A contact marked 13 and 14 is the wrong type |
| Motor lead C21 | Find out which core belongs to which contact of the plug. The picture in [part G](#part-g-the-first-motor) shows the contacts. A needle helps to reach into them. Mark the cores VCC, GND, CANH and CANL | Below 0.5 Ω each |
| Thermistors | Meter at their two leads | 8 to 13 kΩ between 20 and 30 °C |
| Load cell | Measure between all pairs of its four cores | Two pairs show clearly more than the other four. One of them is supply, the other signal. The cell's own sheet names the colors |

Some terminals of the Teensy's adapter have the same print. The drawings call them like this:

| In the drawings | On the adapter |
| --- | --- |
| GND1 | GND beside 0 |
| GND2 | GND beside VIN |
| GND3 | GND between 41 and 13 |
| 3V3a | 3.3 V between 24 and 12 |
| 3V3b | 3.3 V beside 23 |

## Part B. Wire the box

Both mains plugs are out and stay out until part E. The Teensy is not in its adapter.

### Step 01. 48 V main path

![Step 01: the thick red path of the 48 V: from fuse F1 through all three contacts of the contactor K1, one after the other, to the clamp U2, and on to the red block XD1](images/rig-wiring/step-01.svg)

<!-- table: step-01 -->
| Wire | From | To | What to cut | Ends, if not a plain ferrule |
| --- | --- | --- | --- | --- |
| 106 | F1: 2 | K1: 1 | 14 AWG red, 250 mm |  |
| 107 | K1: 2 | K1: 3 | 14 AWG red, 200 mm |  |
| 108 | K1: 4 | K1: 5 | 14 AWG red, 200 mm |  |
| 701 | K1: 6 | U2: IN+ | 14 AWG red, 350 mm |  |
| 115 | U2: OUT+ | XD1: F | 14 AWG red, 200 mm |  |
<!-- end -->

- The wire goes through all three contacts of K1, one after the other. Three short arcs go out sooner than one.
- **IN and OUT of the clamp U2 must not be swapped,** nor plus and minus. It may not survive that. Its six terminals
  stand in one row (maker), not around it as in our picture. Go by the print.

### Step 02. 0 V star point and earth

![Step 02: the black wires of 0 V: the clamp U2 and the two blue blocks XD3 and XD4 each go to the star point XD0, and one green-yellow wire goes from there to the earth stud PE, another one from PE to the door](images/rig-wiring/step-02.svg)

<!-- table: step-02 -->
| Wire | From | To | What to cut | Ends, if not a plain ferrule |
| --- | --- | --- | --- | --- |
| 104 | PE: b | XD0: 1 | 14 AWG green-yellow, 350 mm | PE: ring lug M6 |
| 114 | U2: IN- | XD0: 2 | 14 AWG black, 250 mm |  |
| 116 | U2: OUT- | XD0: 3 | 14 AWG black, 200 mm |  |
| 137 | PE: d | DOOR: stud | 14 AWG green-yellow, 700 mm | PE: ring lug M6, DOOR: ring lug M6 |
| 204 | XD3: 1 | XD0: 9 | 14 AWG black, 350 mm |  |
| 406 | XD4: 1 | XD0: 10 | 14 AWG black, 300 mm |  |
<!-- end -->

- Wire 104 is the only joint between 0 V and earth. There must be no other one.
- Tug at 114 and 116 twice. The clamp joins them inside, so no measurement notices when one is loose.
- The feed terminals F of XD0 and XD3 stay free for the supplies.

### Step 03. Diode, brake resistor and voltmeter

![Step 03: Diode D1 between the way in of the contactor and XD0, two red wires from the clamp U2 to the brake resistor R2, and two wires from XD1 and XD0 to the voltmeter H3 in the door](images/rig-wiring/step-03.svg)

<!-- table: step-03 -->
| Wire | From | To | What to cut | Ends, if not a plain ferrule |
| --- | --- | --- | --- | --- |
| 704 | K1: 1 | D1: + | 14 AWG red, 400 mm | D1: blade receptacle 6.3 mm |
| 130 | D1: - | XD0: 4 | 14 AWG black, 700 mm | D1: blade receptacle 6.3 mm |
| 117 | U2: BR1 | R2: 1 | 14 AWG red, 650 mm | R2: see below |
| 118 | U2: BR2 | R2: 2 | 14 AWG red, 600 mm | R2: see below |
| 702 | XD1: 5 | H3: + | 14 AWG red, 1200 mm |  |
| 703 | XD0: 5 | H3: - | 14 AWG black, 1200 mm |  |
<!-- end -->

- D1 has four blades. The corner with the cut edge is **+**, the opposite one is **−**. The two marked **~** stay
  empty: put insulating tape over them. **The wrong way round D1 is a short circuit.** Tests T7 and T8 find that.
- On U2 look for the print **R+** and **R−**: these are BR1 and BR2.
- R2 gets hot. No wire may touch it. It does not matter which end gets which wire. If it has leads of its own that
  reach U2, they are the wires 117 and 118. If they are too short, join them with two of the spare lever connectors. If
  it has only tabs with a hole, screw a ring lug to each and put tape over it.
- Lay the two wires of the voltmeter along the left wall, together with wire 137, down to the hinge and up the door. Tie
  all three to the wall and to the door. Open and close the door: no wire may get squeezed.
- If your voltmeter has two thin wires of its own, shorten them to 50 mm and join them to the wires 702 and 703, each
  with a lever connector. If it has terminals that are too small for 14 AWG, put a lever connector on each wire and go
  on with 50 mm of a core of the stop cable.

### Step 04. 24 V for the relay module

![Step 04: 24 V from fuse F4 to the red block XD2, and two wires from the blocks XD2 and XD3 to the supply terminals of the relay module KR](images/rig-wiring/step-04.svg)

<!-- table: step-04 -->
| Wire | From | To | What to cut | Ends, if not a plain ferrule |
| --- | --- | --- | --- | --- |
| 720 | F4: 2 | XD2: F | 20 AWG yellow, 200 mm |  |
| 743 | XD2: 4 | KR: V+ | 20 AWG yellow, 350 mm |  |
| 744 | XD3: 2 | KR: GND | 20 AWG blue, 350 mm |  |
<!-- end -->

- **V+ carries 24 V. A strand from it to a neighboring input can kill the Teensy.** Look at this terminal from all
  sides.

### Step 05. The coil's line

![Step 05: the way of the coil's current in yellow and blue: from XD2 through the terminals XS, the thermal switch TH1 and relay 3 to K1, and back from the coil through relay 1 and relay 3 to XD3](images/rig-wiring/step-05.svg)

<!-- table: step-05 -->
| Wire | From | To | What to cut | Ends, if not a plain ferrule |
| --- | --- | --- | --- | --- |
| 721 | XD2: 1 | XS: 1 | 20 AWG yellow, 250 mm |  |
| 722 | XS: 2 | TH1: 1 | 20 AWG yellow, 500 mm | TH1: blade receptacle 6.3 mm |
| 723 | TH1: 2 | KR: 3A-C | 20 AWG yellow, 450 mm | TH1: blade receptacle 6.3 mm |
| 724 | KR: 3A-NO | K1: 13 | 20 AWG yellow, 300 mm |  |
| 725 | K1: A2 | KR: 1B-C | 20 AWG blue, 150 mm |  |
| 726 | KR: 1B-NO | KR: 3B-C | 20 AWG blue, 100 mm |  |
| 734 | KR: 3B-NO | XD3: 5 | 20 AWG blue, 250 mm |  |
<!-- end -->

- This line runs from 24 V + through the red button, the thermal switch, relay 3 and START to the coil. From the coil it
  runs through relays 1 and 3 back to 24 V −. If it is open anywhere, K1 opens.
- **On K1 the terminal A1 is close to 1, and 1 carries 48 V.** No strand may stick out. The same goes for 13 and 5.

### Step 06. START and the self-holding contact

![Step 06: three yellow wires at the contactor K1: two go up to the START button S2 in the upper wall, one joins contact 14 with the coil](images/rig-wiring/step-06.svg)

<!-- table: step-06 -->
| Wire | From | To | What to cut | Ends, if not a plain ferrule |
| --- | --- | --- | --- | --- |
| 727 | K1: 13 | S2: 3 | 20 AWG yellow, 350 mm |  |
| 728 | S2: 4 | K1: 14 | 20 AWG yellow, 450 mm |  |
| 729 | K1: 14 | K1: A1 | 20 AWG yellow, 250 mm |  |
<!-- end -->

- START bridges the contact 13-14 of K1. When K1 has closed, this contact takes over.

### Step 07. Stop request, feedback and permit

![Step 07: yellow wires from XD2 through the resistor R18 to the watching contacts of button and contactor and on to the inputs of the relay module, and green wires between the relay module and the pins 2, 3 and 5 of the Teensy](images/rig-wiring/step-07.svg)

<!-- table: step-07 -->
| Wire | From | To | What to cut | Ends, if not a plain ferrule |
| --- | --- | --- | --- | --- |
| 730 | XD2: 2 | R18: 1 | leg of R18, 20 mm | tube over the bare part |
| 731 | R18: 2 | XR: 1 | leg of R18, 25 mm | tube over the bare part |
| 733 | XR: 5 | XS: 4 | 20 AWG yellow, 250 mm | XR: bare, 11 mm |
| 732 | XS: 5 | KR: IN1 | 20 AWG yellow, 500 mm |  |
| 741 | XR: 2 | K1: 21 | 20 AWG yellow, 300 mm | XR: bare, 11 mm |
| 742 | K1: 22 | KR: IN2 | 20 AWG yellow, 300 mm |  |
| 751 | KR: 1A-NO | TA: 2 | 20 AWG green, 400 mm |  |
| 752 | XD4: 3 | KR: 1A-C | 20 AWG black, 400 mm |  |
| 753 | KR: 1A-C | KR: 2A-C | 20 AWG black, 150 mm |  |
| 754 | KR: 2A-NC | TA: 3 | 20 AWG green, 350 mm |  |
| 755 | TA: 5 | KR: IN3 | 20 AWG green, 400 mm |  |
| 756 | KR: IN3 | R11: 1 | leg of R11, 15 mm | tube over the bare part |
| 757 | R11: 2 | KR: GND | leg of R11, 25 mm | tube over the bare part |
<!-- end -->

- One leg of R18 goes into XD2, the other one into the lever connector XR.
- R11 stands between IN3 and GND of the relay module. Each of its legs shares a ferrule with the wire of that terminal.
- **2A goes to NC,** all others to NO.
- **1A-NO and 2A-NC lead to the Teensy. 3A-C, 3A-NO and 1B-C carry 24 V.** A strand between the two kinds can kill the
  Teensy. Look at these five terminals from all sides.

### Step 08. 0 V of the Teensy, and the bus voltage

![Step 08: black wires from the three GND terminals of the Teensy to XD4, and the sense wire for the bus voltage from XD1 through the resistor R6 to pin 14, with R14 to 0 V](images/rig-wiring/step-08.svg)

<!-- table: step-08 -->
| Wire | From | To | What to cut | Ends, if not a plain ferrule |
| --- | --- | --- | --- | --- |
| 761 | TA: GND1 | XD4: 2 | 20 AWG black, 300 mm |  |
| 762 | TA: GND3 | XD4: 4 | 20 AWG black, 350 mm |  |
| 763 | TA: GND2 | XD4: F | 20 AWG black, 400 mm |  |
| 768 | TA: 15 | TA: GND1 | 20 AWG black, 300 mm |  |
| 431 | XD1: 6 | R6: 1 | leg of R6, 30 mm | tube over the bare part |
| 764 | R6: 2 | WV: 1 | leg of R6, 25 mm | tube over the bare part |
| 765 | WV: 2 | TA: 14 | 20 AWG green, 700 mm | WV: bare, 11 mm |
| 766 | TA: 14 | R14: 1 | leg of R14, 15 mm | tube over the bare part |
| 767 | R14: 2 | TA: GND3 | leg of R14, 15 mm | tube over the bare part |
<!-- end -->

- **R6 stands between 48 V and the Teensy.** Tube over its whole leg at XD1. Nothing may go around it.
- R6 is the resistor of 100 kΩ, R14 the one of 5.1 kΩ. Swapped, they kill the Teensy. T47 and T48 find that.

### Step 09. CAN module and USB

![Step 09: the CAN module U3 with its four wires to the Teensy, its three wires to the lever connectors WH and WL and to XD0, and the USB cable from the Teensy to the isolator U6](images/rig-wiring/step-09.svg)

<!-- table: step-09 -->
| Wire | From | To | What to cut | Ends, if not a plain ferrule |
| --- | --- | --- | --- | --- |
| 771 | TA: VIN | U3: 5V | C22, red, 200 mm | TA: its own pin, U3: plug |
| 772 | TA: 22 | U3: TX | C22, yellow, 200 mm | TA: its own pin, U3: plug |
| 773 | TA: 23 | U3: RX | C22, white, 200 mm | TA: its own pin, U3: plug |
| 774 | TA: GND2 | U3: GND | C22, black, 200 mm | TA: its own pin, U3: plug |
| 775 | U3: H | WH: 2 | 20 AWG white, 500 mm | WH: bare, 11 mm |
| 776 | U3: L | WL: 2 | 20 AWG blue, 450 mm | WL: bare, 11 mm |
| 777 | U3: G | XD0: 8 | 20 AWG black, 550 mm |  |
| 831 | TA: USB | U6: device | USB cable, 300 mm | TA: plug, U6: plug |
<!-- end -->

- Cable C22 has a white plug for the module and four pins for the adapter. **Count the contacts from the side that is
  marked GND on the module: GND, 5 V, TX, RX.** The colors in the table are those of the module's maker. Cables of
  others have yellow and white the other way round.
- The screw terminals on the other side of the module are marked H, L, × and G. × stays empty.
- Twist 775 and 776 around each other, about one turn per 20 mm.
- Put the A plug of the short USB cable into U6. Its other end waits for the Teensy.

### Step 10. Load-cell amplifier

![Step 10: the amplifier U5 between the terminals XM and the Teensy: four white wires for 3.3 V, four black ones for 0 V, four green ones to the pins 10 to 13, and three grey ones to pin 9 and for the signal of the load cell](images/rig-wiring/step-10.svg)

<!-- table: step-10 -->
| Wire | From | To | What to cut | Ends, if not a plain ferrule |
| --- | --- | --- | --- | --- |
| 791 | TA: 3V3b | XA: 1 | 20 AWG white, 350 mm | XA: bare, 11 mm |
| 792 | XA: 2 | U5: DVDD | C25, white, 300 mm | XA: its own pin, U5: socket |
| 793 | XA: 3 | U5: AVDD | C25, white, 300 mm | XA: its own pin, U5: socket |
| 794 | XA: 4 | XM: 5 | 20 AWG white, 250 mm | XA: bare, 11 mm |
| 795 | XD4: 8 | U5: DGND | C25, black, 300 mm | XD4: its own pin, U5: socket |
| 796 | XD4: 10 | U5: AGND | C25, black, 300 mm | XD4: its own pin, U5: socket |
| 797 | XD4: 11 | U5: CLK | C25, black, 300 mm | XD4: its own pin, U5: socket |
| 798 | TA: 10 | U5: CS | C25, green, 300 mm | TA: its own pin, U5: socket |
| 799 | TA: 11 | U5: MOSI | C25, green, 300 mm | TA: its own pin, U5: socket |
| 800 | TA: 12 | U5: MISO | C25, green, 300 mm | TA: its own pin, U5: socket |
| 801 | TA: 13 | U5: SCLK | C25, green, 300 mm | TA: its own pin, U5: socket |
| 802 | TA: 9 | U5: DRDY | C25, grey, 300 mm | TA: its own pin, U5: socket |
| 803 | XM: 7 | U5: AIN0 | C25, grey, 300 mm | XM: its own pin, U5: socket |
| 804 | XM: 8 | U5: AIN1 | C25, grey, 300 mm | XM: its own pin, U5: socket |
| 805 | XD4: 12 | XM: 6 | 20 AWG black, 250 mm |  |
<!-- end -->

- The jumper wires have a socket for the amplifier's pins and a pin for the terminals. Their own colors do not matter,
  so write the numbers on them.
- Go by the print on the amplifier. AVDD and DVDD may both be called VDD or 3V3, AGND and DGND both GND.
- REFP0, REFN0, AIN2 and AIN3 stay empty.

### Step 11. Thermistor inputs

![Step 11: three green wires from the terminals XM to the pins 24, 25 and 26 of the Teensy, each with a resistor of 10 kΩ to the lever connector XP, which gets its 3.3 V from the Teensy](images/rig-wiring/step-11.svg)

<!-- table: step-11 -->
| Wire | From | To | What to cut | Ends, if not a plain ferrule |
| --- | --- | --- | --- | --- |
| 811 | XM: 1 | TA: 24 | 20 AWG green, 350 mm |  |
| 812 | XM: 2 | TA: 25 | 20 AWG green, 400 mm |  |
| 813 | XM: 3 | TA: 26 | 20 AWG green, 400 mm |  |
| 814 | TA: 3V3a | XP: 5 | 20 AWG white, 150 mm | XP: bare, 11 mm |
| 815 | TA: 24 | R15: 1 | leg of R15, 15 mm | tube over the bare part |
| 816 | R15: 2 | XP: 4 | leg of R15, 20 mm | tube over the bare part |
| 817 | TA: 25 | R16: 1 | leg of R16, 15 mm | tube over the bare part |
| 818 | R16: 2 | XP: 3 | leg of R16, 20 mm | tube over the bare part |
| 819 | TA: 26 | R17: 1 | leg of R17, 15 mm | tube over the bare part |
| 820 | R17: 2 | XP: 2 | leg of R17, 20 mm | tube over the bare part |
| 821 | XP: 1 | TA: 27 | 20 AWG white, 150 mm | XP: bare, 11 mm |
<!-- end -->

- Wire 821 ties the unused fourth input to 3.3 V. The program then knows that no sensor is there.

All wires of the box together:

![All wires inside the box](images/rig-wiring/all-wires.svg)

## Part C. Cables

**First put everything at its place.** The lengths of the cables are made for this one. Which way each cable takes on
the rig, and what holds it, is in [chapter 4](04-build-the-rig.md#the-ways-of-the-cables).

![Where everything stands on the table](images/rig-wiring/table.svg)

- The red button, the switch of the strip and the OUTPUT button are within your reach while you sit.
- Only the two supplies are in the strip. The computer gets its power from another outlet, because you will switch the
  strip off.
- The box stands to the left of the rig. Its door opens downward and needs 400 mm in front of it. While it is open, the
  computer stands elsewhere, for example on a chair beside you.
- If a pull at a cable could tip the box, screw it to the wall through the holes in its back.

For each cable: push it through its gland, take off 200 mm of the outer sheath, and tighten the gland on the sheath, not
on the cores. Loose wires get a turn of tape where the gland grips. Tug at each cable. It must not move.

<!-- table: cables -->
| Cable | What it is | What it is made from |
| --- | --- | --- |
| C01 | Supply lead | three 14 AWG wires, tied together |
| C02 | Cable of the 24 V adapter | the adapter's own cable, its small plug cut off. Measure which wire is plus. Mark plus yellow and minus blue |
| C03 | Emergency-stop cable | 4 cores of 0.75 mm² or 18 AWG, 3 m. The colors are those of the leg's list: write yours beside them |
| C05 | USB cables | A to Micro-B, 0.3 m, inside the box, and an extension from the isolator to the computer |
| C09 | Load-cell cable | comes with the load cell. These colors are usual, not certain |
| C10 | Thermistor leads | the sensors' own leads, 2 m |
| C21 | Motor lead | bought with the XT30(2+2) plug molded on, the other end open. The real cores may have other colors: measure them |
| C22 | Cable of the CAN module | bought: white plug at one end, four pins at the other. Its colors mean something else than ours |
| C25 | Jumper wires | bought: a socket at one end, a pin at the other. Any color does, these come from the ribbon |
<!-- end -->

### Step 12. The red button

![Step 12: the cable of the red button S0 comes through the right wall. Its four cores end at the terminals XS 1, 2, 4 and 5](images/rig-wiring/step-12.svg)

<!-- table: step-12 -->
| Wire | From | To | What to cut | Ends, if not a plain ferrule |
| --- | --- | --- | --- | --- |
| 302 | XS: 1 | S0: 11 | C03, brown, 3000 mm |  |
| 303 | S0: 12 | XS: 2 | C03, blue, 3000 mm |  |
| 309 | XS: 4 | S0: 21 | C03, black, 3000 mm |  |
| 310 | S0: 22 | XS: 5 | C03, grey, 3000 mm |  |
<!-- end -->

1. Open the yellow box on the board of the rig. The cable goes in through an M20 gland, so that a pull never reaches
   the contacts.
2. Your cable may have other colors. Write them beside ours before you connect the first core. Do not use a cable with a
   green-yellow core: this color is for earth only.
3. Close the yellow box. Press the button and turn it back: it must move as freely as before.

### Step 13. Load cell and thermistors

![Step 13: the cable of the load cell and the three cables of the thermistors come through the right wall and end at the terminals XM and at XD4](images/rig-wiring/step-13.svg)

<!-- table: step-13 -->
| Wire | From | To | What to cut | Ends, if not a plain ferrule |
| --- | --- | --- | --- | --- |
| 471 | XM: 5 | BT1: E+ | C09, red, 2000 mm | BT1: own cable |
| 472 | XM: 6 | BT1: E- | C09, black, 2000 mm | BT1: own cable |
| 473 | XM: 7 | BT1: S+ | C09, green, 2000 mm | BT1: own cable |
| 474 | XM: 8 | BT1: S- | C09, white, 2000 mm | BT1: own cable |
| 475 | XD4: 9 | BT1: SH | C09, grey, 2000 mm | BT1: own cable |
| 461 | XM: 1 | RT1: 1 | C10, green, 2000 mm | RT1: own lead |
| 462 | XD4: 5 | RT1: 2 | C10, grey, 2000 mm | RT1: own lead |
| 463 | XM: 2 | RT2: 1 | C10, green, 2000 mm | RT2: own lead |
| 464 | XD4: 6 | RT2: 2 | C10, grey, 2000 mm | RT2: own lead |
| 465 | XM: 3 | RT3: 1 | C10, green, 2000 mm | RT3: own lead |
| 466 | XD4: 7 | RT3: 2 | C10, grey, 2000 mm | RT3: own lead |
<!-- end -->

1. **Load cell:** the table has the usual colors. Go by its own sheet. It lies on the table until a test needs it
   (chapter 4, step 10). If yours has not come yet, the terminals XM: 5 to 8 stay empty, and everything else works. Then
   leave out T57, T58 and V22, and answer "n" when the test of the day asks whether one is connected.
2. **Thermistors:** number 1 sits on the motor's case, number 2 on its plate, number 3 hangs in the air. Chapter 4 shows
   the places. Which of its two leads goes where does not matter. If they are too short, add wire with lever connectors.

### Step 14. Motor lead and the two CAN resistors

![Step 14: the motor lead comes through the right wall. Its thick cores end at XD1 and XD0, its two thin ones at the lever connectors WH and WL, which two resistors of 120 Ω join](images/rig-wiring/step-14.svg)

<!-- table: step-14 -->
| Wire | From | To | What to cut | Ends, if not a plain ferrule |
| --- | --- | --- | --- | --- |
| 711 | XD1: 2 | P11: VCC | C21, red, 3000 mm | P11: molded plug |
| 712 | XD0: 6 | P11: GND | C21, black, 3000 mm | P11: molded plug |
| 713 | WH: 1 | P11: CANH | C21, white, 3000 mm | WH: bare, 11 mm, P11: molded plug |
| 714 | WL: 1 | P11: CANL | C21, blue, 3000 mm | WL: bare, 11 mm, P11: molded plug |
| 715 | XD0: 7 | P11: SH | C21, black, 3000 mm | P11: molded plug |
| 778 | WH: 3 | R12: 1 | leg of R12, 20 mm | tube over the bare part |
| 779 | R12: 2 | WL: 3 | leg of R12, 25 mm | tube over the bare part |
| 780 | WH: 4 | R13: 1 | leg of R13, 20 mm | tube over the bare part |
| 781 | R13: 2 | WL: 4 | leg of R13, 25 mm | tube over the bare part |
<!-- end -->

1. Go by the marks that you made in A5. The two thick cores are power, the two thin ones CAN.
2. R12 and R13 stand between WH and WL.
3. A lead without a shield has no wire 715. Leave it out.
4. **No motor is plugged in before part G.** Tape over the open plug.

The cable in the motor's box is too short, 0.2 m by the maker's accessory sheet. Put it aside. If yours is 2 m or
longer and has an open end, it may take the place of this lead.

### Step 15. Supply lead and the wires to the frame

![Step 15: the supply lead comes through the left wall: red to fuse F1, black to XD0, green-yellow to the earth stud PE. One more green-yellow wire leaves for the frame of the rig, and a short one joins its front rail](images/rig-wiring/step-15.svg)

<!-- table: step-15 -->
| Wire | From | To | What to cut | Ends, if not a plain ferrule |
| --- | --- | --- | --- | --- |
| 101 | PS1: + | F1: 1 | 14 AWG red, 1500 mm | PS1: to fit the supply |
| 102 | PS1: - | XD0: F | 14 AWG black, 1500 mm | PS1: to fit the supply |
| 103 | PS1: EARTH | PE: a | 14 AWG green-yellow, 1500 mm | PS1: to fit the supply, PE: ring lug M6 |
| 105 | PE: c | FRAME: stud | 14 AWG green-yellow, 2500 mm | PE: ring lug M6, FRAME: ring lug M8 |
| 705 | FRAME: stud-2 | RAIL: stud | 14 AWG green-yellow, 300 mm | FRAME: ring lug M8, RAIL: ring lug M8 |
<!-- end -->

1. **The three ends at the supply stay loose until part F.** Tape each one. They will go to the big terminals at its
   back. The small pair in front is for 5 A only (maker's manual).
2. Two ring lugs M8 already sit on the rig, under the earth screw at the back and under the one on the front rail
   ([chapter 4, step 8](04-build-the-rig.md#step-8-table-stop-button-tape-earth-screw)). Take both off. Crimp the first
   onto wire 105, the second onto one end of the short wire 705, and a third lug onto its other end. Then put them back:
   105 and 705 lie on each other under the screw at the back, the other end of 705 under the one on the front rail, each
   time between the two toothed washers. Tighten both screws to 20 N·m.
3. The supply's mains plug is out. Measure at its terminals, from − to the earth sign. Right: OL or above 100 kΩ. **If
   it shows less,** look for a metal bridge between the two terminals and take it off: 0 V meets earth in the box
   already. If there is no bridge, go on. Part of the current then returns through the green-yellow wires, and they are
   thick enough for all of it.

## Part D. Tests without power

This is the part that finds mistakes for free. Do every row, in this order, and write down what you read.

**First with eyes and fingers:**

1. Tug at every wire once more. Tug twice at 114, 116 and 475: no test shows when one of them is loose.
2. Take a flashlight and look at K1 between A1 and 1, 5 and 13, 6 and 14, at all terminals of the relay module, and at
   the Teensy's adapter. No strand may stick out of a ferrule.
3. Read both fuses. F1 holds the one marked 10 A and 80 V, F4 the one marked 1 A.
4. Nothing metallic lies in the box: no strand, no chip, no screw.

**Then with the meter:**

1. Both mains plugs are out, no motor is plugged in, the USB cable is not in the computer. The Teensy is not in its
   adapter. The red button is turned back. The fuses are in.
2. Hold the two probes together. The meter shows its own error, 0.1 to 0.3 Ω. Take it off every small value.
3. "OL" is what the meter shows when there is no connection.
4. **Do not use an insulation tester.** Its high voltage destroys the electronics.
5. "Push K1 in" means: press the small slide in its front with a screwdriver. Clip one probe on, then you have a hand
   free.
6. **Each row starts from the normal state:** the red button turned back, START and K1 let go, the meter back on Ω, and
   everything put back that the row before has taken off.

### Earth and 0 V

<!-- table: cold-1 -->
| Test | One probe on | Other probe on, one after the other | Right | If not, look at |
| --- | --- | --- | --- | --- |
| T1 | **PS1: EARTH is still the loose end of wire 103. At both rails touch the bare cut end, not the screw.**<br>PE: a | PS1: EARTH; DOOR: stud; FRAME: stud; RAIL: stud | below 0.5 Ω | wires 103, 105, 137, 705, toothed washers |
| T2 | PE | a bare spot of the mounting plate, of each wall and of the door | below 0.5 Ω | toothed washers, paint under them |
| T3 | **Take wire 104 off the PE stud.**<br>XD0: F | PE: a | OL or above 100 kΩ | 0 V touches metal somewhere |
| T4 | **Put wire 104 back on the PE stud and tighten its nut. PS1: − is still the loose end of wire 102.**<br>XD0: F | PE: a; PS1: -; XD3: F; XD4: F; U2: IN-, OUT-; D1: -; H3: - | below 0.5 Ω | PE a: wire 104 is not back. The others: steps 02, 03, wire 102 |
<!-- end -->

### 48 V path

<!-- table: cold-2 -->
| Test | One probe on | Other probe on, one after the other | Right | If not, look at |
| --- | --- | --- | --- | --- |
| T5 | **PS1: + is still the loose end of wire 101.**<br>PS1: + | K1: 1; D1: + | below 0.5 Ω | wires 101, 106, 704, fuse F1 |
| T6 | **Take F1 out. Put it back after the test.**<br>PS1: + | K1: 1 | OL or above 1 MΩ | a wire goes around F1 |
| T7 | **Red probe on K1.**<br>K1: 1 | XD0: F | OL or above 50 kΩ | D1 the wrong way round |
| T8 | **Set the meter to diode test. Red probe on XD0, the black one on K1.**<br>XD0: F | K1: 1 | 0.8 to 1.3 V | D1, wires 130, 704 |
| T9 | these pairs | K1: 1 and K1: 2; K1: 3 and K1: 4; K1: 5 and K1: 6 | OL or above 1 MΩ | K1 is stuck, or a strand of wire bridges it |
| T10 | these pairs | K1: 2 and K1: 3; K1: 4 and K1: 5; K1: 6 and U2: IN+ | below 0.5 Ω | wires 107, 108, 701 |
| T11 | **Push K1 in with a screwdriver, at the small slide in its front.**<br>K1: 1 | U2: IN+ | below 0.5 Ω | wires 107, 108, 701 |
| T12 | **Keep K1 pushed in. Red probe on K1.**<br>K1: 1 | XD0: F | OL or above 1 kΩ | plus and minus are swapped at the clamp |
| T13 | **Red probe on XD1. Wait until the number stands still.**<br>XD1: F | U2: IN+ | OL or above 1 kΩ | a wire goes around the clamp, or IN and OUT are swapped |
| T14 | XD1: F | U2: OUT+; H3: +; P11: VCC | below 0.5 Ω | wires 115, 702, 711 |
| T15 | XD0: F | P11: GND | below 0.5 Ω | wire 712 |
| T16 | **Red probe on XD1. The number climbs while the clamp's capacitors fill.**<br>XD1: F | XD0: F | OL or above 1 kΩ | a short on the 48 V side: take 115, 702, 711 off one after the other |
| T17 | U2: BR1 | U2: BR2 | 1.8 to 2.4 Ω | R2, wires 117, 118 |
<!-- end -->

### The coil's line

<!-- table: cold-3 -->
| Test | One probe on | Other probe on, one after the other | Right | If not, look at |
| --- | --- | --- | --- | --- |
| T18 | **F4: 1 is still without wire 201.**<br>F4: 1 | XD2: F; XS: 1; KR: V+ | below 0.5 Ω | wires 720, 721, 743, fuse F4 |
| T19 | XD3: F | KR: GND, 3B-NO | below 0.5 Ω | wires 744, 734 |
| T20 | **Red probe on XD2.**<br>XD2: F | XD3: F | OL or above 1 kΩ | a short on the 24 V side |
| T21 | XS: 1 | XS: 2 | below 1 Ω | the red button is still pressed. Then wires 302, 303 |
| T22 | **Press the red button.**<br>XS: 1 | XS: 2; KR: 3A-C; K1: 13, A1 | OL or above 1 MΩ | 302 and 303 are not on 11 and 12, or 24 V reaches the line behind the button |
| T23 | **Turn the red button back.**<br>XS: 2 | KR: 3A-C | below 0.5 Ω | TH1, wires 722, 723 |
| T24 | KR: 3A-C | KR: 3A-NO | OL or above 1 MΩ | you found NC instead of NO |
| T25 | KR: 3A-NO | K1: 13 | below 0.5 Ω | wire 724 |
| T26 | K1: 13 | K1: 14 | OL or above 1 MΩ | START is stuck, or K1 |
| T27 | **Hold START.**<br>K1: 13 | K1: 14 | below 1 Ω | wires 727, 728 |
| T28 | **Push K1 in.**<br>K1: 13 | K1: 14 | below 1 Ω | the wires are not on 13 and 14 |
| T29 | K1: 14 | K1: A2 | 85 to 130 Ω | wire 729, the coil |
| T30 | K1: A2 | KR: 1B-C | below 0.5 Ω | wire 725 |
| T31 | KR: 1B-C | KR: 1B-NO, 3B-NO; XD0: F | OL or above 1 MΩ | 1B: you found NC instead of NO. The others: a strand of wire, or the coil's minus side touches 0 V |
| T32 | KR: 1B-NO | KR: 3B-C | below 0.5 Ω | wire 726 |
| T33 | KR: 3B-C | KR: 3B-NO | OL or above 1 MΩ | you found NC instead of NO |
| T34 | these pairs | KR: 1A-NO and KR: 1B-NO; KR: 1A-NO and KR: 3A-NO; KR: 3A-C and KR: 1B-C; KR: 3A-C and KR: 1B-NO; KR: 3A-NO and KR: 1B-NO; KR: 3A-NO and XD0: F | OL or above 1 kΩ | a strand of wire joins two terminals of the relay module |
<!-- end -->

### Watching contacts

<!-- table: cold-4 -->
| Test | One probe on | Other probe on, one after the other | Right | If not, look at |
| --- | --- | --- | --- | --- |
| T35 | these pairs | K1: 21 and K1: 13; K1: 21 and K1: 14; K1: 21 and K1: 5; K1: 1 and K1: A1; K1: 2 and K1: A2; K1: 5 and K1: 13; K1: 6 and K1: 14 | OL or above 20 kΩ | a strand of wire joins two terminals of K1. That would bring 48 V into the 24 V side |
| T36 | XD2: F | XS: 4; K1: 21 | 4.5 to 4.9 kΩ | R18, wires 730, 731, 733, 741 |
| T37 | XS: 4 | KR: IN1 | below 1 Ω | wires 309, 310, 732 |
| T38 | **Press the red button.**<br>XS: 4 | KR: IN1 | OL or above 20 kΩ | 309 and 310 are not on 21 and 22 |
| T39 | **Turn the red button back.**<br>K1: 21 | KR: IN2 | below 1 Ω | wire 742 |
| T40 | **Push K1 in.**<br>K1: 21 | KR: IN2 | OL or above 20 kΩ | the wires are not on 21 and 22 |
| T41 | **Press the red button.**<br>XS: 2 | XD2: F; XS: 4, 5 | OL or above 20 kΩ | two cores of the stop cable touch |
<!-- end -->

### Terminals of the Teensy

<!-- table: cold-5 -->
| Test | One probe on | Other probe on, one after the other | Right | If not, look at |
| --- | --- | --- | --- | --- |
| T42 | **Turn the red button back.**<br>XD0: F | TA: 15, GND1, GND2, GND3; KR: 1A-C, 2A-C | below 0.5 Ω | wires 761 to 763, 768, 752, 753 |
| T43 | TA: 2 | XD0: F; KR: 1B-C, 3A-C | OL or above 1 MΩ | 0 V: wire 751 is on NC. The others: a strand of wire at the relay module |
| T44 | TA: 2 | KR: 1A-NO | below 0.5 Ω | wire 751 |
| T45 | TA: 3 | XD0: F | below 1 Ω | wire 754 is on NO, or 753 |
| T46 | TA: 5 | XD0: F | 950 to 1050 Ω | R11, wire 755 |
| T47 | TA: 14 | XD0: F | 4.9 to 5.2 kΩ | R14 |
| T48 | **Red probe on XD1. Wait until the number stands still.**<br>TA: 14 | XD1: F | 90 to 106 kΩ | R6, wires 431, 764, 765 |
| T49 | **Red probe on XD1.**<br>XD1: F | TA: 2, 5, 22, 24, VIN, 3V3a | OL or above 1 kΩ | 48 V touches a wire of the Teensy |
| T50 | **Red probe on XD2.**<br>XD2: F | TA: 2, 3, 5, 22, 24, VIN, 3V3a | OL or above 1 kΩ | 24 V touches a wire of the Teensy |
| T51 | **Neighbors at the Teensy's adapter that both carry a wire.**<br>these pairs | TA: 3V3a and TA: 12; TA: 12 and TA: 11; TA: 11 and TA: 10; TA: 10 and TA: 9; TA: GND3 and TA: 13; TA: 13 and TA: 14; TA: 14 and TA: 15; TA: 22 and TA: 23; TA: 23 and TA: 3V3b; TA: GND2 and TA: VIN | OL or above 1 kΩ | a strand of wire joins two terminals |
<!-- end -->

### CAN and motor lead

<!-- table: cold-6 -->
| Test | One probe on | Other probe on, one after the other | Right | If not, look at |
| --- | --- | --- | --- | --- |
| T52 | P11: CANH | P11: CANL | 57 to 63 Ω | 120: one resistor is missing. OL: wires 713, 714, 778 to 781 |
| T53 | these pairs | P11: CANH and U3: H; P11: CANL and U3: L | below 1 Ω | CAN high and low are swapped: wires 713, 714, 775, 776 |
| T54 | **Red probe on CAN high.**<br>P11: CANH | P11: VCC, GND | OL or above 10 kΩ | a core of the motor lead is in a wrong terminal |
| T55 | **Pull the plug out of the CAN module and probe its contacts. Put it back after the test.**<br>these pairs | U3: GND and XD0: F; U3: 5V and TA: VIN; U3: TX and TA: 22; U3: RX and TA: 23 | below 1 Ω | wires 771 to 774: count the contacts from the GND side |
| T56 | XD0: F | P11: SH; U3: G | below 0.5 Ω | wires 715, 777. A lead whose shield ends in the plug shows OL: that is right |
<!-- end -->

### Load cell and thermistors

<!-- table: cold-7 -->
| Test | One probe on | Other probe on, one after the other | Right | If not, look at |
| --- | --- | --- | --- | --- |
| T57 | XM: 5 | XM: 6 | 300 to 1200 Ω | load cell: its red and black cores |
| T58 | XM: 7 | XM: 8 | 300 to 1200 Ω | load cell: its green and white cores |
| T59 | XM: 5 | TA: 3V3b; U5: DVDD, AVDD | below 0.5 Ω | wires 791 to 794 |
| T60 | XM: 6 | XD4: F; U5: DGND, AGND, CLK | below 0.5 Ω | wires 795, 796, 797, 805 |
| T61 | these pairs | XM: 7 and U5: AIN0; XM: 8 and U5: AIN1 | below 0.5 Ω | wires 803, 804 |
| T62 | these pairs | TA: 10 and U5: CS; TA: 11 and U5: MOSI; TA: 12 and U5: MISO; TA: 13 and U5: SCLK; TA: 9 and U5: DRDY | below 0.5 Ω | wires 798 to 802 |
| T63 | **At 15 to 30 °C.**<br>XD4: F | TA: 24 to 26 | 5 to 10.5 kΩ | that thermistor, its two leads, its resistor |
| T64 | **At 15 to 30 °C.**<br>TA: 3V3a | TA: 24 to 26 | 5 to 10.5 kΩ | that thermistor, its resistor, wire 814 |
| T65 | TA: 27 | TA: 3V3a | below 0.5 Ω | wires 814, 821 |
<!-- end -->

**If a value is wrong,** do not go on. The last column says where to look. The circuit diagrams help: [48
V](images/rig-wiring/circuit-48v.svg), [stop circuit](images/rig-wiring/circuit-stop.svg),
[Teensy](images/rig-wiring/circuit-teensy.svg). When you have found it, start again with T1.

## Part E. 24 V and the Teensy

Look, listen and smell. If anything gets hot, smells or crackles: strip off, both mains plugs out, then think.

The box stands at its place, its door is open.

### E1. The adapter

1. Its mains plug is out. Cut off the small plug at the end of its cable, strip the two wires and hold them apart with
   tape on the table.
2. Plug the adapter into the strip, strip on. Do test V1 below. Strip off, the plug out again, wait 10 seconds.
3. Mark the wire that is plus yellow and the other one blue. Then connect them:

![Step 16: the two cores of the 24 V adapter come through the left wall to fuse F4 and to XD3, and the USB cable goes from the isolator U6 through the right wall to the computer](images/rig-wiring/step-16.svg)

<!-- table: step-16 -->
| Wire | From | To | What to cut | Ends, if not a plain ferrule |
| --- | --- | --- | --- | --- |
| 201 | PS2: + | F4: 1 | C02, yellow, 1200 mm | PS2: own cable |
| 202 | PS2: - | XD3: F | C02, blue, 1200 mm | PS2: own cable |
| 425 | U6: host | PC: USB | USB cable, 2000 mm | U6: plug, PC: plug |
<!-- end -->

4. The socket of the USB extension goes through hole J and onto the plug of U6. Then slit the grommet, lay it around the
   cable and press it into the hole. The end at the computer stays out for now.

### E2. 24 V alone

**The 48 V supply stays out of the strip.** Plug the adapter in, strip on: the relay module clicks once or twice,
because the red button is released and K1 is open.

<!-- table: live-1 -->
| Test | One probe on | Other probe on, one after the other | Right | If not, look at |
| --- | --- | --- | --- | --- |
| V1 | **Before you join the adapter to the box, its two ends held apart.**<br>the adapter's wire marked yellow, red probe | the one marked blue, black probe | 23 to 25.5 V | minus sign: change the marks. No voltage: mains plug, adapter |
| V2 | XD2: F | XD3: F | 23 to 25.5 V | fuse F4, wires 201, 202, 720 |
| V3 | KR: V+ | KR: GND | 23 to 25.5 V | wires 743, 744 |
| V4 | KR: IN1 | KR: GND | 10 to 24 V | R18, wires 730 to 733, 309, 310 |
| V5 | **Press the red button: one relay clicks.**<br>KR: IN1 | KR: GND | below 0.5 V | 309 and 310 are not on 21 and 22 |
| V6 | **Turn the red button back.**<br>KR: IN2 | KR: GND | 10 to 24 V | wires 741, 742 |
| V7 | **Push K1 in: one relay clicks.**<br>KR: IN2 | KR: GND | below 0.5 V | 741 and 742 are not on 21 and 22 |
| V8 | KR: IN3 | KR: GND | below 0.1 V | R11, wires 755 to 757 |
| V9 | KR: 3A-C | XD3: F | 23 to 25.5 V | wires 721, 302, 303, 722, 723, TH1 |
| V10 | **Press the red button.**<br>KR: 3A-C | XD3: F | below 0.5 V | 302 and 303 are not on 11 and 12 |
| V11 | **Turn the red button back.**<br>TA: 2, 3, 5, 9 to 14, 22 to 27, 3V3a, 3V3b, VIN | TA: GND1 | below 0.05 V | 24 V reaches the Teensy's terminals: do not put it in |
<!-- end -->

**V11 decides whether the Teensy lives.** Do not put it in before every value in this row is right.

### E3. The Teensy

1. Strip off. Wait 10 seconds.
2. Put the Teensy into its adapter. **Its USB socket points to the right, toward U6.** Look along both sides: every pin
   sits in a hole, and none stands beside the end of a row.
3. Plug the short USB cable into it. Strip on. Then plug the extension into the computer. A lamp on the CAN module
   lights up: it has power.

<!-- table: live-2 -->
| Test | One probe on | Other probe on, one after the other | Right | If not, look at |
| --- | --- | --- | --- | --- |
| V12 | TA: VIN | TA: GND1 | 4.5 to 5.3 V | USB isolator, both USB cables. Under 4.5: the isolator is too weak |
| V13 | TA: 27, 3V3a, 3V3b | TA: GND1 | 3.2 to 3.4 V | a short at a 3.3 V wire: pull the USB plug at once |
| V14 | TA: 2 | TA: GND1 | below 0.4 V | wires 751, 752 |
| V15 | **Press the red button.**<br>TA: 2 | TA: GND1 | 2.9 to 3.4 V | 751 is on NC |
| V16 | **Turn the red button back.**<br>TA: 3 | TA: GND1 | 2.9 to 3.4 V | 754 is on NO, or it touches 0 V |
| V17 | **Push K1 in.**<br>TA: 3 | TA: GND1 | below 0.4 V | wires 753, 754 |
| V18 | TA: 5 | TA: GND1 | below 0.1 V | a program that is not ours drives this pin: chapter 7 |
| V19 | **At 15 to 30 °C.**<br>TA: 24 to 26 | TA: GND1 | 1.3 to 2.1 V | that thermistor and its resistor |
| V20 | TA: 14 | TA: GND1 | below 0.02 V | wire 765, R14 |
| V21 | XM: 5 | XM: 6 | 3.2 to 3.4 V | wires 791, 794, 805 |
| V22 | XM: 7, 8 | XM: 6 | 1.5 to 1.8 V | the load cell's green and white cores |
<!-- end -->

**If V13 shows less than 3.2 V,** pull the USB plug at once. A 3.3 V wire has a short.

4. Ask the board what it sees. Open a terminal in the folder of this repository:

   ```bash
   python3 electrical/rig/watch.py
   ```

   It shows one line a second. It only listens: it sends nothing to the board, and nothing moves. Right when it looks
   like this. The first line names your port. The temperatures are those of your room:

   ```text
   Teensy at /dev/ttyACM0
   This only listens. It sends nothing, so it changes nothing. Ctrl+C ends it.

   SETUP   stop no   contactor open    permit no    0.0 V  21 21 21 -- C  load cell 0.012 mV/V  motor silent
   ```

5. Now move something and watch the line:

| Do | Right | If not, look at |
| --- | --- | --- |
| Press the red button, turn it back | `stop YES`, then `stop no` | V14, V15 |
| Push K1 in for a moment | `contactor CLOSED`, then `open` | V16, V17 |
| Hold thermistor 1, then 2, then 3 between two fingers | the first, the second, the third number climbs | the order of the wires at XM |
| Pull a little at the load cell by hand | its number changes | T57 to T62, V21, V22 |

6. End it with Ctrl+C.

**If it says that something talks "not in words that this program knows",** or that another program uses the port,
[chapter 7](07-flash-the-teensy.md#if-it-does-not-work) helps.

**If it says that there is no board** although V12 and V13 are right, look at the switch of the isolator (A5). Then try
without the isolator: strip off, join the short cable and the extension directly, start the program again. If the board
answers now, your isolator does not get along with the Teensy.
[What nobody has checked yet](../../electrical/rig/README.md#what-nobody-has-checked-yet) names a faster one. Do not go
on to part F without an isolator. If the board stays silent, [chapter 7](07-flash-the-teensy.md) helps.

## Part F. 48 V without a motor

> [!CAUTION]
> **From here on 48 V are in the box.** Watch, rings and necklace off. Measure with one hand. The second person is
> within earshot and knows the red button and the switch of the strip.

### F1. Set the supply

> [!CAUTION]
> **The red button does not reach the supply.** Its terminals stay live after a stop, as long as OUTPUT is on. So
> cover them (point 5), and touch them only when the supply's mains plug is out.

1. Nothing is connected to its terminals. Plug it into the strip. OUTPUT is off. Strip on.
2. Set 48.0 V, a current limit of **1 A** and an over-voltage protection of **52 V**. Its manual says how. On the
   SPS-6015H the button OVP opens this setting, the current knob switches it on, the voltage knob sets it, and OVP
   closes it (from a search result). The lamp CC on such a supply means: it has reached the current limit.
3. **OUTPUT must never come on by itself.** Switch the strip off, count to ten, and switch it on. OUTPUT must be off. If
   it is on, the supply is in a mode that the maker calls OPN. Hold the OUT button for 3 seconds to leave it, then try
   again. Look whether the 48.0 V, the 1 A and the 52 V are still set. If your supply forgets them, write "Set me each
   day" on it.
4. Do test V23 below. Then OUTPUT off, strip off, and the supply's mains plug out.
5. Connect wires 101, 102 and 103 at its back. **Look twice: red on +, black on −, green-yellow on the earth sign.** Go
   by the signs, not by the colors of the terminals. Some makers have a black terminal for earth. **Cover all bare metal
   of the three terminals with insulating tape:** they stay live when the red button is pressed.
6. Plug the supply in again.

### F2. Measure

Strip on, the red button turned back. For V25 and the rows after it, let the board give its permit:

```bash
python3 electrical/rig/watch.py permit
```

One relay clicks. The permit lasts until you end this program with Ctrl+C. Closing its window ends it too (tried on
Linux only). If the computer freezes, or something kills the program, the board takes its permit back 2 seconds later.
The red button works all the time.

<!-- table: live-3 -->
| Test | One probe on | Other probe on, one after the other | Right | If not, look at |
| --- | --- | --- | --- | --- |
| V23 | **Before you screw wires 101 and 102 to it. OUTPUT on, then off again.**<br>the supply's own terminals: +, red probe | −, black probe | 47.9 to 48.1 V | set it again |
| V24 | **OUTPUT on, START not pressed. Then OUTPUT off again.**<br>K1: 1 | XD0: F | 47.5 to 48.5 V | 0 to 2 V and the lamp CC: 101 and 102 are swapped. 0 V: fuse F1 |
| V25 | **The board gives its permit: `watch.py permit`. OUTPUT stays off.**<br>KR: IN3 | KR: GND | 2.9 to 3.4 V | 0 V: wires 755 to 757. 3 V and no click: the relay module |
| V26 | **START, then OUTPUT on.**<br>XD1: F | XD0: F | 47 to 48.5 V | wires 107, 108, 701, 115 |
| V27 | **At the plug of the motor lead.**<br>P11: VCC | P11: GND | 47 to 48.5 V | minus sign: 711 and 712 are swapped. Never plug a motor in |
| V28 | **At the plug of the motor lead.**<br>P11: CANH, CANL | P11: GND | below 5 V | 48 V on a CAN core: never plug a motor in |
| V29 | TA: 14 | TA: GND1 | 2.27 to 2.39 V | R6, R14: other values |
| V30 | **Press the red button, OUTPUT stays on. Wait until the voltmeter is dark: some seconds, a minute at most.**<br>XD1: F | XD0: F | below 6 V | K1 did not open: OUTPUT off, power strip off, look for the reason |
<!-- end -->

**V27 and V28 decide whether a motor lives.** Tape over the plug of the motor lead again.

**While 48 V are on, look at the clamp U2.** Its green lamp must be on and its red lamp off (maker's data sheet). Red
means that it has switched itself off: a motor that brakes would then destroy itself. Press the red button, OUTPUT off,
and look at the switch from A5 again. If it stays red, ask the maker before you go on to part G.

Then OUTPUT off, turn the red button back, and end the program with Ctrl+C.

### F3. The test of the day

**Practice it first, if you like,** without the rig and without any voltage: on the
[virtual board](../../firmware/README.md#the-virtual-board). Its first line then says `VIRTUAL board`. If it says
`Teensy`, you are talking to the real rig.

Close the door. This test comes at the start of every day on which you use the rig. It takes about three minutes:

```bash
python3 electrical/rig/watch.py test
```

It says what to do and checks what the board sees. Answer "n" when it asks for a motor. This is what it goes through:

<!-- table: day -->
| Step | What happens | Right |
| --- | --- | --- |
| 1 | Everything off except the power strip | Stop: no, contactor: open |
| 2 | Press START | Nothing moves |
| 3 | The program lets the board give its permit | One relay clicks, the contactor stays open |
| 4 | Press START | The contactor closes |
| 5 | The program takes the permit back | The contactor opens |
| 6 | Press START again | The contactor closes |
| 7 | Switch OUTPUT on | Voltmeter and board show 48 V |
| 8 | Press the red button. OUTPUT stays on | The contactor opens, the voltmeter goes dark, stop: yes |
| 9 | Turn it back. OUTPUT stays on, here and nowhere else: this step proves that nothing comes back by itself | Nothing starts, stop: no |
<!-- end -->

**Right when** it ends with "All nine steps were right". **Then switch OUTPUT off:** step 9 leaves it on. If a step is
wrong, it names the tests of this chapter that show where the mistake is.

**If step 1 fails now and then, and all those tests are right,** there may be a film on the two watching contacts. They
carry very little current. OUTPUT off. Press the red button and turn it back ten times, and push K1 in ten times. This
rubs the film off.

### F4. Try the rest

Start `watch.py permit` again. "Power on" means: OUTPUT is off, press START, then switch OUTPUT on. The door is closed
for rows 1 to 4. Open it for the others.

| No. | Do | Right |
| --- | --- | --- |
| 1 | Power on, press the red button, wait until the voltmeter is dark, OUTPUT off, turn the button back. **Ten times** | The same each time. K1 opens at once |
| 2 | Power on. Pull the USB plug out of the computer. OUTPUT off. Plug it in again and start the program again | K1 opens at once. Nothing starts by itself |
| 3 | Power on. Switch the strip off. Wait until the voltmeter is dark, switch it on again | K1 opens at once and stays open. Without 24 V the board cannot see the contactor, and the program says so. If the line then ends with `CONTACTOR_STUCK`, the voltage only fell slowly: end the program and start it again. Look at the supply: its OUTPUT must be off now. If it is on, see F1, point 3 |
| 4 | Red button pressed. Press START | Nothing happens |
| 5 | **Never do this row with a motor plugged in.** Set the over-voltage protection to 56 V. Red probe on XD1: F, black on XD0: F. Power on. Turn the voltage up slowly, about 0.2 V per second | K1 opens between 53 and 55 V, and the line ends with `BUS_OVERVOLTAGE`. **If it is still closed at 55 V,** turn back and look at T47 and T48. Afterwards end the program with Ctrl+C |
| 6 | OUTPUT off. Set 48.0 V. Set the protection to 52 V. OUTPUT on, K1 stays open. Turn the voltage up slowly | The supply switches itself off at 52 V. If it is still on at 53 V, its protection is not set |
| 7 | Set 48.0 V again and check the 52 V | |

**If the line shows `FAULT`,** the board has stopped and gives no permit. The program says why. When the reason is gone,
end the program and start it again with the word `permit` or `test`. That clears the fault, and K1 waits for START.

**If the power stays on in any row,** go to [If the power does not go](#if-the-power-does-not-go).

## Part G. The first motor

The motor is on the rig, with nothing but the face plate at its output, and the clear sheet is in (chapter 4).

**Every motor goes through all these points before its first test, the second one too.** With the second one:

- Set the current limit of the supply back to **1 A** before point 5. Point 8 sets it to 10 A again.
- If R13 was taken out for the first motor, V31 may now show 118 to 122 Ω. Then put R13 back.

> [!CAUTION]
> **The motor has two plugs, and both carry 48 V as soon as one of them does.** No power before the free one has its
> cap or tape around it (point 4). If the contacts look different from the picture, stop: 48 V the wrong way round
> destroy the motor.

![The contacts of the motor's plugs, the lead in the upper one, a cap on the lower one](images/rig-wiring/plug.svg)

1. OUTPUT off, red button pressed, voltmeter dark, strip off. Wait 10 seconds.
2. Compare the motor's connector with the picture. The big contact at the flat end is VCC, the one at the end with the
   cut corners is GND. **If yours looks different, stop,** and measure it:

   | Measure | Fits the lead | If it differs |
   | --- | --- | --- |
   | Two thick pins | 2.0 mm across, 5.0 mm between their middles | 3.5 mm pins, 7.2 mm apart: that is an XT60 |
   | Two thin pins beside the end with the cut corners | about 2 mm apart | no thin pins: the drive has a separate small CAN plug. Look at the drive's sheet for its type |
   | Outside of the body | about 13.9 × 5.1 mm, without the part with the thin pins | another type |

   If it is another type, only the plug of the motor lead has to change. The box stays as it is.
   [More about this plug](../../electrical/can.md#the-plug-on-the-drives).
3. Measure at the motor. From its housing to VCC: more than 100 kΩ. From VCC to GND: no short circuit, the number
   climbs. Write down what you read from the housing to GND. Some drives join the two, which does no harm here.
4. The lower plug of the motor has its cap (`XT30-CAP`) or tape around it since
   [chapter 4](04-build-the-rig.md#step-4-the-drive-on-its-plate). If not, cover it now: it carries 48 V as soon as the
   upper one does. Then plug the lead into the upper one.

<!-- table: live-4 -->
| Test | One probe on | Other probe on, one after the other | Right | If not, look at |
| --- | --- | --- | --- | --- |
| V31 | **Everything off, 10 seconds after the voltmeter went dark. Then plug in the motor.**<br>WH: 2 | WL: 2 | 57 to 63 Ω | 38 to 42: the motor has its own resistor. Take R13 out, then it is 57 to 63. 118 to 122: R12 or R13 is loose, or R13 was taken out for another motor: put it back |
| V32 | **START, then OUTPUT on.**<br>XD1: F | XD0: F | 47 to 48.5 V | lamp CC on the supply: OUTPUT off, pull the motor's plug, test again without it |
<!-- end -->

5. Do V31. Then strip on, and turn the red button back.
6. Start `watch.py permit`. START, then OUTPUT on. The motor stands still and makes no loud noise. The supply shows less
   than 0.5 A. The line ends with `motor answers`. Do V32. **Write down the amperes,** and once more those without the
   motor's plug (OUTPUT off before you pull it). The difference is what a motor takes when it does nothing. The robot
   will have twelve of them, and its plan counts on 0.03 A for each (estimated).
7. OUTPUT off. End the program. Close the door and do the test of the day once more, this time with "y" for the motor.
8. Set the current limit of the supply to **10 A**. Check once more: 48.0 V, protection 52 V. Lock its buttons if it can
   do that. Write on it: "48 V, limit 10 A, protection 52 V".

**If the motor does not answer,** go through T52 to T55 and V31. A new motor has the CAN number 1, and the rig looks for
this number.

**If it moves or whistles,** press the red button and write down what you saw before you try again.

## Every day

**Before the first test of the day:**

- Nothing lies on START, and the computer does not go to sleep by itself.
- The supply still stands at 48.0 V, limit 10 A, protection 52 V. Read the voltage with OUTPUT on **before you press
  START**: K1 is open then, and the voltmeter in the door stays dark. OUTPUT off again.
- `watch.py test` has ended with "All nine steps were right", and OUTPUT is off again.

| When | Order |
| --- | --- |
| Power on | strip on, the program gives its permit, then START, then OUTPUT on |
| After a stop | OUTPUT off, red button back, START, OUTPUT on |
| Before you reach in | red button, the voltmeter goes dark, OUTPUT off |
| At the end | the same, then strip off |

START comes before OUTPUT, because K1 then closes without current. The other way round works too, but costs its contacts
a small arc each time.

**After a stop OUTPUT goes off before you turn the red button back.** If START or a contact of K1 is stuck, the 48 V
would come back at once. The last step of the test of the day is the only exception: it looks for just that.

**Once a month, and after every change in the box,** repeat these rows of part D. The test of the day is blind to what
they find. Everything off, voltmeter dark, motor unplugged:

<!-- table: monthly -->
| Test | One probe on | Other probe on, one after the other | Right | If not |
| --- | --- | --- | --- | --- |
| T1 | PE: a | PS1: EARTH; DOOR: stud; FRAME: stud; RAIL: stud | below 0.5 Ω | The earth wire of the supply, the door or the frame is off |
| T4 | XD0: F | PE: a; PS1: -; XD3: F; XD4: F; U2: IN-, OUT-; D1: -; H3: - | below 0.5 Ω | 0 V has lost its joint with earth, wire 104 |
| T13 | **Red probe on XD1. Wait until the number stands still.**<br>XD1: F | U2: IN+ | OL or above 1 kΩ | The clamp lets braking energy back into the supply |
| T17 | U2: BR1 | U2: BR2 | 1.8 to 2.4 Ω | The brake resistor is broken or loose. Then nothing burns the braking energy |
| T22 | **Press the red button.**<br>XS: 1 | XS: 2; KR: 3A-C; K1: 13, A1 | OL or above 1 MΩ | Contact 11-12 of the red button does not open any more |
| T24 | **Turn the red button back.**<br>KR: 3A-C | KR: 3A-NO | OL or above 1 MΩ | Relay 3 is stuck: the permit does not open the plus side of the coil any more |
| T31 | KR: 1B-C | KR: 1B-NO, 3B-NO; XD0: F | OL or above 1 MΩ | Relay 1 is stuck: contact 21-22 of the red button does not open the minus side any more |
| T33 | KR: 3B-C | KR: 3B-NO | OL or above 1 MΩ | Relay 3 is stuck: the permit does not open the minus side any more |
| T46 | TA: 5 | XD0: F | 950 to 1050 Ω | Resistor R11 is loose. A broken wire could then count as a permit |
<!-- end -->

**Once a year** take TH1 out and test it in boiling water, as in A5. No other test shows when it stays closed.

## If the power does not go

> [!CAUTION]
> **The red button is pressed, and the voltmeter stays lit:** the power is still there. Keep your hands out until the
> voltmeter is dark.

If K1 hangs, the program's line ends with `CONTACTOR_STUCK` two seconds after the stop. If a strand of wire leads around
K1, `watch.py` says `THE POWER DOES NOT GO AWAY` after five seconds. From then on every program that wants to start a
motor ends with `THE POWER DID NOT GO`. The programs of chapter 9 look by themselves whenever you press the button. They
say `THE POWER DOES NOT GO AWAY`, and none of them moves a motor again before you have written down what you repaired.

1. **Switch OUTPUT off.**
2. **Switch the power strip off.**
3. **Keep your hands out** until the voltmeter is dark.

If it is still lit after a minute with the strip off, the display or its wires are wrong. Measure XD1 to XD0 before you
touch anything.

Then find the reason. Pull both mains plugs, take the motor's plug out, open the door:

| Measure | If it is wrong |
| --- | --- |
| T9: K1 from 1 to 2, 3 to 4, 5 to 6 | **K1 is welded or stuck. Replace it.** Do not knock it loose and go on. It may weld again |
| T22 and T38, with the red button pressed | The button does not move its contacts. Screw the head tight or replace the button |
| T24, T31, T33 | A relay of the module is stuck. Replace the module |
| T26 | START is stuck, or the contact 13-14 of K1 |
| T34, T35, T43 | A strand of wire bridges two terminals |
| T47, T48 | The bus was off, and only the board thought otherwise |

**Do not use the rig before you have found the reason** and done parts D and F again.

## Check before you go on

- [ ] All rows T1 to T65 and V1 to V32 are written down and inside their limits.
- [ ] The red button has cut the power ten times out of ten.
- [ ] Nothing started by itself after the stop, the pulled USB plug and the power cut.
- [ ] K1 opened between 53 and 55 V, and the supply switched itself off at 52 V.
- [ ] The clamp's green lamp was on and its red lamp off while 48 V were on.
- [ ] The motor answers and stands still. The test of the day ended with "All nine steps were right".
- [ ] 57 to 63 Ω between WH and WL with the motor plugged in.
- [ ] The free plug of the motor is covered.
- [ ] The supply stands at 48.0 V, limit 10 A, protection 52 V.
- [ ] The door is closed.

**One thing is still untested: whether the clamp U2 burns braking energy.** Only a motor that brakes can show it, and a
dead clamp lets fast braking destroy the motor. So let it brake in small steps at first:
[the first braking](../../electrical/rig/README.md#the-first-braking). Keep to this order in chapter 9 too.

Next: [chapter 8](08-set-up-the-drives.md) sets up the motor.

When the motor tests are done, this box becomes the box of the leg. [What stays and what
moves](../../electrical/rig/README.md#what-moves-into-the-box-of-the-leg). Leave the program on the Teensy: chapter 12
cuts a trace on it, and from then on a USB cable alone no longer feeds it.
