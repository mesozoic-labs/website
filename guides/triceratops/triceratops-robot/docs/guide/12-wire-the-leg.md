# 12. Wire the leg

**You need:** the box of the motor rig with all its parts ([chapter 5](05-wire-the-rig.md)), after the last motor test
of [chapter 9](09-test-the-motors.md). The parts of [the leg's list](../../electrical/README.md#cost). The three drives
of the leg, each with [its number](08-set-up-the-drives.md#later-part-b-the-number-of-its-place-in-the-leg). From
section F4 on, the leg on its stand ([chapter 11](11-build-the-leg.md)).

**Status, December 2026: designed, calculated and simulated. Not approved for purchase, not bought, not built.** Nobody
has held these parts yet. Where a bought part may look different from the drawing, the text says so.

**What you will have at the end:** a steel box that gives the three drives of the leg 48 V and talks to them, two red
buttons that cut this power whatever any program does, and the cables on the leg. Each button has cut the power ten
times before a drive gets any.

![What is joined with what: the two supplies and the two stop buttons on the left, the electronics box in the middle, the three drives of the leg on the right, the computer below](images/wiring/blocks-leg.svg)

<!-- table: cost -->
**Cost:** the parts that you buy for the leg's electrics cost $882 to $1,823, likely $1,122, before tax and shipping.
Parts for $959 more come from the motor rig. Without the rig it is $1,600 to $3,494, likely $2,081. Motors, load cell
and tools are not included.
<!-- end -->

**Why it is built this way,** every price with its source, and what another part must be able to do:
[`electrical/README.md`](../../electrical/README.md). What happens when a single part fails:
[`stop_circuit.md`](../../electrical/stop_circuit.md#every-single-failure).

| Part | What you do | Time (estimated) |
| --- | --- | --- |
| [A](#part-a-the-box-of-the-rig-becomes-the-box-of-the-leg) | The box of the rig becomes the box of the leg. Test the circuit board | 1.5 days |
| [B](#part-b-wire-the-box) | 18 steps of wiring in the box | 2 days |
| [C](#part-c-cables-into-the-box) | Cables of the buttons, the supplies and the sensors | 3 hours |
| [D](#part-d-tests-without-power) | Tests with the meter, without power | 2 hours |
| [E](#part-e-first-power-without-drives) | First power without drives. Every way to stop | 3 hours |
| [F](#part-f-the-harness-of-the-leg) | The cables of the leg, and the first braking | 5 hours |
| [G](#part-g-first-power-with-drives) | First power with drives | 1 hour |

Count on six days.

**You have only an evening at a time?** In parts A to D stop after any step: nothing has power there. From part E on
finish the section that you are in, because E5, E6 and E8 change something that must not stay changed. Then press a red
button, OUTPUT off, BUS LIVE dark, strip off, both mains plugs out, door closed. Write on the door what is tested and
what is not. Once you have come as far as E4, the next evening begins with its rows 1 to 4.

## Before you start

1. **Order the circuit board first.** It is made for you, and nothing else can take its place. [Its
   page](../../electrical/pcb/README.md#before-you-order) leads you through the order and the test. Order two fitted
   ones: one is the spare.
2. **Does your Teensy work behind the USB isolator?** The motor rig has given the answer: if `watch.py` found the board
   through the isolator, all is well. If it did not, the box needs a faster isolator. [The rig's
   page](../../electrical/rig/README.md#what-nobody-has-checked-yet) names one.
3. **Finish all tests on the motor rig.** After part A it has no electronics any more. Every motor that goes into the
   leg gets its number there.
4. **Leave the frame of the rig standing, with its steel disc and its clear sheet,** until [the first
   braking](#f3-the-first-braking-with-this-box) in part F is done. If it is gone already, you can go on without it.
   That section says what to do instead.
5. **The leg may come later.** Parts A to E and sections F1 to F3 do not need it. So you can wire while its parts are
   being made.
6. The computer of [chapter 6](06-set-up-the-computer.md) and the program of [chapter 7](07-flash-the-teensy.md) are the
   same as for the rig. Bring both to the newest version now.

**Nobody in this project has seen the stop relay yet.** Its maker's manual was out of reach. The names of its terminals,
its switches and its lamps come from memory and from search results. So read the leaflet in its box before you connect
anything, and compare. Step A6 says what to look for, and part E finds a wrong setting before a drive gets power.

**You never built the motor rig?** Then the leg is not the place to begin: its drives are tested and numbered on the
rig. If you want this box all the same, also buy the parts "from the rig" and [the rig's
tools](05-wire-the-rig.md#tools). Look at the parts as [A5 of chapter 5](05-wire-the-rig.md#a5-look-at-the-parts) does,
and start here with A2. The rails and the earth stud go in as in [A3 and A4 of chapter
5](05-wire-the-rig.md#a3-rails-and-parts). Cut the wires that "stay" in the tables too. Before you order anything else,
try whether a Teensy answers through the isolator: point 1 of [this
list](../../electrical/pcb/README.md#before-you-order) says how.

<!-- table: try-first -->
The two cost about $50 together.
<!-- end -->

**A part is sold out, or no longer made?** [This list](../../electrical/README.md#what-a-substitute-must-be-able-to-do)
says what a substitute must be able to do.

**The same box also carries a leg with the larger drive X6 in its knee,** as the front legs of the robot have it.
Nothing in it has to be larger. [The numbers](../../electrical/README.md#a-leg-with-an-x6-in-its-knee) are calculated.

## What cuts the power

1. **Two red buttons.** Each has two contacts that open when you press. They open the two channels of the stop relay,
   and the relay lets go of two contactors. No program takes part. The power is gone 0.1 s after the press at the latest
   (calculated, with the slowest values that the makers allow).
2. **Two contactors, one behind the other.** If one sticks, the other one cuts the power. The stop relay checks both
   before every start. With a stuck one it does not start.
3. **The supervisor,** the left half of the circuit board. It keeps the contactors closed only while the Teensy's
   program sends a steady beat and gives its permit, and while the voltage stays below 54 V. When the program hangs, the
   power is gone after a quarter of a second. The supervisor has no program itself.
4. **A thermal switch** on the plate with the resistors opens the same line at 85 °C.
5. **The drives.** They let go when they hear nothing for 0.05 s. Chapter 9 has tested that with each one.
6. **Your hand.** The OUTPUT button of the 48 V supply and the switch of the power strip work even when everything else
   has failed.

**Nothing starts by itself** after a stop, a power cut or a restart. Somebody has to press START. There is one
exception, and it moves nothing: while no drive works, you can switch OUTPUT off and on again, and the 48 V come back
without START.

### At once, not after a delay

The stop relay can wait up to 1.5 s before it opens the contactors, so that a leg can sit down gently. **On the stand it
is set to 0 s: the power goes at once.** Think of a hand that is caught 30 mm from the knee joint (all numbers
calculated):

| When you press the red button | Power off at once | Power off after 1.5 s |
| --- | --- | --- |
| The program works | the motors let go. The leg presses with its own weight, 160 to 220 N, with the extra weight of the stand's setup C 310 to 420 N | the same force |
| The program has gone wrong | the knee pushes for 0.2 s more at the most, then only the weight presses | the knee can push with 630 N for up to 1.8 s |

A leg without power also comes off a hand more easily: you can lift it off. The price is that it drops a little faster
than a leg that sits down. So nobody is inside the tape while OUTPUT is on, and the stand catches the leg.

**The robot will need the delay:** without power on all four legs at once it falls. Its relay gets 1.5 s. [Section
E5](#e5-the-delay-once) shows once, without a motor, that your relay can do that. More about it:
[`stop_circuit.md`](../../electrical/stop_circuit.md#at-once-on-the-stand-after-15-s-on-the-robot).

## Safety

> [!CAUTION]
> **Mains voltage, the voltage of a wall outlet, can kill.** Never open the two supplies. Pull their mains plugs before
> you work on a wire that leads to them.
>
> **48 V weld rings and tools to wires.** No rings, no watch. Measure with one hand: clip the black probe to its place
> and use the red one.
>
> **The leg breaks hands.** While OUTPUT is on, nobody is inside the yellow tape.

- **The voltmeter BUS LIVE in the door decides.** Press a red button and leave it pressed until your hands are out
  again. Reach in only when all three are true: **BUS LIVE was lit before, it is dark now, and OUTPUT is off.** A
  voltmeter that was never lit proves nothing.
- **Before you touch bare metal in the box,** pull both mains plugs too, and measure less than 5 V between XD1 and XD0:
  the big capacitor keeps its charge when the clamp does not work.
- **Never bridge a contact of the stop circuit,** not even for one test. The only bridges are the ones that part E
  names.
- **Never plug a drive in or out while BUS LIVE is lit.**
- **Never hold START down,** and never lay anything on it.
- **Do not go on after a stop that you cannot explain.**
- **Not alone.** From part E on a second person is in the room and knows both red buttons and the switch of the strip.
- Read the [nine rules](../../electrical/README.md#rules-for-everyone-who-works-on-it) of the electrics once.

## Tools

You have most of them from the rig: `METER`, `CRIMPER-LUGS`, `STRIPPER`, `STEP-DRILL`, `SCREWDRIVERS`, and the ferrule
tool of `FERRULE-KIT`. [Chapter 5](05-wire-the-rig.md#tools) says what each must be able to do. These are new:

| Tool | In the list | For |
| --- | --- | --- |
| Lab supply with two outputs, 0 to 30 V, with a current limit that goes down to 0.1 A | `LAB-SUPPLY-2X30V` | the test of the circuit board, and loading the program once more. Borrow it if you can: you need it for one afternoon |
| Soldering iron of 60 W or more with a chisel tip of 3 to 4 mm, solder, hot-air gun | `SOLDERING-IRON` | plugs, resistors, current sensor, heat-shrink tube |
| Thermometer with a probe, 0 to 100 °C | `THERMOMETER` | the thermal switch. The one of chapter 5 will do |

You also need a second test lead with a clip, because one came with the meter and three tests need both, a phone that
films, heat paste and heat-shrink tube (both in `SMALL-LEG`), and the cable ties, wire numbers, tapes and thin tube of
`SMALL-SET`.

## How to read the pictures and tables

- **`K1: 3`** means terminal 3 of part K1. The names of the parts are in the first picture of A2. **F** is the big feed
  terminal of a distribution block.
- **In the picture of a step** the black names are the terminals of this step, and the bold number beside each one is
  the wire that goes there. Pale names belong to other steps. The wires of other steps are left out.
- **"stays"** in the last column of a table: this wire is there from the rig. Leave it, or put its loose end back where
  the table says. **"Was 702"** is the number that it had on the rig.
- **Go by the print on your part, not by the place in the drawing.** If your part has other names, stop. Look into its
  data sheet, find the terminal that does the same, and write the new name into the table before you connect anything.
- **OL** is what the meter shows when there is no connection.
- **0 V and earth are two things.** 0 V is the minus side of the supplies. Earth, in the US called ground, is the third
  pin of the mains plug and all metal that you can touch. The two meet at one point only, through wire 104.
- **Every wire has a number.** Put it on both ends.
- **In a distribution block and in a lever connector all terminals are joined.** Any free one will do. The numbers only
  help to count.
- **Lengths** have something in hand. Lay the wire first, then shorten it. Wires that you took out of the rig's box are
  good material: a piece that is long enough, with the right color and thickness, can become a new one.
- **"Leg of R7"** is no wire: it is the resistor's own leg. Push thin tube over its bare part.
- **The pictures are maps.** Your wires may take other ways. Keep the thick red and black ones 20 mm away from the thin
  green ones, and let them cross at right angles.

<!-- table: colors -->
| Color | Meaning |
| --- | --- |
| red | 48 V, plus |
| black | 0 V |
| yellow | 24 V, plus. Also behind a contact, a lamp or a coil, where it is on only at times |
| blue | 24 V, minus. Also from a coil back to it. Twisted with a white wire it is CAN low |
| orange | 5 V |
| white | 3.3 V. Twisted with a blue wire it is CAN high |
| green | signals of the Teensy, 0 to 5 V |
| brown | stop circuit, channel 1 |
| grey | stop circuit, channel 2 |
| green-yellow | earth and frame |
<!-- end -->

**Ends.** A stranded wire gets a ferrule where it goes into a terminal, unless the table says something else. Strip it
as long as the metal part of the ferrule, push the ferrule on until no copper shows, crimp, and tug.

| Wire | Ferrule |
| --- | --- |
| 14 AWG | 2.5 mm² |
| 16 AWG | 1.5 mm² |
| 18 AWG | 1 mm² |
| 20 AWG | 0.5 mm² |
| 24 AWG | 0.5 mm², the bare end folded double |
| 20 AWG into terminal A2 of K1 or K2 | 1 mm², the bare end folded double. Otherwise the big clamp does not hold it |
| Into a lever connector | none: 11 mm of bare wire. Open the lever, push the wire in, close the lever |

- Where two wires share a screw terminal (K1, K2, K3, K5, the red lamp), each has its own ferrule, one on each side of
  the screw.
- The distribution blocks and the terminals XS and XM have no screws. Push the ferrule in until it stops. To take it
  out, press the colored lever beside it with a screwdriver.
- Ring lugs and blade receptacles: blue ones for 14 AWG, red ones for 18 and 20 AWG, with the tool for insulated lugs.
- A soldered end gets a piece of heat-shrink tube before you solder. Shrink it over all bare metal afterwards.

**After each step of parts B and C** go down its table with the meter: less than 0.5 Ω between both ends of every wire.
Then tug at both ends. A wire that moves gets a new ferrule. This belongs to **Right when** of every step. It takes a
minute and saves an evening.

## Part A. The box of the rig becomes the box of the leg

### A1. Take the rig's box apart

> [!CAUTION]
> Press the red button, switch OUTPUT off, then the power strip, and pull both mains plugs. Reach in only when the
> voltmeter, which was lit before, is dark, and the meter shows less than 5 V between XD1 and XD0.

![The rig's mounting plate after this section: F1, K1, the clamp, five distribution blocks, F4, the terminals XS and XM, and the wires between them that stay](images/wiring/from-the-rig.svg)

<!-- table: rig-count -->
**44 of the rig's 118 wires stay.** They are in the table. All others go out.
<!-- end -->

<!-- table: rig-wires -->
| Where they run | Wires, by their numbers on the rig | What to do |
| --- | --- | --- |
| on the plate, between parts that stay | 106 to 108, 114 to 116, 204, 406, 431, 720 | Leave them |
| on the plate, to a part that gets another place | 117, 118, 130, 792 to 794, 803, 804 | Leave both ends on. They move with the part |
| from the plate to a wall, to the door or out of the box | 101, 102, 104, 201, 202, 302, 303, 309, 310, 425, 461 to 466, 471 to 475, 702, 703 | Pull out the end on the plate, no more |
| in the walls and outside | 103, 105, 137 | Leave them |
<!-- end -->

1. Take a photo of the open box, sharp enough to read every number.
2. Unscrew wires 101, 102 and 103 at the 48 V supply and wire 105 at the frame of the rig. Pull the adapter's plug and
   the USB plug at the computer. Unplug the motor and pull its lead C21 out of gland F: this gland will take the cable
   to the leg.
3. **Give eight wires their new numbers now,** as long as you can read the old ones:

<!-- table: rig-numbers -->
| Number on the rig | New number | From | To |
| --- | --- | --- | --- |
| 702 | 138 | XD1: 5 | H3: + |
| 703 | 139 | XD0: 5 | H3: - |
| 720 | 203 | F4: 2 | XD2: F |
| 792 | 448 | XA: 2 | U5: DVDD |
| 793 | 449 | XA: 3 | U5: AVDD |
| 794 | 455 | XA: 4 | XM: 5 |
| 803 | 457 | U5: AIN0 | XM: 7 |
| 804 | 458 | U5: AIN1 | XM: 8 |
<!-- end -->

4. Pull out the ends on the plate that the first table names. The cables can stay in their glands. Put the loose ends
   into a plastic bag, so that no chip gets into them. If the load cell and the thermistors shall stay at the rig for
   now, loosen their glands and pull the cables out. They come back in step 21.
5. Take all other wires out and keep them. **R6 stays in XD1: 6.** Open the lever of WV and take its other leg out. R14
   goes with WV.
6. Take out the parts that move or go:

<!-- table: rig-parts -->
| Part | What it is | What to do |
| --- | --- | --- |
| **D1** | Diode against a swapped supply | moves onto the plate TR-E-103 |
| **R2** | Brake resistor 2 Ω | moves onto the plate TR-E-103 |
| **TH1** | Thermal switch 85 °C | moves onto the plate TR-E-103 |
| **U5** | Load-cell amplifier | moves to its new place on the mounting plate |
| **U6** | USB isolator | moves to its new place on the mounting plate |
| **XA** | Lever connector, 3.3 V | moves to its new place on the mounting plate |
| **F1** | Fuse 1 (48 V) | its holder stays, its fuse becomes one of 15 A |
| **F4** | Fuse 4 (24 V) | its holder stays, its fuse becomes one of 3 A |
| **KR** | Relay module | into the drawer: the leg does not need it |
| **XR** | Lever connector, watching contacts | into the drawer: the leg does not need it |
| **TA** | Teensy 4.1 on its terminal adapter | the Teensy goes into the sockets of the board, the adapter into the drawer |
| **U3** | CAN module | into the drawer: the leg does not need it |
| **WH** | Lever connector, CAN high | into the drawer: the leg does not need it |
| **WL** | Lever connector, CAN low | into the drawer: the leg does not need it |
| **WV** | Lever connector, bus voltage | into the drawer: the leg does not need it |
| **XP** | Lever connector, 3.3 V | into the drawer: the leg does not need it |
<!-- end -->

7. Put the Teensy into its bag. Take the mounting plate out of the box: new holes come into it, and nuts sit behind it.

**Right when** the plate looks like the picture, and no wire on it has a number of 700 or more. Wires 104, 138 and 139
hang loose for now. The picture shows them at the places to which they come back in steps 02 and 17. **If not:** a wire
too much goes out. A wire too few is no harm: the tables of part B say what to cut.

**Is it worth it?** Yes. The sum at the top of this page says what the parts from the rig are worth. Only a lever
connector or a gland that will not come off is not worth your time: buy a new one. If you want to keep the motor rig in
working order beside the leg, you need all parts "from the rig" a second time.

### A2. Drill the mounting plate and the walls

> [!CAUTION]
> **A step drill catches when it breaks through thin steel, and turns the box or the plate around with it.** Nobody
> holds them by hand. Clamp them to the table with the two clamps of the rig (`CLAMP-F-150`): the plate on a piece of
> waste wood, the box through its open door, by the wall that lies on the table. Glasses on, sleeves rolled up, no
> gloves.

> [!WARNING]
> **Steel chips in a contactor or in the clamp make short circuits later.** Cover K1, the clamp, all blocks and all
> loose cable ends with paper and masking tape before you drill. Vacuum first, then take the cover off.

![Where everything sits on the mounting plate: the 48 V path in the upper row, the stop relay and the logic in the middle, the plate with the resistors and the circuit board below](images/wiring/box-layout.svg)

<!-- table: devices -->
| In the pictures | What it is | In the parts list | How it is held | On the rig |
| --- | --- | --- | --- | --- |
| **F1** | Fuse 1 (48 V) | `FUSE-80V-15A` in `FUSE-HOLDER-ST4` | its holder clips onto the rail | holder stays, new fuse of 15 A |
| **D1** | Diode against a swapped supply | `KBPC3510` | screw M5, flat on TR-E-103 | moves |
| **K1** | Contactor 1 | `LC1D09BD` | clips onto the rail, upright | stays |
| **K2** | Contactor 2 | `LC1D09BD` | clips onto the rail, upright | new |
| **K5** | Precharge relay | `FINDER-55.34-24V` | in its socket `FINDER-94.04`, which clips onto the rail | new |
| **R1** | Precharge resistor 22 Ω | `HS50-22R` | screws M3, flat on TR-E-103 | new |
| **U1** | Current sensor | `ACS711EX-31A` | two standoffs M3 | new |
| **U2** | Regen clamp | `ODRIVE-REGEN-CLAMP` | two or four screws M4 × 20 | stays |
| **R2** | Brake resistor 2 Ω | `ODRIVE-REGEN-CLAMP` | the screws that it had on the rig, flat on TR-E-103 | moves |
| **R3** | Input bleeder 1 kΩ | `HS25-1K` | screws M3, flat on TR-E-103 | new |
| **R4** | Bus bleeder 1 kΩ | `HS25-1K` | screws M3, flat on TR-E-103 | new |
| **C1** | Bus capacitor 4700 µF | `CAP-4700U-100V` | in its ring clamp `CAP-CLAMP`, two screws M4 × 12 | new |
| **XD1** | BUS + distribution block | `PTFIX-RD` | clips onto the rail | stays |
| **XD0** | 0 V star point | `PTFIX-BU` | clips onto the rail | stays |
| **F2** | Fuse 2 (leg) | `FUSE-80V-15A` in `FUSE-HOLDER-ST4` | its holder clips onto the rail | new |
| **X1** | Socket for the leg | `XT60-F` | lies in the lead, 100 mm outside of hole F | new |
| **PE** | Earth stud of the box | `EARTH-STUD-M6` | in hole B | stays |
| **F4** | Fuse 4 (24 V) | `FUSE-ATO-3A` in `FUSE-HOLDER-ST4` | its holder clips onto the rail | holder stays, new fuse of 3 A |
| **XD2** | 24 V + block | `PTFIX-RD` | clips onto the rail | stays |
| **XD3** | 24 V − block | `PTFIX-BU` | clips onto the rail | stays |
| **KS** | Stop relay | `PNOZ-S5` | clips onto the rail | new |
| **K3** | Supervisor relay | `FINDER-55.34-12V` | in its socket `FINDER-94.04`, which clips onto the rail | new |
| **TH1** | Thermal switch 85 °C | `KSD301-85C` | under one screw of R2, its cap flat on TR-E-103 | moves |
| **S2** | START button | `XB5AA31` | in hole P | stays |
| **XS** | Terminals of the stop cables | `PT-2.5` | clips onto the rail | stays |
| **H1** | Red lamp | `LAMP-22-RED` | in hole Q | new |
| **H2** | Green lamp | `LAMP-22-GREEN` | in hole R | new |
| **H3** | Voltmeter BUS LIVE | `VOLTMETER-22` | in hole S, in the door | stays |
| **U4** | 24 V to 5 V converter | `DDR-15G-5` | clips onto the rail | new |
| **XV** | 5 V lever splice | `WAGO-221-415` | foam tape | new |
| **XD4** | 0 V logic block | `PTFIX-BU` | clips onto the rail | stays |
| **IO** | Controller half TR-E-101 | `TR-E-101-102` | eight nylon standoffs M3, one board with SUP | new |
| **SUP** | Supervisor half TR-E-102 | `TR-E-101-102` | one board with IO | new |
| **U5** | Load-cell amplifier | `ADS1220-MODULE` | standoffs M3 or foam tape | moves |
| **XA** | Lever connector, 3.3 V of the amplifier | `WAGO-221-415` | foam tape | moves |
| **XG** | Lever connector, 0 V of the amplifier | `WAGO-221-415` | foam tape | new |
| **U6** | USB isolator | `USB-ISOLATOR` | standoffs M3 or foam tape | moves |
| **FAN1** | Fan | `NF-A8-5V-PWM` | in the holes E, four screws M4 × 50, 15 mm away from the wall | new |
| **XM** | Terminals of the measuring cables | `PT-2.5` | clips onto the rail | stays |
| **X3** | CAN socket M12 | `M12-SOCKET-5F` | in hole H | new |
<!-- end -->

![The holes in the four walls and the door, seen from inside. Black ones are there from the rig, blue ones are new: E, H, L, Q, R, T, U](images/wiring/box-holes.svg)

<!-- table: holes-new -->
| Hole | For | Where, how large | Along the mounting plate | In front of the plate |
| --- | --- | --- | --- | --- |
| E | fan, four holes, 71.5 mm apart, around this point | left wall, 4 × 4.3 mm | 292 mm below the upper edge: 97 mm below hole D | 70 mm: 10 mm more than hole D |
| H | M12 socket, CAN | right wall, 16.2 mm | 140 mm below the upper edge: 38 mm above hole J | 60 mm, as hole J |
| L | M16 gland, second stop button | right wall, 16.5 mm | 213 mm below the upper edge, as hole K | 77 mm: 32 mm more than hole K |
| Q | red lamp | upper wall, 22.3 mm | 74 mm from the left edge: 46 mm to the right of hole P | 130 mm, as hole P |
| R | green lamp | upper wall, 22.3 mm | 120 mm from the left edge: 92 mm to the right of hole P | 130 mm, as hole P |
| T | left foot, three holes | lower wall, 3 × 4.5 mm | 60 mm from the left outer wall of the box | 40, 100, 160 mm behind the door |
| U | right foot, three holes | lower wall, 3 × 4.5 mm | 440 mm from the left outer wall of the box | 40, 100, 160 mm behind the door |
<!-- end -->

The box stands on a long side, with its door hinged at the bottom. The contactors must stand upright: with a DC coil
they work properly only in this position (maker).

1. Lay the mounting plate on the table, the long side with "UP" away from you. The rails, F1, K1, the clamp and the
   blocks stay where they are.
2. Lay the new parts on it as in the picture. The sizes in the picture are rounded, so your parts may need a few
   millimeters more or less. Every terminal must be reachable with a screwdriver.
3. Mark the new holes: four for the plate TR-E-103 (its drawing is in A3), two for the ring clamp of C1, eight for the
   circuit board, two for U1, and those of U6 if it has holes. One of the bare circuit boards that came with your order
   is a good template.
4. Drill 4.3 mm for M4 and 3.2 mm for M3. Deburr both sides.
5. Now the walls. Hold each part against its place with the mounting plate inside: a gland needs room for its nut.
   Measure the thread of each part, because the sizes in the table are the usual ones. Put masking tape on the wall,
   mark the centers and punch them. Take the mounting plate out again.
6. Stand the box so that the wall you drill is on top, and clamp it. Drill 3 mm first, then open the hole slowly with
   the step drill, from outside. For H and L stop at its step of 16 mm or 5/8 in, for Q and R at the one of 22 mm or 7/8
   in, and file until the part goes through. Deburr and vacuum. One chip under a board is a short circuit.

**Right when** everything lies on the plate without touching, nothing stands over its edge, the holes at its corners
stay free, and each part goes through its hole in the wall without force. **If not:** the drawing needs 440 × 350 mm.
Push parts together where there is air, but keep the order from left to right.

**You start with an empty box?** Then drill these holes too, and saw the DIN rail into 332, 162 and 114 mm. For hole S
measure how far the mounting plate sits from the left and from the upper edge of the box, and add that to the numbers:

<!-- table: holes-rig -->
| Hole | For | Where, how large | Along the mounting plate | In front of the plate |
| --- | --- | --- | --- | --- |
| A | M20 gland, supply lead | left wall, 20.5 mm | 60 mm below the upper edge | 60 mm |
| B | M6 earth stud | left wall, 6.5 mm | 116 mm below the upper edge | 40 mm |
| C | M12 gland, 24 V adapter | left wall, 12.5 mm | 160 mm below the upper edge | 60 mm |
| D | M12 gland, wire to the frame | left wall, 12.5 mm | 195 mm below the upper edge | 60 mm |
| F | M20 gland, 48 V to the leg | right wall, 20.5 mm | 47 mm below the upper edge | 60 mm |
| J | rubber grommet, USB | right wall, 20 mm | 178 mm below the upper edge | 60 mm |
| K | M16 gland, first stop button | right wall, 16.5 mm | 213 mm below the upper edge | 45 mm |
| M | M16 gland, load cell | right wall, 16.5 mm | 213 mm below the upper edge | 109 mm |
| N | M16 gland, thermistors | right wall, 16.5 mm | 213 mm below the upper edge | 141 mm |
| P | START button | upper wall, 22.3 mm | 28 mm from the left edge | 130 mm |
| S | voltmeter BUS LIVE | door, 22.3 mm | 140 mm from the left edge, 60 mm below the upper edge |  |
<!-- end -->

**Hole S has the shape of your voltmeter.** 22.3 mm is for a round one. The one in the list needs a window of 46 × 27 mm
around the same middle. [A2 of chapter 5](05-wire-the-rig.md#a2-holes-in-the-walls-and-in-the-door) says how to cut it.

### A3. The plate TR-E-103

The resistors, the diode and the thermal switch get warm. They sit on an aluminium plate that stands 15 mm in front of
the mounting plate, in the wind of the fan.

![Aluminium plate TR-E-103, 220 × 92 mm: R2, TH1 and D1 in the upper row, R1, R3 and R4 in the lower one, and four holes of 4.3 mm with their distances from the upper left corner](images/wiring/tr-e-103.svg)

1. Clamp the aluminium bar and saw 220 mm off. A bar of 4 in is 101.6 mm wide instead of 92 mm. Leave it so, and
   measure everything from its upper left corner: there is room below.
2. Mark and drill the four holes of 4.3 mm.
3. Lay R1 to R4, D1 and TH1 on the plate as in the picture and mark their holes. R2 takes the screws that it had on the
   rig. Clamp the plate onto waste wood. Drill 3.2 mm for M3, 4.3 mm for M4 and 5.3 mm for M5. Deburr, and wipe the
   plate clean.
4. Measure from each blade of TH1 to its metal cap: OL. If it beeps, take another one of the bag.
5. Put a thin layer of heat paste under each part and screw it down. TH1 goes under one screw of R2, its cap flat on the
   plate.
6. Screw the plate onto the mounting plate with four spacers of 15 mm and four screws M4 × 30 from behind. Put a toothed
   washer between nut and aluminium, so that both plates are joined.

**Right when** each part sits flat, and the meter shows less than 0.5 Ω from this plate to a bare spot of the mounting
plate. **If not:** scratch the aluminium under one toothed washer.

### A4. Rails and parts

The mounting plate still lies on the table.

1. Clip the new parts onto the rails in the order of the picture. An end stop sits at both ends of each row.
2. **K3 and K5 look alike. K3 has the 12 V coil, K5 the 24 V coil.** Write "K3 12 V" and "K5 24 V" on relays and sockets
   now. Both have a small test button at the front that closes their contacts by hand, and it can be locked (dealers'
   data). **Never lock it, and never press it on K3 later:** then a program that hangs no longer cuts the power.
3. Fuses: 15 A into F1 and F2, 3 A into F4. **Those in F1 and F2 must be marked 80 V.** A common car fuse for 32 V can
   keep burning at 48 V.
4. The circuit board gets eight nylon standoffs and eight nylon screws, without washers: copper begins beside its holes.
   Its half SUP is on the left, IO on the right.
5. U1 goes on two nylon standoffs with one screw for now: it comes off again when you solder its wires. U5 and U6 go on
   standoffs or foam tape, the lever connectors XV, XA and XG on foam tape. Write their names beside them. **No screw or
   bare metal may touch the underside of a board.**
6. Put the capacitor C1 into its ring clamp, its terminals toward you, **plus up, minus down.**

**Right when** no part moves when you push it, and nothing touches the back of the circuit board. **The usual mistake:**
K3 and K5 are swapped, because each fits into both sockets. Then K5 burns out on its first day, and K3 never pulls in.
Tests C24 and C25 of part D find it before that.

### A5. The mounting plate goes into the box

1. **First the feet of the box.** They are two pieces of wood from the list of the leg's stand (`TR-S-110`), and they
   must be on before the plate goes in: one of their screws sits behind it. Screw each one on from inside through its
   three holes T or U with three wood screws 4 × 16. They lie at right angles to the door, reach 360 mm out in front of
   it and 40 mm behind the box. Without them a pull at a cable tips the box over.
2. The earth stud **PE** is there from the rig: a screw M6 through hole B, with a toothed washer on each side of the
   wall on bare metal, and the second nut on top. Tighten it once more. The door has the same at its hinge.
3. Put the mounting plate into the box, with a toothed washer under each of its nuts. Hold it by its edges, not by the
   parts.
4. Measure from the PE stud to a bare spot of the mounting plate, of TR-E-103 and of each wall.
5. Now the parts in the walls. Screw the fan to the left wall on spacers of 15 mm, with the four screws M4 × 50 from
   outside. The arrow on its housing points into the box: it blows along the resistors. The wall needs no opening,
   because the fan only moves the air inside.
6. Put the red lamp into hole Q and the green one into R, beside START. The CAN socket X3 goes into H, the new M16 gland
   into L. The voltmeter stays in the door.

**Right when** the meter shows less than 0.5 Ω at each of these spots, and the door closes without touching anything.
The voltmeter comes nearest: there should be 10 mm of air between it and K2 and K5. **If not:** more than 0.5 Ω means
paint under a washer. Scrape it off.

### A6. Prepare the modules

Do this before you wire them. Later you cannot reach them well.

**The circuit board TR-E-101-102**

1. Test it on the table, [step 1 to step 7 of its page](../../electrical/pcb/README.md#when-the-boards-arrive). Test the
   spare one too, and write the values of both beside each other.
2. Then set S101, the block with three small switches: the one beside **0** on, those beside 1 and 2 off.

**Right when** the test is passed, and the meter shows 119 to 137 Ω between CAN0_H and CAN0_L.

**The Teensy**

The test of the board has asked you to cut the thin trace between the pads VIN and VUSB on its underside. Without the
cut the box and the computer feed each other. After it a USB cable alone no longer feeds the Teensy, and it still holds
the program of that test. So load the robot's program again now:

1. The Teensy sits on the board on your table, and the board gets 5.0 V from the lab supply at `5V` and `0V` of plug
   J101, limit 0.5 A.
2. Connect the computer straight to the Teensy, without the isolator, and go through [parts C and D of chapter
   7](07-flash-the-teensy.md#part-c-copy-it-into-the-teensy).
3. Switch the lab supply off. Take the Teensy out of its sockets and put it into its bag.

**Right when** `check_board.py` has answered with `Teensy at` and `the same as here`, and the meter shows OL between the
pads VIN and VUSB.

**The stop relay KS**

1. With no power on it, open the small cover on its front. It has three switches. Take each position from the tables of
   its leaflet:
   - **mode:** two channels with detection of shorts across the contacts, monitored start with falling edge.
   - **n = 5** and **t = 0 s:** together a delay of 0 s. The contactors open at once.
2. Its terminal blocks can be pulled off. Write the names of the terminals on each block, and draw a line across block
   and relay.
3. Look for these terminals: A1, A2, S11, S12, S21, S22, S34, 13, 14, 23, 24, 37, 38, 47, 48. The last four belong to
   the two contacts with the delay.

**Right when** you have found every name and set every switch by the leaflet. **If not:** a relay of another make [can
take its place](../../electrical/stop_circuit.md#parts-that-can-take-the-relays-place), but not every one. Part E proves
the switches.

**The small ones**

| Part | Do | Right when |
| --- | --- | --- |
| Second stop button S1 | Open its yellow box and put the new M20 gland into it. Meter at 11 and 12, then at 21 and 22 | Below 0.5 Ω, and OL while the button is pressed. A contact marked 13 and 14 is the wrong type |
| Clamp U2 | Look at its row of small switches once more. The one marked `OTP EN` belongs to a sensor that you do not have | OFF, as on the rig |
| Amplifier U5 | Compare its print with the names in step 18. VDD may be called 3V3, MOSI DIN, MISO DOUT | Every name found |
| Fan | Cut off its plug. Usual colors: yellow +5 V, black 0 V, blue speed, green not used. Compare with the maker's sheet | Four wires with a known name |
| CAN socket X3 | Find out which of its five wires belongs to which contact, and mark them 1 to 5. Cut off 2 and 3 and cover the ends | Below 0.5 Ω each |
| R6, R7, R8 | Measure each one, and put its name on a flag of tape | 98 to 102 kΩ |
| Fourth thermistor | Meter at its two leads | 8 to 13 kΩ between 20 and 30 °C |

### A7. The plugs of the circuit board

The wires do not go into the board itself. They go into plugs, and the plugs into the board. The two pictures show which
wire belongs into which one:

![The right half IO of the board, TR-E-101: plugs J101 to J106 around its edge with the numbers of their wires. J107 and J108 stay empty](images/wiring/board-101-wires.svg)

![The left half SUP of the board, TR-E-102: plugs J201 and J202 with the numbers of their wires](images/wiring/board-102-wires.svg)

1. Write its number on each plug, J101 to J106, J201 and J202. J107 and J108 stay empty: they are for the robot.
2. Each wire sits under a small screw, for a flat blade of 0.4 × 2.5 mm. J102 and J103 hold no wire thinner than 22 AWG
   (supplier's catalog), so a wire of 24 AWG needs its ferrule there. The pins of the jumper wires go in as they are.
3. Hold a plug at its place while you lay a wire. Then take it off, put the wire in, tug, and push the plug on again.
   All but J102 and J103 have two screws of their own that hold them at the board.

**Right when** every plug has its number and sits at its place without force. **If not:** J101 and J102 both have five
poles. Those of J101 are farther apart.

## Part B. Wire the box

Both supplies are unplugged and stay so until part E. The Teensy is in its bag. K3 and K5 sit in their sockets, the
plugs at the circuit board.

U1 comes off its standoffs whenever you solder a wire to it. It gets both screws when its last wire is on, after
step 15.

### Step 01. 48 V main path

> [!WARNING]
> **At the clamp U2, IN and OUT must not be swapped, nor plus and minus.** It may not survive that. Its six terminals
> stand in one row (maker), not around it as in our picture. Go by the print.

![Step 01: the thick red path from fuse F1 through the contactors K1 and K2, the current sensor U1 and the clamp U2 to the block XD1](images/wiring/step-01.svg)

<!-- table: step-01 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 106 | F1: 2 | K1: 1 | 14 AWG red, 250 mm | **stays**; **tube over the whole length** |
| 107 | K1: 2 | K1: 3 | 14 AWG red, 200 mm | **stays** |
| 108 | K1: 4 | K1: 5 | 14 AWG red, 200 mm | **stays** |
| 109 | K1: 6 | K2: 1 | 14 AWG red, 250 mm | K1: 6 also takes 119; K2: 1 also takes 129 |
| 110 | K2: 2 | K2: 3 | 14 AWG red, 200 mm |  |
| 111 | K2: 4 | K2: 5 | 14 AWG red, 200 mm |  |
| 112 | K2: 6 | U1: IP+ | 14 AWG red, 250 mm | U1: solder; K2: 6 also takes 122 |
| 113 | U1: IP- | U2: IN+ | 14 AWG red, 150 mm | U1: solder |
| 115 | U2: OUT+ | XD1: F | 14 AWG red, 200 mm | **stays** |
<!-- end -->

1. **Wire 106 gets a second skin.** Take it out once more, push a 6 mm heat-shrink tube over the whole wire, up to both
   ferrules, shrink it on the table, and put the wire back. Wires 101 and 106 are the only ones in the box that have 48
   V before START. If one of them touches a wire of the 24 V side, nothing in the box ends that
   ([why](../../electrical/boards.md#when-48-v-touch-the-24-v-side)). So lay both apart from all others, and tie no
   other wire to them. In the gap between F1 and K1 only 107 runs beside 106.
2. The way goes through all three contacts of each contactor, one after the other: 1-2, 3-4, 5-6. Three short arcs go
   out sooner than one long one.
3. Solder 112 to IP+ and 113 to IP− of U1. The whole current of the drives runs here, so the solder must fill the holes.
4. K1: 6, K2: 1 and K2: 6 each get a second wire in a later step. Put this one on the left side of the screw.

**Right when** the meter shows less than 0.5 Ω from F1: 2 to U2: IN+ while both contactors are pushed in, and OL as soon
as you let one go. "Pushed in" means: press the small slide in its front with a screwdriver. **If not:** go along the
path from contact to contact. The mistake sits behind the last one that beeps.

### Step 02. 0 V star point and earth

![Step 02: black wires from the blocks XD3 and XD4 and from the clamp to the star point XD0, one green-yellow wire from XD0 to the earth stud PE, and another one from PE to the door](images/wiring/step-02.svg)

<!-- table: step-02 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 104 | PE: b | XD0: 1 | 14 AWG green-yellow, 350 mm | **stays**; PE: ring lug M6 |
| 114 | U2: IN- | XD0: 2 | 14 AWG black, 250 mm | **stays** |
| 116 | U2: OUT- | XD0: 3 | 14 AWG black, 200 mm | **stays** |
| 137 | PE: d | DOOR: stud | 14 AWG green-yellow, 700 mm | **stays**; PE: ring lug M6; DOOR: ring lug M6 |
| 204 | XD3: 1 | XD0: 9 | 14 AWG black, 350 mm | **stays** |
| 406 | XD4: 1 | XD0: 10 | 14 AWG black, 300 mm | **stays** |
<!-- end -->

1. All six are there from the rig. Only wire 104 has lost its place: put its end back into XD0: 1.
2. Wire 104 is the only joint between 0 V and earth. There must be no other one.
3. The big terminals F of XD0 and XD3 stay free. The supplies come there in step 20.

**Right when** the meter shows less than 0.5 Ω from the earth stud PE to XD0, XD3, XD4 and the door. **If not:** a
ferrule in the block sits on the wire's insulation instead of its copper.

### Step 03. Brake resistor and bus capacitor

> [!CAUTION]
> **A capacitor that is connected the wrong way round bursts.** The stripe on its side marks minus. Red goes to the
> other one.

![Step 03: two red wires from the clamp to the brake resistor R2, and the capacitor C1 with its plus at XD1 and its minus at XD0](images/wiring/step-03.svg)

<!-- table: step-03 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 117 | U2: BR1 | R2: 1 | 14 AWG red, 550 mm | **stays**; R2: solder |
| 118 | U2: BR2 | R2: 2 | 14 AWG red, 500 mm | **stays**; R2: solder |
| 127 | XD1: 1 | C1: + | 14 AWG red, 200 mm | C1: ring lug M5 |
| 128 | C1: - | XD0: 7 | 14 AWG black, 300 mm | C1: ring lug M5 |
<!-- end -->

1. Wires 117 and 118 have come along with R2. Lay them to its new place. On the clamp BR1 and BR2 may be marked R+ and
   R−. It does not matter which end of R2 gets which one.
2. Screw the ring lugs of 127 and 128 onto C1 with the two screws M5 × 10 of `SCREWS-LEG`: the capacitor comes without
   any. The washer goes under the head, nothing between lug and terminal. Tighten to 2 N·m, not more (maker).
3. R2 gets hot. No wire may touch it.

**Right when** the meter shows 1.8 to 2.4 Ω between BR1 and BR2, and less than 0.5 Ω from XD1 to plus of C1 and from XD0
to minus of C1. **If not:** a joint at the leads of R2 is loose.

### Step 04. Precharge path

![Step 04: from K1 through two contacts of the relay K5 and the resistor R1 around the contactor K2](images/wiring/step-04.svg)

<!-- table: step-04 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 119 | K1: 6 | K5: 11 | 14 AWG red, 300 mm | K1: 6 also takes 109 |
| 120 | K5: 14 | K5: 21 | 14 AWG red, 100 mm |  |
| 121 | K5: 24 | R1: 1 | 14 AWG red, 600 mm | R1: solder |
| 122 | R1: 2 | K2: 6 | 14 AWG red, 400 mm | R1: solder; K2: 6 also takes 112 |
<!-- end -->

1. After START the capacitors fill through this path first: through two contacts of K5 and through R1, so that the
   current stays small. Then K2 closes.
2. Solder 121 to one end of R1 and 122 to the other. Wire 123 of step 05 goes to the same end as 122: solder both at
   once.

**Right when** the meter shows 20.5 to 24 Ω from K5: 24 to K2: 6, and OL from K1: 6 to R1: 1. **If not:** about 0 Ω
means that 121 and 122 are at the same end of R1. No OL means that a wire sits on a contact of K5 that is closed at
rest: 12 or 22.

### Step 05. Bleeders and the diode against a swapped supply

> [!WARNING]
> **The wrong way round D1 is a short circuit.** Of its four blades the one at the corner with the cut edge is **+**,
> the opposite one **−**.

![Step 05: the resistors R3 and R4 from both sides of the 48 V path to 0 V, and the diode D1 between K2: 1 and 0 V](images/wiring/step-05.svg)

<!-- table: step-05 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 123 | R1: 2 | R3: 1 | 14 AWG red, 100 mm | R1: solder; R3: solder |
| 124 | R3: 2 | R4: 2 | 16 AWG black, 200 mm | R3: solder; R4: solder |
| 125 | R4: 2 | XD0: 8 | 16 AWG black, 450 mm | R4: solder |
| 126 | XD1: 4 | R4: 1 | 14 AWG red, 650 mm | R4: solder |
| 129 | K2: 1 | D1: + | 14 AWG red, 500 mm | D1: blade receptacle 6.3 mm; K2: 1 also takes 109 |
| 130 | D1: - | XD0: 4 | 14 AWG black, 500 mm | **stays**; D1: blade receptacle 6.3 mm |
<!-- end -->

1. R3 and R4 empty the capacitors when the power is off. D1 takes the current when somebody swaps plus and minus of the
   supply.
2. **On the rig D1 hung in front of K1, with wire 704. That one does not come back. The new wire 129 goes to K2: 1,**
   behind the first contactor. So nothing but wires 101 and 106 has 48 V before START.
3. The two blades of D1 marked **~** stay empty. Shrink a tube over each.

**Right when** rows C7, C8, C14 and C15 of [the table in part D](#part-d-tests-without-power) are right. Do them now.
**If not:** the last column there says where to look.

### Step 06. The output to the leg

![Step 06: from XD1 through fuse F2 to plus of the socket X1, and from XD0 to its minus, both through gland F](images/wiring/step-06.svg)

<!-- table: step-06 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 131 | XD1: 2 | F2: 1 | 14 AWG red, 150 mm |  |
| 133 | F2: 2 | X1: + | 14 AWG red, 600 mm | X1: solder |
| 134 | XD0: 6 | X1: - | 14 AWG black, 600 mm | X1: solder |
<!-- end -->

1. **Push both wires through gland F before you solder.** The socket does not fit through it.
2. Take the socket with the hidden contacts, `XT60-F`. It will have 48 V, so nobody may be able to touch its contacts.
   Plus and minus are molded into the plastic. Slide a tube over each wire, solder red to plus and black to minus, and
   shrink the tubes over the contacts.
3. **A gland does not hold two loose wires.** Shrink 50 mm of tube around both where the gland grips them, a second one
   over it if they are still too thin, and tighten it.
4. Close the socket with its cap.

**Right when** the meter shows less than 0.5 Ω from XD1 to plus and from XD0 to minus of the socket, and nothing moves
in the gland when you pull. **If not:** is a fuse in F2?

### Step 07. 24 V

![Step 07: yellow wires from the fuse F4 and the block XD2 to the stop relay KS, the converter U4 and the left half of the circuit board, blue and black ones back to XD3](images/wiring/step-07.svg)

<!-- table: step-07 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 203 | F4: 2 | XD2: F | 20 AWG yellow, 200 mm | **stays**, was 720 |
| 205 | XD2: 1 | KS: A1 | 18 AWG yellow, 300 mm |  |
| 206 | XD3: 2 | KS: A2 | 20 AWG blue, 400 mm |  |
| 207 | XD2: 2 | U4: +Vin | 18 AWG yellow, 200 mm |  |
| 208 | XD3: 3 | U4: -Vin | 20 AWG blue, 250 mm |  |
| 209 | XD2: 3 | SUP: 24V | 18 AWG yellow, 350 mm |  |
| 426 | XD3: 7 | SUP: 0V2 | 16 AWG black, 300 mm |  |
<!-- end -->

1. Wire 203 is there from the rig, as number 720.
2. **Wires 209 and 426 are thick on purpose.** If 48 V ever touch the 24 V side, the board joins 24 V with 0 V, and up
   to 20 A run through these two.
3. Each half of the board has two terminals for 0 V, `0V` and `0V2`. Both must be connected. With one of them missing, a
   single broken wire could keep a relay on.

**Right when** the meter shows less than 0.5 Ω from F4: 2 to KS: A1, to +Vin of U4 and to `24V` of plug J201, and from
XD3 to KS: A2, to −Vin of U4 and to `0V2` of J201. **If not:** look for a wire that sits one terminal beside its own.

### Step 08. 5 V and 0 V of the logic

![Step 08: orange wires from the converter U4 through the lever connector XV to both halves of the circuit board, black ones back to XD4](images/wiring/step-08.svg)

<!-- table: step-08 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 401 | U4: +Vout | XV: 1 | 24 AWG orange, 250 mm | XV: bare, 11 mm |
| 402 | XV: 2 | IO: 5V | 24 AWG orange, 250 mm | XV: bare, 11 mm |
| 403 | XV: 3 | SUP: 5V | 24 AWG orange, 200 mm | XV: bare, 11 mm |
| 405 | U4: -Vout | XD4: F | 20 AWG black, 350 mm |  |
| 407 | XD4: 2 | IO: 0V | 20 AWG black, 350 mm |  |
| 408 | XD4: 3 | SUP: 0V | 16 AWG black, 250 mm |  |
| 427 | XD4: 12 | IO: 0V2 | 20 AWG black, 250 mm |  |
<!-- end -->

1. XV is a lever connector: no ferrule. Open the lever, push 11 mm of bare wire in until it stops, close the lever, and
   tug.

**Right when** the meter shows less than 0.5 Ω from XD0 to `0V` and `0V2` of J101 and J201, and from XV to `5V` of both.
**If not:** `0V2` of J201 belongs to step 07, all others to this one.

### Step 09. Relay K3 and coil line A

![Step 09: from the board through the thermal switch TH1 to the coil of K3, and from XD2 through a contact of K3 and one of KS to the coil of K1](images/wiring/step-09.svg)

<!-- table: step-09 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 210 | SUP: K3+ | TH1: 1 | 18 AWG yellow, 350 mm | TH1: blade receptacle 6.3 mm |
| 211 | TH1: 2 | K3: A1 | 18 AWG yellow, 250 mm | TH1: blade receptacle 6.3 mm |
| 212 | K3: A2 | XD3: 4 | 20 AWG blue, 350 mm |  |
| 213 | XD2: 4 | K3: 31 | 18 AWG yellow, 250 mm |  |
| 214 | K3: 34 | KS: 37 | 18 AWG yellow, 250 mm |  |
| 215 | KS: 38 | K1: A1 | 18 AWG yellow, 350 mm |  |
| 216 | K1: A2 | XD3: 5 | 20 AWG blue, 350 mm | K1: ferrule 1 mm², the bare end folded double |
<!-- end -->

1. **Wire 215 must never reach K1: 1,** where 48 V stand before START. Hold it with a cable tie 20 mm before the
   contactor, at a tie mount or at wire 216. Then it stays away even when it slips out of K1: A1. Do the same with every
   other thin wire that ends at the top of K1: 316 in step 12 and 322 in step 13. Beside F1 lay 215 flat on the mounting
   plate and tie it down there. Wire 101 will pass over it.
2. On many contactors the terminal A2 exists twice, above and below. They are the same. Use the one that lies better.
3. TH1 gets blade receptacles. Push them on while you hold the switch, so that it does not turn on the plate.

**Right when** the meter shows 85 to 130 Ω from K1: A1 to A2, and 120 to 160 Ω from `K3+` of plug J201 to K3: A2. **If
not:** 500 to 700 Ω means that the relay in this socket is the one for 24 V. Swap K3 and K5.

### Step 10. Coil line B

![Step 10: from XD2 through a contact of K3 and one of KS to the relay K5 and the contactor K2, and the way back through the board](images/wiring/step-10.svg)

<!-- table: step-10 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 217 | XD2: 5 | K3: 41 | 18 AWG yellow, 250 mm |  |
| 218 | K3: 44 | KS: 47 | 18 AWG yellow, 250 mm |  |
| 219 | KS: 48 | K5: 31 | 18 AWG yellow, 500 mm | K5: 31 also takes 227 |
| 227 | K5: 31 | KS: 23 | 18 AWG yellow, 500 mm | K5: 31 also takes 219 |
| 228 | KS: 24 | K5: 34 | 18 AWG yellow, 500 mm | K5: 34 also takes 229 |
| 229 | K5: 34 | K2: A1 | 18 AWG yellow, 200 mm | K5: 34 also takes 228; K2: A1 also takes 220 |
| 220 | K2: A1 | K5: A1 | 18 AWG yellow, 250 mm | K2: A1 also takes 229 |
| 221 | K5: A2 | XD3: 6 | 20 AWG blue, 250 mm |  |
| 222 | K2: A2 | SUP: K2- | 20 AWG blue, 500 mm | K2: ferrule 1 mm², the bare end folded double |
<!-- end -->

1. This line holds itself. START closes KS 23-24, K5 pulls in, and from then on its own contact 31-34 keeps K5 and K2
   on. Once K5 has let go, the line stays dead until the next START.
2. Three terminals take two wires each: K5: 31, K5: 34 and K2: A1.

**Right when** the meter shows 85 to 130 Ω from K2: A1 to A2, 500 to 700 Ω from K5: A1 to A2, less than 0.5 Ω from KS:
48 to KS: 23 and K5: 31, and less than 0.5 Ω from KS: 24 to K5: 34, K2: A1 and K5: A1. **If not:** wires 219 and 228 are
swapped, or 227 and 228.

### Step 11. The two channels of the stop circuit

![Step 11: the brown channel and the grey channel, each from the stop relay KS over the terminals XS and a contact of K3 back to KS](images/wiring/step-11.svg)

<!-- table: step-11 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 301 | KS: S11 | XS: 1 | 24 AWG brown, 450 mm |  |
| 306 | XS: 3 | K3: 11 | 24 AWG brown, 400 mm |  |
| 307 | K3: 14 | KS: S12 | 24 AWG brown, 150 mm | K3: 14 also takes 315 |
| 308 | KS: S21 | XS: 4 | 24 AWG grey, 450 mm |  |
| 313 | XS: 6 | K3: 21 | 24 AWG grey, 400 mm |  |
| 314 | K3: 24 | KS: S22 | 24 AWG grey, 150 mm |  |
<!-- end -->

1. Brown is channel 1, grey is channel 2. They must not be swapped or joined anywhere. The stop relay notices a joint
   and refuses to start.

**Right when** every wire shows less than 0.5 Ω, and the meter shows OL between XS: 1 and XS: 4 and between XS: 3 and
XS: 6. **If not:** a grey end sits in the place of a brown one.

### Step 12. START and the feedback loop

![Step 12: from K3: 14 through START and the contacts 21-22 of K1 and K2 and 41-42 of K5 to S34 of the stop relay](images/wiring/step-12.svg)

<!-- table: step-12 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 315 | K3: 14 | S2: 3 | 24 AWG brown, 500 mm | K3: 14 also takes 307 |
| 316 | S2: 4 | K1: 21 | 18 AWG yellow, 350 mm |  |
| 317 | K1: 22 | K2: 21 | 18 AWG yellow, 250 mm |  |
| 318 | K2: 22 | K5: 41 | 18 AWG yellow, 250 mm |  |
| 319 | K5: 42 | KS: S34 | 18 AWG yellow, 400 mm |  |
<!-- end -->

1. This line runs through 21-22 of both contactors and 41-42 of K5. If one of them is stuck, START does nothing. Use
   exactly these contacts.
2. Hold 316 with a cable tie 20 mm before K1.
3. Wire 315 shares the terminal K3: 14 with wire 307. It goes down between K1 and K2, not between F1 and K1.

**Right when** the meter shows less than 1 Ω from K3: 14 to KS: S34 while somebody holds START, and OL when you push K1
or K2 in at the same time. **If not:** a wire sits on 13-14 instead of 21-22.

### Step 13. Stop request, contactor feedback, heartbeat and permit

> [!WARNING]
> **Wires 321 and 324 carry 24 V. They belong to `STOP` and `FB` of plug J101, never to another terminal of the board.**

![Step 13: from XD2 over KS: 13-14 to STOP, from XD2 over the contacts 13-14 of K1 and K2 to FB, and two short green wires between the halves of the board](images/wiring/step-13.svg)

<!-- table: step-13 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 320 | XD2: 7 | KS: 13 | 18 AWG yellow, 300 mm |  |
| 321 | KS: 14 | IO: STOP | 18 AWG yellow, 500 mm |  |
| 322 | XD2: 8 | K1: 13 | 18 AWG yellow, 400 mm |  |
| 323 | K1: 14 | K2: 13 | 18 AWG yellow, 250 mm |  |
| 324 | K2: 14 | IO: FB | 18 AWG yellow, 500 mm |  |
| 410 | IO: HB | SUP: HB | 20 AWG green, 100 mm |  |
| 411 | IO: PERMIT | SUP: PERMIT | 20 AWG green, 150 mm |  |
<!-- end -->

1. Swapped with each other, 321 and 324 break nothing, but the Teensy then mixes up a stop with an open contactor. Later
   no test with power shows it. The measurement below does.
2. Hold 322 with a cable tie of its own, 20 mm before K1, **not tied to 316.** The two end side by side. If 322 touches
   the terminal of 316 and lets go again, the stop relay takes that for START (calculated).
3. Wires 410 and 411 are short bridges from plug J105 to plug J202.

**Right when** the meter shows less than 0.5 Ω from KS: 14 to `STOP` and from K2: 14 to `FB`. **If not:** swap the two.

### Step 14. Lamps and fan

![Step 14: both lamps with their common 24 V from XD2 and their own wires to the board, and the fan with 5 V, 0 V and its speed wire](images/wiring/step-14.svg)

<!-- table: step-14 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 223 | XD2: 6 | H1: X1 | 18 AWG yellow, 600 mm | H1: X1 also takes 224 |
| 224 | H1: X1 | H2: X1 | 18 AWG yellow, 300 mm | H1: X1 also takes 223 |
| 225 | H1: X2 | IO: LAMP_R | 18 AWG yellow, 1000 mm |  |
| 226 | H2: X2 | IO: LAMP_G | 18 AWG yellow, 950 mm |  |
| 404 | XV: 4 | FAN1: + | 24 AWG orange, 650 mm | XV: bare, 11 mm; FAN1: splice |
| 409 | XD4: 4 | FAN1: - | 20 AWG black, 750 mm | FAN1: splice |
| 412 | IO: FAN | FAN1: PWM | 20 AWG green, 750 mm | FAN1: splice |
<!-- end -->

1. If your lamps have a plus and a minus, X1 is plus.
2. Slide a tube over each wire of the fan, solder it to its wire, and shrink. The green one stays open: cut it short and
   cover it.
3. Tie the wires so that none can reach the blades.

**Right when** every wire shows less than 0.5 Ω, and the fan turns freely when you blow at it. **If not:** go along the
wires once more. Section E1 tests the lamps.

### Step 15. Current sensor

![Step 15: three thin wires from the current sensor U1 to plug J102 of the board](images/wiring/step-15.svg)

<!-- table: step-15 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 421 | IO: 3V3_CUR | U1: VCC | 24 AWG white, 600 mm | U1: solder |
| 422 | IO: 0V_CUR | U1: GND | 24 AWG black, 600 mm | U1: solder |
| 423 | U1: OUT | IO: IBUS | 24 AWG green, 550 mm | U1: solder |
<!-- end -->

1. Solder the three wires, then screw U1 onto both standoffs.
2. If your module has a pin FAULT, it stays empty.

**Right when** nothing beeps between VCC, GND and OUT of U1. A short beep while a capacitor fills is right. **If not:**
a bridge of solder joins two pins.

### Step 16. CAN and USB

![Step 16: the CAN socket X3 at plug J104 and at XD4, the USB isolator between the Teensy's place and the computer](images/wiring/step-16.svg)

<!-- table: step-16 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 418 | IO: CAN0_H | X3: 4 | C11, black, 300 mm | X3: own wire |
| 419 | IO: CAN0_L | X3: 5 | C11, grey, 300 mm | X3: own wire |
| 420 | XD4: 10 | X3: 1 | C11, brown, 450 mm | X3: own wire |
| 424 | IO: USB | U6: device | USB cable, 300 mm | IO: plug; U6: plug |
| 425 | U6: host | PC: USB | USB cable, 2000 mm | **stays**; U6: plug; PC: plug |
<!-- end -->

1. Wires 418, 419 and 420 are the socket's own ones, with the numbers that you have written on them in A6. Twist 418 and
   419 with each other up to 20 mm before the plug.
2. Cable 425 is there from the rig and lies in the grommet J. Plug it into the isolator, but not into the computer yet.
   Cable 424 is the short one of the rig. Its free end waits beside the board for the Teensy.

**Right when** the meter shows 118 to 140 Ω between contacts 4 and 5 of the CAN socket. That is the resistor on the
board. **If not:** OL means that switch 0 of S101 is off, or that plug J104 is out.

### Step 17. Voltage sense wires and the voltmeter BUS LIVE

> [!WARNING]
> **Each of these resistors sits right at its 48 V terminal, with its own leg in it.** Behind the resistor the thin wire
> is harmless. Without it the wire burns, and the board with it.

![Step 17: the resistors R6 and R7 at XD1 and R8 at the diode D1, each with a thin green wire to the board, and the voltmeter in the door](images/wiring/step-17.svg)

<!-- table: step-17 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 431 | XD1: 6 | R6: 1 | leg of R6 | **stays**; tube over the bare leg |
| 432 | R6: 2 | IO: VBUS | 24 AWG green, 450 mm | R6: solder |
| 433 | XD1: 7 | R7: 1 | leg of R7 | tube over the bare leg |
| 434 | R7: 2 | SUP: VBUS | 24 AWG green, 450 mm | R7: solder |
| 435 | D1: + | R8: 1 | leg of R8 | tube over the bare leg |
| 436 | R8: 2 | SUP: VSUP | 24 AWG green, 350 mm | R8: solder |
| 138 | XD1: 5 | H3: + | 14 AWG red, 1200 mm | **stays**, was 702 |
| 139 | XD0: 5 | H3: - | 14 AWG black, 1200 mm | **stays**, was 703 |
<!-- end -->

1. R6 is there from the rig. Solder wire 432 to its free leg.
2. R7: cut one leg to 12 mm, push thin tube over what stays bare, and put it into XD1: 7. Solder the wire to the other
   leg. One tube goes over all bare metal.
3. R8 is soldered to the foot of the plus blade of D1, so low that the receptacle of wire 129 still slides on.
4. The two wires of the voltmeter are there, as 702 and 703 on the rig. Put them back into XD1: 5 and XD0: 5. Write
   **BUS LIVE** beside the voltmeter on the door.
5. **Tie 138 and 139 down flat along the upper and the left edge of the mounting plate, away from gland A.** There wire
   101 will pass over them, with 48 V before START. If it ever touched 138, the 48 V would go around both contactors,
   and no red button could cut them.

**Right when** row C54 of [the table in part D](#part-d-tests-without-power) is right. Do it now. **If not:** the
resistor has another value, or a joint is cold.

### Step 18. Load-cell amplifier and thermistor terminals

![Step 18: the amplifier U5 with its jumper wires to plug J103, to the lever connectors XA and XG and to the terminals XM, and four green wires from XM to the board](images/wiring/step-18.svg)

<!-- table: step-18 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 441 | IO: 3V3_ADC | XA: 1 | 20 AWG white, 300 mm | XA: bare, 11 mm |
| 448 | XA: 2 | U5: DVDD | jumper wire C25, 300 mm | **stays**, was 792; XA: its own pin; U5: socket |
| 449 | XA: 3 | U5: AVDD | jumper wire C25, 300 mm | **stays**, was 793; XA: its own pin; U5: socket |
| 455 | XA: 4 | XM: 5 | 20 AWG white, 200 mm | **stays**, was 794; XA: bare, 11 mm |
| 442 | IO: 0V_ADC | XG: 1 | 20 AWG black, 250 mm | XG: bare, 11 mm |
| 450 | XG: 2 | U5: DGND | jumper wire C25, 300 mm | XG: its own pin; U5: socket |
| 459 | XG: 3 | U5: AGND | jumper wire C25, 300 mm | XG: its own pin; U5: socket |
| 460 | XG: 4 | U5: CLK | jumper wire C25, 300 mm | XG: its own pin; U5: socket |
| 456 | XG: 5 | XM: 6 | 20 AWG black, 200 mm | XG: bare, 11 mm |
| 443 | IO: CS | U5: CS | jumper wire C25, 300 mm | IO: its own pin; U5: socket |
| 444 | IO: MOSI | U5: MOSI | jumper wire C25, 300 mm | IO: its own pin; U5: socket |
| 445 | IO: MISO | U5: MISO | jumper wire C25, 300 mm | IO: its own pin; U5: socket |
| 446 | IO: SCK | U5: SCLK | jumper wire C25, 300 mm | IO: its own pin; U5: socket |
| 447 | IO: DRDY | U5: DRDY | jumper wire C25, 300 mm | IO: its own pin; U5: socket |
| 457 | U5: AIN0 | XM: 7 | jumper wire C25, 300 mm | **stays**, was 803; U5: socket; XM: its own pin |
| 458 | U5: AIN1 | XM: 8 | jumper wire C25, 300 mm | **stays**, was 804; U5: socket; XM: its own pin |
| 451 | IO: T1 | XM: 1 | 20 AWG green, 400 mm |  |
| 452 | IO: T2 | XM: 2 | 20 AWG green, 400 mm |  |
| 453 | IO: T3 | XM: 3 | 20 AWG green, 400 mm |  |
| 454 | IO: T4 | XM: 4 | 20 AWG green, 400 mm |  |
<!-- end -->

1. Jumper wires have any color. Go by the names on both sides.
2. The lever connector XA joins the ends that need 3.3 V, the new one, XG, those that need 0 V. The pin of a jumper wire
   is short. Look through the plastic whether it reaches under the clamp, and tug.
3. Keep 455 to 458 together and away from the red and black wires. They carry a few thousandths of a volt.

**Right when** the meter shows less than 0.5 Ω from `3V3_ADC` of plug J103 to DVDD and AVDD of U5 and to XM: 5, and from
`0V_ADC` to DGND, AGND and CLK of U5 and to XM: 6. **If not:** a pin has slipped out of XA or XG.

## Part C. Cables into the box

### The place of the box

**As long as the frame of the motor rig stands,** the box stands beside it, on the side where it stood before, now on
its two wooden feet. Clamp one of them to the table.

**Its last place is beside the stand of the leg.** [Step 7 of the stand's
page](../../cad/stand/BUILD.md#step-7-table-box-buttons-tape-earth) defines it, and the lengths of the cables are made
for it:

- the box on the toe side of the stand's board, 150 mm away from it, its door toward the guard side, its feet flush with
  the edge of the table and one of them clamped,
- both supplies on the toe side of the box, less than 1 m away, both mains plugs in the power strip with a switch, and
  the strip beside the computer,
- the first red button beside the computer, where you reach it without getting up, the second one on the other side of
  the leg, outside the tape,
- 400 mm free in front of the box, because its door opens downward.

**For each cable:** push it through its gland, take off 200 mm of the outer sheath, and tighten the gland on the sheath,
not on the cores. The supply lead and the leads of the thermistors are loose wires: shrink 50 mm of tube around them
where the gland grips, as in step 06. Tie every cable to a foot of the box. Then a pull cannot tip it. Tug at each one.
It must not move.

<!-- table: cables -->
| Cable | What it is | Made from |
| --- | --- | --- |
| C01 | Supply lead | three 14 AWG silicone wires, tied together |
| C02 | Cable of the 24 V adapter | the adapter's own cable, its small plug cut off. Measure which wire is plus. Mark plus yellow and minus blue |
| C03 | Cable of the first stop button | 4 cores of 0.75 mm² or 18 AWG, 3 m. If yours have other colors, write them beside ours |
| C04 | Cable of the second stop button | the same as C03 |
| C05 | USB cables | A to Micro-B, 0.3 m, inside the box, and an extension from the isolator to the computer |
| C09 | Load-cell cable | comes with the load cell. These colors are usual, not certain |
| C10 | Thermistor leads | the sensors' own leads, 2 m |
| C11 | The CAN socket's own wires | the socket comes with five wires, 0.5 m long. Usual colors: 1 brown, 2 white, 3 blue, 4 black, 5 grey. Not verified: measure |
| C23 | Leg harness | silicone wires in a braided sleeve, the CAN pair twisted |
| C24 | Leg CAN lead | bought cable with a molded M12 plug, cut to 1.85 m |
| C25 | Jumper wires | bought: a socket at one end, a pin at the other. Any color does, these come from the ribbon |
<!-- end -->

### Step 19. The two stop buttons

![Step 19: the brown channel and the grey channel run from the terminals XS through the first and then the second stop button](images/wiring/step-19.svg)

<!-- table: step-19 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 302 | XS: 1 | S0: 11 | C03, brown, 3000 mm | **stays** |
| 303 | S0: 12 | XS: 2 | C03, blue, 3000 mm | **stays** |
| 309 | XS: 4 | S0: 21 | C03, black, 3000 mm | **stays** |
| 310 | S0: 22 | XS: 5 | C03, grey, 3000 mm | **stays** |
| 304 | XS: 2 | S1: 11 | C04, brown, 3000 mm |  |
| 305 | S1: 12 | XS: 3 | C04, blue, 3000 mm |  |
| 311 | XS: 5 | S1: 21 | C04, black, 3000 mm |  |
| 312 | S1: 22 | XS: 6 | C04, grey, 3000 mm |  |
<!-- end -->

1. The cable of the first button is there. Put its cores back into XS: 1, 2, 4 and 5.
2. The cable of the second one goes through the new gland L, and at the other end through the gland in the yellow box.
   At XS: 2 and XS: 5 the cables of both buttons meet.
3. If the cores have numbers instead of colors: 1 is brown, 2 blue, 3 black, 4 grey. A cable with a green-yellow core
   does not belong here. That color is for earth only.

**Right when** the meter shows less than 1 Ω from XS: 1 to XS: 3 and from XS: 4 to XS: 6, and OL on both while you press
either of the two buttons. **If not:** a contact marked 13-14 closes when you press. It is the wrong one.

### Step 20. Supplies and earth

> [!CAUTION]
> **Both mains plugs are out, and wires 101 and 102 do not go to the 48 V supply before section E3.** Tape over their
> bare ends.

![Step 20: the supply lead with red, black and green-yellow, the two wires of the 24 V adapter, and the earth wire to the frame](images/wiring/step-20.svg)

<!-- table: step-20 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 101 | PS1: + | F1: 1 | 14 AWG red, 1500 mm | **stays**; **tube from its gland to F1**; PS1: to fit the supply |
| 102 | PS1: - | XD0: F | 14 AWG black, 1500 mm | **stays**; PS1: to fit the supply |
| 103 | PS1: EARTH | PE: a | 14 AWG green-yellow, 1500 mm | **stays**; PS1: to fit the supply; PE: ring lug M6 |
| 201 | PS2: + | F4: 1 | C02, yellow, 1200 mm | **stays**; PS2: own cable |
| 202 | PS2: - | XD3: F | C02, blue, 1200 mm | **stays**; PS2: own cable |
| 105 | PE: c | FRAME: stud | 14 AWG green-yellow, 2500 mm | **stays**; PE: ring lug M6; FRAME: ring lug M6 |
<!-- end -->

1. **Wire 101 gets its second skin** before it goes into F1: 1. Push a 6 mm heat-shrink tube over it, from gland A up to
   the ferrule, and shrink it. Nothing is tied to it. Below it lie 215, 138 and 139, flat on the plate: **between them
   and 101 there are at least 20 mm of air.**
2. The adapter's two wires go back: yellow into F4: 1, blue into XD3: F.
3. Wire 105 goes to the frame. **At the rig** its lug goes back to the screw where it was. **At the leg's stand** it
   gets a ring lug M6 and joins the short wire of the carriage, on the post at the toe side 300 mm over the board. There
   the skin of the profile must be filed bright. A toothed washer goes under both lugs and one on top, screw M6 × 12, 6
   N·m.
4. If the 48 V supply has a metal bridge between its minus and its earth terminal, take it off. 0 V meets earth in the
   box already.

**Right when** the meter shows less than 0.5 Ω from the PE stud to the frame. At the stand measure more places: the
other post, both rails, the bars of the carriage and the leg's spine, each on a scratched spot. **If not:** the skin of
an aluminium profile does not conduct. Put a toothed washer under the head of one screw of that part, or lead a wire
there. [The stand's page](../../cad/stand/README.md#earth) says which parts may stay without earth.

### Step 21. Load cell and thermistors

![Step 21: the four cores and the shield of the load cell and the leads of four thermistors at the terminals XM and XD4](images/wiring/step-21.svg)

<!-- table: step-21 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 471 | XM: 5 | BT1: E+ | C09, red, 2000 mm | **stays**; BT1: own cable |
| 472 | XM: 6 | BT1: E- | C09, black, 2000 mm | **stays**; BT1: own cable |
| 473 | XM: 7 | BT1: S+ | C09, green, 2000 mm | **stays**; BT1: own cable |
| 474 | XM: 8 | BT1: S- | C09, white, 2000 mm | **stays**; BT1: own cable |
| 475 | XD4: 9 | BT1: SH | C09, grey, 2000 mm | **stays**; BT1: own cable |
| 461 | XM: 1 | RT1: 1 | C10, green, 2000 mm | **stays**; RT1: own lead |
| 462 | XD4: 5 | RT1: 2 | C10, grey, 2000 mm | **stays**; RT1: own lead |
| 463 | XM: 2 | RT2: 1 | C10, green, 2000 mm | **stays**; RT2: own lead |
| 464 | XD4: 6 | RT2: 2 | C10, grey, 2000 mm | **stays**; RT2: own lead |
| 465 | XM: 3 | RT3: 1 | C10, green, 2000 mm | **stays**; RT3: own lead |
| 466 | XD4: 7 | RT3: 2 | C10, grey, 2000 mm | **stays**; RT3: own lead |
| 467 | XM: 4 | RT4: 1 | C10, green, 2000 mm | RT4: own lead |
| 468 | XD4: 8 | RT4: 2 | C10, grey, 2000 mm | RT4: own lead |
<!-- end -->

1. **Load cell:** take the colors from its own sheet. In the table stand the usual ones. E+ and E− feed it, S+ and S−
   bring its signal back. If the load cell is not there yet, XM: 5 to 8 stay empty, and everything else works.
2. **Thermistors:** 1 goes to the roll drive, 2 to the pitch drive, 3 to the flexion drive, each under the head of a
   small screw M3 that is there for it ([where they sit](../../cad/leg/ASSEMBLY.md#step-20-lay-the-harness)). Put a
   washer M3 on the ring, because its hole is made for M4.
   The ring does not go between drive and plate. As long as there is no leg, let them hang free. Number 4 always hangs
   free in the air, 200 mm beside the leg.

**Right when** the meter shows 8 to 13 kΩ from XM: 1, 2, 3 and 4 to XD4 at 20 to 30 °C, nearly the same four times when
all are equally warm. **If not:** OL means a broken lead, or one that sits on its insulation in the terminal.

## Part D. Tests without power

Nothing has power, and the Teensy is still in its bag. This is the part that finds mistakes for free.

**First with eyes and fingers:**

1. Tug at every wire once more.
2. These wires have a double, so that one loose end does no harm. That is also why no measurement notices when one of
   them is missing. See that each is there, and tug twice at both of its ends:

<!-- table: doubles -->
| Wire | From | To | Type |
| --- | --- | --- | --- |
| 114 | U2: IN- | XD0: 2 | 14 AWG black |
| 116 | U2: OUT- | XD0: 3 | 14 AWG black |
| 204 | XD3: 1 | XD0: 9 | 14 AWG black |
| 406 | XD4: 1 | XD0: 10 | 14 AWG black |
| 407 | XD4: 2 | IO: 0V | 20 AWG black |
| 408 | XD4: 3 | SUP: 0V | 16 AWG black |
| 426 | XD3: 7 | SUP: 0V2 | 16 AWG black |
| 427 | XD4: 12 | IO: 0V2 | 20 AWG black |
<!-- end -->

3. Take a flashlight and look at K1 between 1 and A1 and between 5 and 13, at K2, and at all plugs of the circuit board.
   No strand may stick out of a ferrule.
4. Read the fuses: 15 A and 80 V on those in F1 and F2, 3 A on the one in F4. Read the relays: 12 V in the socket of K3,
   24 V in that of K5.
5. Nothing metallic lies in the box: no strand, no chip, no screw.

**Then with the meter.** Do every row, in this order, and write down what you read.

1. Both mains plugs are out. The cap is on the socket for the leg, nothing is plugged into the CAN socket, the USB cable
   is not in the computer. Both red buttons are turned back. Fuses, relays and all plugs of the circuit board are in.
2. **Pull the terminal blocks off the stop relay KS,** with the wires in them. Measure on the bare metal of the blocks:
   on their screws, or inside the openings that face the relay. Otherwise you measure the electronics of the relay too,
   and many rows look wrong.
3. Hold the two probes together. The meter shows its own error, 0.1 to 0.3 Ω. Take it off every small value.
4. **Each row starts from the normal state:** both red buttons turned back, START and the contactors let go, everything
   back in its place that the row before took out. Only where a row says "still" it goes on from the row before.
5. "Push K1 in" means: press the small slide in its front with a screwdriver. Clip one probe on, then you have a hand
   free.
6. **Do not use an insulation tester.** Its high voltage destroys the electronics.

<!-- table: cold-box -->
| Test | One probe on | Other probe on, one after the other | Right | If not, look at |
| --- | --- | --- | --- | --- |
| C1 | **PS1: EARTH is still the loose end of wire 103.**<br>PE: a | DOOR: stud, FRAME: stud, PS1: EARTH | below 0.5 Ω | wires 103, 105, 137, toothed washers |
| C2 | PE stud | bare spots of the mounting plate, of each wall and of TR-E-103 | below 0.5 Ω | toothed washers, paint under them |
| C3 | **Take wire 104 off the PE stud. Put it back after the test.**<br>XD0: F | PE: a | OL or above 100 kΩ | a 0 V wire touches metal, or an insulating washer is missing |
| C4 | XD0: F | PE: a, XD3: F, XD4: F, U2: IN-, U2: OUT-, C1: -, D1: -, X1: -, H3: - | below 0.5 Ω | wire 104 is not back on its stud. Then steps 02, 03, 05, 06, 17 |
| C5 | XD0: F | IO: 0V, SUP: 0V, U1: GND, U5: DGND, U5: AGND, U5: CLK, XM: 6, X3: 1 | below 0.5 Ω | steps 07, 08, 15, 16, 18 |
| C6 | F1: 1 | K1: 1 | below 0.5 Ω | step 01, fuse F1 |
| C7 | **Red probe on K2.**<br>K2: 1 | XD0: F | OL or above 50 kΩ | D1 the wrong way round |
| C8 | **Set the meter to diode test.**<br>XD0: F, red probe | K2: 1, black probe | 0.8 to 1.3 V | D1, wires 129, 130 |
| C9 | K1: 1 | K1: 6 | OL or above 1 MΩ | K1 is stuck, or wires 106 to 109 |
| C10 | K2: 1 | K2: 6 | OL or above 50 kΩ | K2 is stuck, or wires 109 to 112, 119 to 122 |
| C11 | **Push K1 in with a screwdriver, at the small slide in its front.**<br>F1: 1 | U2: IN+, XD1: F | OL or above 50 kΩ | a wire goes around K2: steps 01, 03, 04 |
| C12 | **Let K1 go. Push K2 in.**<br>F1: 1 | U2: IN+, XD1: F | OL or above 50 kΩ | a wire goes around K1: steps 01, 03, 04 |
| C13 | **K2 still pushed in. Red probe on XD1. Wait until the number stands still.**<br>XD1: F | U2: IN+ | 1.3 to 2.3 kΩ | a wire goes around the clamp, which then never burns anything: steps 01, 03 |
| C14 | **Red probe on U2. Wait until the number stands still.**<br>U2: IN+ | XD0: F | 450 Ω to 1.1 kΩ | R3, steps 01, 05 |
| C15 | **Red probe on XD1. The number must climb for half a minute, while C1 fills.**<br>XD1: F | XD0: F | 900 Ω to 1.1 kΩ | C1 or the clamp the wrong way round, R4. No climbing: wires 127, 128 |
| C16 | XD1: F | U2: OUT+, X1: +, H3: + | below 0.5 Ω | wire 115, steps 06 and 17, fuse F2 |
| C17 | **Take F1, F2 and F4 out.**<br>XD1: F | X1: + | OL or above 1 MΩ | a wire goes around F2 |
| C18 | **All three fuses still out.**<br>F1: 1 | K1: 1 | OL or above 1 MΩ | a wire goes around F1 |
| C19 | **All three fuses still out. Put them back after this test.**<br>F4: 1 | XD2: F | OL or above 900 Ω | a wire goes around F4 |
| C20 | U2: BR1 | U2: BR2 | 1.8 to 2.4 Ω | R2, step 03 |
| C21 | K5: 24 | K2: 6 | 20.5 to 24 Ω | R1, step 04 |
| C22 | K1: A1 | K1: A2 | 85 to 130 Ω | wires 215, 216 |
| C23 | K2: A1 | K2: A2 | 85 to 130 Ω | wires 220, 222, 229 |
| C24 | K5: A1 | K5: A2 | 500 to 700 Ω | K5 sits in its socket, wires 220, 221 |
| C25 | SUP: K3+ | K3: A2 | 120 to 160 Ω | K3 (12 V type) in its socket, TH1, wires 210, 211 |
| C26 | XS: 1 | XS: 3 | below 1 Ω | step 19. Both stop buttons must be released |
| C27 | XS: 4 | XS: 6 | below 1 Ω | step 19 |
| C28 | **Press the first stop button.**<br>XS: 1 | XS: 3 | OL or above 1 MΩ | S0: contact 11-12, wires 302, 303 |
| C29 | **Press the first stop button.**<br>XS: 4 | XS: 6 | OL or above 1 MΩ | S0: contact 21-22, wires 309, 310 |
| C30 | **Release it. Press the second stop button.**<br>XS: 1 | XS: 3 | OL or above 1 MΩ | S1: contact 11-12, wires 304, 305 |
| C31 | **The second one still pressed.**<br>XS: 4 | XS: 6 | OL or above 1 MΩ | S1: contact 21-22, wires 311, 312 |
| C32 | **Release it.**<br>XS: 1 | XS: 4, XD2: F, XD0: F | OL or above 1 MΩ | the two channels touch each other or something else |
| C33 | XS: 4 | XD2: F, XD0: F | OL or above 1 MΩ | as C32 |
| C34 | KS: S11 | KS: S12 | OL or above 1 MΩ | K3 11-14 is stuck, or a wire is on 12 |
| C35 | KS: S21 | KS: S22 | OL or above 1 MΩ | K3 21-24 is stuck, or a wire is on 22 |
| C36 | KS: S12 | KS: S34 | OL or above 1 MΩ | START is stuck |
| C37 | **Hold START.**<br>KS: S12 | KS: S34 | below 1 Ω | step 12: wires on 21-22 of K1 and K2, 41-42 of K5 |
| C38 | **Hold START and push K1 in.**<br>KS: S12 | KS: S34 | OL or above 1 MΩ | wires 316, 317 are not on 21 and 22 of K1 |
| C39 | **Hold START and push K2 in.**<br>KS: S12 | KS: S34 | OL or above 1 MΩ | wires 317, 318 are not on 21 and 22 of K2 |
| C40 | **Pull K5 out of its socket and hold START. Put K5 back.**<br>KS: S12 | KS: S34 | OL or above 1 MΩ | wires 318 and 319 are not on 41 and 42 of K5 |
| C41 | XD2: F | K3: 34, K3: 44 | OL or above 1 MΩ | K3 is stuck, or wires 213, 214, 217, 218 |
| C42 | K3: 34 | K1: A1 | OL or above 1 MΩ | a wire goes around KS 37-38: wires 214, 215 |
| C43 | K3: 44 | KS: 23, K5: 31 | OL or above 1 MΩ | a wire goes around KS 47-48: wires 218, 219, 227 |
| C44 | KS: 48 | K2: A1 | OL or above 1 MΩ | K5 is stuck, or the wires 219 and 228 are swapped |
| C45 | KS: 48 | KS: 23, K5: 31 | below 0.5 Ω | step 10, wires 219, 227 |
| C46 | KS: 24 | K5: 34, K2: A1, K5: A1 | below 0.5 Ω | step 10, wires 220, 228, 229 |
| C47 | KS: 14 | IO: STOP | below 0.5 Ω | wires 321 and 324 are swapped |
| C48 | K2: 14 | IO: FB | below 0.5 Ω | wires 321 and 324 are swapped |
| C49 | X3: 4 | X3: 5 | 118 to 140 Ω | S101: the switch beside 0, wires 418, 419 |
| C50 | XD0: F | X3: 4, X3: 5 | OL or above 5 kΩ | a CAN wire is on G |
| C51 | **Red probe on XD2 or XV. Wait until the number stands still.**<br>XD0: F | XD2: F, XV: 1 | OL or above 100 Ω | a short: take half of the wires off XD2 or XV and measure again |
| C52 | XD2: F | K2: 1, XD1: F, XV: 1 | OL or above 900 Ω | 24 V, 48 V and 5 V touch |
| C53 | XV: 1 | K2: 1, XD1: F, Teensy socket: 3V3a | OL or above 900 Ω | 5 V, 48 V and 3.3 V touch |
| C54 | **Red probe on the second point. Choose the range by hand: 20 to 60 kΩ.**<br>XD0: F | IO: VBUS, SUP: VBUS, SUP: VSUP | 4.2 to 5 kΩ | R6, R7 or R8 is not 100 kΩ, or its wire is off. Do not switch 48 V on |
| C55 | F1: 1 | XD2: F, XV: 1, XD0: F, PE: a, K2: 1 | OL or above 1 MΩ | wire 101 or 106 touches something. Do not go on: nothing in the box ends this short |
| C56 | IO: 3V3_ADC | U5: DVDD, U5: AVDD, XM: 5 | below 0.5 Ω | step 18: the lever connector XA |
<!-- end -->

**Right when** every row is inside its limits. **If not,** do not go on. The last column says where to look. When you
have found it, start again with row C1.

> [!WARNING]
> **When every row is right, push the terminal blocks back onto KS, each to its own mark.** Look twice. A block in the
> wrong place brings 24 V to a contact that does not stand it.

## Part E. First power without drives

**Now is the time to show the box to somebody who builds control cabinets for a living.** An hour is enough, with this
page and what you have written down in part D in hand. It may cost $100 to $200 (estimated). So far this box exists only
on paper, and no licensed electrician has seen it. A person who has wired a hundred boxes sees what no table asks for.

Look, listen and smell. If anything gets hot, smells or crackles: strip off, both mains plugs out, then think.

The box stands on its feet, its door is open. No drive is connected. Measure with one hand: clip the black probe to its
place and use the red one.

### E1. 24 V alone

1. The 48 V supply stays out of the strip. The Teensy is in its bag, the USB cable not in the computer.
2. Plug the 24 V adapter in, strip on. **K1, K2, K3 and K5 stay silent.** The power lamp of the stop relay lights, its
   lamps In1 and In2 stay dark. The fan stands still or turns slowly, depending on its make.
   - **K1, K2 or K5 pulls in by itself?** Its coil gets 24 V past the stop relay, so a red button cannot switch it off.
     Strip off. Look at both ends of the wires of steps 09 and 10, and of 320 and 322.
   - **The relay shows a fault?** Its switch "mode" still stands where the maker left it: strip off, and set it as in
     A6. Turn its switches only while 24 V are off.
3. Measure:

<!-- table: live-A -->
| Test | One probe on | Other probe on, one after the other | Right | If not, look at |
| --- | --- | --- | --- | --- |
| V1 | XD2: F | XD3: F | 23.3 to 24.7 V | adapter, F4, step 20 |
| V2 | KS: A1 | KS: A2 | 23.3 to 24.7 V | wires 205, 206 |
| V3 | XV: 1 | XD4: F | 4.9 to 5.2 V | U4: turn its screw, or it is overloaded |
| V4 | IO: 5V | IO: 0V | 4.8 to 5.2 V | wires 402, 407 |
| V5 | Teensy socket: GND1 | Teensy socket: 2, 3, 14, 15, 24, 25, 26, 27, 3V3a | below 0.3 V | Do not put the Teensy in. A wire brings 5 or 24 V to its socket |
| V6 | SUP: 5V | SUP: 0V | 4.8 to 5.2 V | wires 403, 408 |
| V7 | SUP: 24V | SUP: 0V | 23 to 24.7 V | wire 209 |
| V8 | test point TP201 (VREF) | test point TP210 (0V) | 2.47 to 2.52 V | the supervisor board. Do not go on |
| V9 | test point TP202 (REF40) | test point TP210 (0V) | 0.85 to 0.96 V | the supervisor board. Do not go on |
| V10 | K3: A1 | K3: A2 | below 0.5 V | the supervisor board. K3 must be off without a Teensy |
| V11 | FAN1: + | FAN1: - | 4.8 to 5.2 V | wires 404, 409 |
<!-- end -->

4. Pull wire 412 out of terminal `FAN` of plug J106. The fan runs at full speed. Put the wire back.
5. Try the lamps. Put one end of a short wire into a free terminal of XD3, which is 0 V, and touch the screw of `LAMP_R`
   at plug J106 with the other end: the red lamp lights. With `LAMP_G` it is the green one.

**Right when** V1 to V11 are inside their limits, the fan has run at full speed, and both lamps have lit. **If not:**
the last column says where to look. If the lamps are swapped, change wires 225 and 226.

### E2. The Teensy

> [!WARNING]
> **Row V5 decides whether the Teensy lives.** Do not put it in before every value there is right. It also fits the
> other way round, and one hole beside its place, and both can kill it: compare the names at its four corners with those
> on the board before you press.

1. Strip off. Wait 10 seconds.
2. Push the Teensy into its two sockets. **Its USB socket lies over the frame with the print "USB", at the edge of the
   board.** Hold it with a cable tie through the two slots beside the sockets. Plug cable 424 into it.
3. Strip on. Measure at once:

<!-- table: live-T -->
| Test | One probe on | Other probe on, one after the other | Right | If not, look at |
| --- | --- | --- | --- | --- |
| V12 | TP102 (VIN) | TP116 (0V) | 4.4 to 5.1 V | Below 4.4 V: V3, or the Teensy takes too much. Pull the adapter |
| V13 | IO: 3V3_CUR | IO: 0V_CUR | 3.2 to 3.4 V | Pull the adapter at once and go through V5 again |
| V14 | XA: 1 | XG: 1 | 3.2 to 3.4 V | wires 441, 442. More than 3.4 V: pull the adapter at once |
<!-- end -->

4. The green lamp in the upper wall blinks.
5. Plug the USB extension into the computer. In a terminal, in the folder of this repository:

   ```bash
   python3 firmware/check_board.py
   ```

   It only looks. Nothing moves, and nothing clicks. The first line must say `Teensy at`, not `VIRTUAL board at`. The
   others:

| Line | Right | If not, look at |
| --- | --- | --- |
| Stop requested, Contactor | `yes`, and `open, permit no` | wires 320 to 324 |
| Bus voltage | below 1 V | wires 431, 432 |
| Bus current | between −2 and 2 A. The zero of the sensor is not exact | wires 421 to 423 |
| Load cell | a number. `none` if no load cell is connected | wires 441 to 450, 455 to 460 |
| Thermistors | four times the temperature of the room, within 3 °C. `none` is an open wire | wires 451 to 454, step 21 |

6. **Press START. Nothing may happen.** The board gives no permit yet, so the supervisor holds K3 open.
7. Now let it give its permit. This needs the programs of [chapter 6](06-set-up-the-computer.md):

   ```bash
   source ~/trike/bin/activate
   python -m trike_bench watch --profile leg
   ```

   You hear one click: K3. The green lamp stays on, In1 and In2 light, and the fan turns. The program writes one line a
   second. Behind the time it says:

   ```text
   OFF       stop line OPEN    contactor open    permit yes  bus  0.0 V  rl_roll (7) silent, ...
   ```

   The stop line stays open until START. The three drives are silent, because none is connected.

**Right when** V12 to V14 and the lines of `check_board.py` are right, START did nothing in point 6, and `watch` says
`permit yes`. **If not:**

- **The green lamp stays dark:** the Teensy has no program. Go through A6 again.
- **`check_board.py` finds no board** although V12 is right: try without the isolator, plug cable 424 straight into the
  computer. If the board answers now, your isolator does not get along with the Teensy. [This
  page](../../electrical/rig/README.md#what-nobody-has-checked-yet) names a faster one. Do not go on to E3 without an
  isolator.
- **K3 does not click:** measure row V25 of the next section, and look at the wires 410, 411, 210 and 211.

**Let this program run from here to the end of E4.** The permit lasts only as long as it runs. When it ends, or the
computer goes to sleep, K3 lets go and the power goes off. "Start the program again" means below: end it with Ctrl+C,
unless it has ended by itself, and enter the same line once more. Only one program at a time can talk to the board.

### E3. 48 V

> [!CAUTION]
> **From here on 48 V are in the box.** Watch, rings and necklace off. Reach in with one hand, and only to measure.

1. The 48 V supply still has the settings of the motor rig: 48.0 V, over-voltage protection **52 V**. Set its current
   limit to **1 A**. [Chapter 5](05-wire-the-rig.md#f1-set-the-supply) says how, and how to check that OUTPUT never
   comes on by itself. Then OUTPUT off and its mains plug out.
2. Connect wires 101, 102 and 103 at its back. **Look twice: red on +, black on −, green-yellow on the earth sign.** Go
   by the signs, not by the colors of the terminals. Cover all bare metal of the three terminals with insulating tape:
   101 has 48 V even when a red button is pressed.
3. Plug it into the strip and switch OUTPUT on. **No click, and BUS LIVE stays dark.** Measure:

<!-- table: live-B -->
| Test | One probe on | Other probe on, one after the other | Right | If not, look at |
| --- | --- | --- | --- | --- |
| V21 | K1: 1 | XD0: F | 47.5 to 48.5 V | F1, step 01. About −48 V: 101 and 102 are swapped. OUTPUT off, its mains plug out, then swap them. K1 has kept it away from the rest |
| V22 | K1: 6 | XD0: F | below 1 V | K1 is stuck. Switch off |
| V23 | XD1: F | XD0: F | below 1 V | K1 and K2 are bridged. Switch off |
| V24 | SUP: VSUP | SUP: 0V | below 0.1 V | wire 129 is on K1: 1 instead of K2: 1, or K1 is stuck. Switch off |
| V25 | K3: A1 | K3: A2 | 10.5 to 13.2 V | K3 must be the 12 V type. No voltage: heartbeat, permit, TH1 |
<!-- end -->

4. Hold START down for two seconds. **Nothing may click yet.** If it does, the switch "mode" of the stop relay is set to
   the wrong kind of start: a stuck button could then start the leg. Let go of START: **two clicks,** less than a second
   apart. BUS LIVE lights and shows 48 V, and the supply shows about 0.1 A (0.05 to 0.3 A, estimated).
5. Look at the clamp U2. Its green lamp is on, its red one off (maker's data sheet). Red means that it has switched
   itself off: look at its switch `OTP EN`.
6. Measure:

<!-- table: live-C -->
| Test | One probe on | Other probe on, one after the other | Right | If not, look at |
| --- | --- | --- | --- | --- |
| V31 | XD1: F | XD0: F | 47.3 to 48.5 V | step 01, the clamp's green lamp |
| V32 | X1: + | X1: - | 47.3 to 48.5 V | F2, step 06 |
| V33 | H3: + | H3: - | 47.3 to 48.5 V | wires 138, 139. BUS LIVE in the door must show the same, within 1 V |
| V34 | test point TP109 (P14) | test point TP116 (0V) | 2.27 to 2.39 V | R6 and R105. Above 3 V: switch off at once |
| V35 | SUP: VBUS | SUP: 0V | 2.19 to 2.29 V | R7, wires 433, 434 |
| V36 | K1: A1 | K1: A2 | 23 to 24.7 V | wires 213 to 216 |
| V37 | K2: A1 | K2: A2 | 21.5 to 24 V | wires 217 to 222, 227 to 229 |
| V38 | IO: STOP | XD4: F | 23 to 24.7 V | wires 320, 321 |
| V39 | IO: FB | XD4: F | 23 to 24.7 V | wires 322 to 324 |
| V40 | SUP: VSUP | SUP: 0V | 2.19 to 2.29 V | R8, wires 129, 435, 436 |
<!-- end -->

7. Read the last line of the program: `stop line closed`, `contactor CLOSED`, `bus` 47 to 49 V.

**Right when** V21 to V25 and V31 to V40 are inside their limits, and the program says the same as your ears and the
lamps. **If not:**

- **BUS LIVE lights before START:** a wire goes around both contactors, and **no red button can cut the power.** OUTPUT
  off at once. Then rows C9 to C13 of part D.
- **You hear only one click, and BUS LIVE stays dark or goes up slowly:** the bus does not fill, or the board does not
  see the supply. Press a red button at once: R1 gets hot otherwise. Look for a short on the bus, at R8, and at the
  wires 119 to 122, 129, 221, 435 and 436.
- **You hear only one click, and BUS LIVE lights at once:** K2 closes together with K1 instead of waiting until the bus
  is full. Red button, and no START before you have found the reason: later, with more current, that can weld its
  contacts. Wire 222 touches 0 V, or the switch for K2 on the board is broken.
- **You pressed START while OUTPUT was off:** one click is right then. The second one comes when you switch OUTPUT on.
- **The program says `stop line OPEN` or `contactor open`** although BUS LIVE is lit: rows V38 and V39. After three
  seconds it also says `THE MOTORS HAVE POWER`, because it cannot tell a broken wire of this line from a wire around the
  contactors. If BUS LIVE was dark before START and you heard two clicks, it is this line.

**If the lamp 24V on the circuit board goes dark while the 48 V supply runs into its limit,** switch the strip off at
once. 48 V have touched the 24 V side somewhere. The board has then joined 24 V with 0 V, so that every relay lets go,
and the part that does this, Q201, gets hot within seconds. Find the place before you switch anything on again.

### E4. Every stop

The power goes at once in this box: the click of the contactors follows the button without a pause that you can hear.
The program from E2 goes on running. Its line has to follow: `stop line OPEN`, `contactor open`. If a line ends with
`STOPPED`, the board has found a fault and says which one. Then end the program, find the reason, and start it again.

**The clamp shows itself in row 2.** Every time the contactors open, it has to burn what is left in the capacitors.
Without drives, 2 seconds after the click BUS LIVE must show less than 10 V, or nothing. If it still shows 20 V or more,
the clamp does not work. It is dark after about 4 seconds at the latest (simulated).

> [!CAUTION]
> **Rows 10 and 11 need one hand in the open box while 48 V are in it.** The other hand stays out of the box. Go only to
> the small button of the Teensy and to the terminals XS: these have 24 V at most. The 48 V stand in the whole upper
> row, from F1 to C1, and on the plate with the resistors.

| Row | Do | Right |
| --- | --- | --- |
| 1 | Press the first red button | In1 and In2 go dark, both contactors click at once |
| 2 | Count to two, look at BUS LIVE | less than 10 V, or dark |
| 3 | Turn the button back. Wait 5 s | In1 and In2 light. Nothing starts |
| 4 | Press START | two clicks, BUS LIVE lights |
| 5 | Do 1 to 4 **ten times** | the same each time |
| 6 | Do 1 to 4 ten times with the second red button alone | the same each time |
| 7 | Hold one button down and press START. Then the other button | nothing starts |
| 8 | Power on. Pull the plug of the 24 V adapter, count to ten, plug it in | both contactors open at once. Nothing starts by itself |
| 9 | Power on. OUTPUT off, wait until BUS LIVE is dark, OUTPUT on | the 48 V come back by themselves |
| 10 | Power on. Press the small button on the Teensy with one finger | K3 and both contactors open within 0.3 s |
| 11 | Power on. Join XS: 3 and XS: 6 for a moment with a short insulated wire | both contactors open at once |

- **After row 8** the Teensy has started anew. Start the program again.
- **Row 9** is right here because no drive has a command. After a power cut with working drives the power stays off
  until somebody clears the fault and presses START.
- **Row 10:** the small button stops the Teensy's program, so that its beat ends. The program on the computer says that
  the board has gone. Afterwards pull the adapter, plug it in, and start the program again.
- **Row 11:** at XS: 3 and XS: 6 the ends of the two channels meet. The stop relay remembers this short. Take the wire
  away, pull the adapter for a minute, and start the program again. Then START works.

**Right when** all eleven rows are. **If not:**

- **Only one of the lamps In1 and In2 goes out in row 1 or 6:** one contact of this button does not open, its two wires
  touch, or a wire of step 11 or 19 sits at the wrong terminal. The rows of part D do not find all of these. Do not go
  on: the second channel is there for the day when the first one fails.
- **Something starts although nobody has let go of START:** press a red button and leave it pressed, OUTPUT off, strip
  off. A wire with 24 V touches the START line now and then. Look at K1: 13, 21 and 22, at KS: S34, at the START button
  and at the wires 315 to 319. No drive comes to this box before you have found the place.
- **The contactors wait before they open:** the delay of the stop relay is not 0 s. See A6.
- **The power stays on in row 11:** the switch "mode" of the stop relay stands on "without detection of shorts". A
  squeezed cable of a red button could then go unnoticed.
- **The power stays on in any other row:** go to [If the power does not go](#if-the-power-does-not-go), then through
  steps 09 to 13.

### E5. The delay, once

The robot will need the delay of the stop relay, and part G of [chapter 13](13-zero-and-test-the-leg.md) uses it once.
So see now that your relay has it.

1. End the program. OUTPUT off, BUS LIVE dark, strip off. Set the switch t of the stop relay to **0.3 s**. With n = 5
   that makes 1.5 s.
2. Strip on, start the program, OUTPUT on, START.
3. Film the relay and the contactors with a phone, with sound, and press a red button. In1 and In2 go dark at once. The
   click comes later. Count the time in the film.
4. End the program. OUTPUT off, BUS LIVE dark, strip off. **Set t back to 0 s.**
5. Do rows 1 to 4 of E4 once more.

**Right when** 1.2 to 1.8 s have passed in the film, and after point 4 the click comes at once again. **If not:**
compare n and t with the tables of the relay's leaflet.

### E6. A beat that has stuck

The supervisor must want a beat from the Teensy, not just a voltage.

1. End the program. OUTPUT off, BUS LIVE dark, strip off. Take wire 410 out of terminal `HB` of plug J202 and tape its
   end. Put a short piece of wire from `HB` to terminal `5V` of plug J201.
2. Strip on, OUTPUT stays off. Start the program.
3. Strip off. Take the short wire out, put wire 410 back, and tug at it.

**Right when** K3 stays silent in point 2, and In1 and In2 stay dark. **If not:** the supervisor does not do its work.
This board does not go into service.

### E7. A hot plate

The thermal switch TH1 opens the line of K3 before a resistor sets something on fire. This test needs no 48 V.

1. OUTPUT off, BUS LIVE dark. Strip on, start the program: In1 and In2 light.
2. Press the probe of the thermometer onto the plate TR-E-103, close to TH1. Blow hot air on the plate beside it, on a
   low setting, not on TH1 itself and not on wires. This takes a few minutes.
3. When K3 clicks, read the thermometer. Stop at 95 °C, whatever happens.
4. Let it cool. Fingers off the plate until the thermometer shows less than 45 °C.

**Right when** K3 has clicked between 80 and 90 °C, In1 and In2 have gone dark, and both light again when the plate is
cool. **If not:** wires 210 and 211 touch, or the cap of TH1 does not lie flat on the plate.

### E8. Too much voltage

No drive is connected, and nothing else on the bus minds 54 V.

1. Red button, BUS LIVE dark, OUTPUT off. Clip the meter to XD1 and XD0, so that you can read it with both hands out of
   the box.
2. Set the over-voltage protection of the supply to 56 V. The voltage stays at 48.0 V, the limit at 1 A. The program
   runs. Button back, OUTPUT on, START.
3. Turn the voltage up slowly, about 0.2 V per second. Go no higher than 54.5 V.
4. OUTPUT off. Set 48.0 V and the **52 V** protection again. When BUS LIVE is dark, take the clips off. End the program
   and start it again: that clears the fault that it may show, because the Teensy watches the same limit.

**Right when** the contactors have opened between 52.9 and 53.9 V. **If not:** switch OUTPUT off. This board does not go
into service.

**This test cannot see everything.** Two comparators watch two voltages, and in the box both rise together. If one of
the two is dead, the test still passes. Only columns D and E in [step 3 of the board's own
test](../../electrical/pcb/README.md#step-3-the-supervisor-on-its-own) show both.

### E9. Close the box

1. Red button, BUS LIVE dark, OUTPUT off, strip off.
2. Tie the wires in bundles. Wires 101 and 106 stay alone. Vacuum once more.
3. Close the door and lock it. From now on the box runs with a closed door only, except for tests.

**Right when** the door closes without pressing on a wire, and rows 1 to 4 of E4 are right once more. **If not:**
something was pulled off when you tied the bundles. Tug at every wire.

## Part F. The harness of the leg

**One connector of each drive stays empty.** Each drive has two equal ones, and they are probably joined inside. So the
empty one can carry 48 V. It gets a cover, always.

### F1. Compare the plug

Do this with one plug (`XT30-2P2-F`) and one drive before you solder the others. The type is read from the maker's
pictures. The rig's motor lead has the same plug, and it has shown whether that is right.

![Which contact is which, seen from outside: on the drive VCC lies at the flat end, GND at the end with the cut corners, and beside GND the two small contacts CANH and CANL. On an X6 all of it is turned half a turn. On the leg's power plug XT60 plus lies at the flat end](images/wiring/plugs.svg)

1. Hold the plug beside the connector of the drive. **Go by the shape, not by up and down:** the flat end is VCC, the
   end with the cut corners is GND. The connector of the X6 is turned half a turn against that of the X4.
2. Push it in once and pull it out again.

**Right when** it goes in up to its stop and needs a clear pull to come out. **If not:**
[`can.md`](../../electrical/can.md#the-plug-on-the-drives) says what to measure.

### Step 22. Solder the harness

![Step 22: from the plug P23 two thick wires to the joints JP and JN, from there red and black wires to the three plugs of the drives, and the CAN pair from plug P24 through all three plugs to the end resistor R10](images/wiring/step-22.svg)

<!-- table: step-22 -->
| Wire | From | To | What to cut | Ends and notes |
| --- | --- | --- | --- | --- |
| 611 | P23: + | JP: 1 | 14 AWG red, 1500 mm | P23: solder; JP: bare, 11 mm |
| 612 | P23: - | JN: 1 | 14 AWG black, 1500 mm | P23: solder; JN: bare, 11 mm |
| 613 | JP: 2 | P17: VCC | 16 AWG red, 350 mm | JP: bare, 11 mm; P17: solder |
| 614 | JN: 2 | P17: GND | 16 AWG black, 350 mm | JN: bare, 11 mm; P17: solder |
| 615 | JP: 3 | P18: VCC | 16 AWG red, 260 mm | JP: bare, 11 mm; P18: solder |
| 616 | JN: 3 | P18: GND | 16 AWG black, 260 mm | JN: bare, 11 mm; P18: solder |
| 617 | JP: 4 | P19: VCC | 16 AWG red, 460 mm | JP: bare, 11 mm; P19: solder |
| 618 | JN: 4 | P19: GND | 16 AWG black, 460 mm | JN: bare, 11 mm; P19: solder |
| 619 | P24: 4 | P17: CANH | C24, white, 1850 mm | P24: molded; P17: solder |
| 620 | P24: 5 | P17: CANL | C24, blue, 1850 mm | P24: molded; P17: solder |
| 621 | P17: CANH | P18: CANH | 24 AWG white, 530 mm | P17: solder; P18: solder |
| 622 | P17: CANL | P18: CANL | 24 AWG blue, 530 mm | P17: solder; P18: solder |
| 623 | P18: CANH | P19: CANH | 24 AWG white, 580 mm | P18: solder; P19: solder |
| 624 | P18: CANL | P19: CANL | 24 AWG blue, 580 mm | P18: solder; P19: solder |
| 625 | P19: CANH | R10: 1 | leg of R10 |  |
| 626 | P19: CANL | R10: 2 | leg of R10 |  |
<!-- end -->

1. Cut all wires and number both ends. Twist each pair of white and blue wires, about one turn per 20 mm.
2. **CAN lead C24:** cut it to 1.85 m, the molded plug P24 stays on. Take off 60 mm of the sheath. Measure from contacts
   4 and 5 of the plug to the cores and mark them. Cut off the shield and the two other cores and shrink a tube over the
   ends.
3. **Plugs P17 and P18:** two white wires go into the CANH contact and two blue ones into CANL. Twist their ends
   together, tin them, cut them to 3 mm, and solder. Slide a tube over each wire before you solder, and shrink it over
   the contact afterwards. **No strand may stick out:** 48 V lie 2 mm away.
4. **Plug P19** has one white and one blue wire, and **the end resistor R10** between CANH and CANL, with a tube around
   it. Only this plug has one.
5. **Plug P23** (`XT60-M`): thick red to plus, thick black to minus.
6. **Joints JP and JN:** one lever connector for the three red wires and the thick one, one for the black ones. 11 mm of
   bare wire, no ferrule.
7. **Sleeve:** the wires 617, 618, 623 and 624 go together to the flexion drive, 615, 616, 621 and 622 to the pitch
   drive. Pull a braided sleeve over each bundle and shrink a tube over its ends.
8. **Strain relief:** 15 mm behind each plug a cable tie holds all wires of the bundle, so that the solder never feels a
   pull.
9. Write `roll`, `pitch` and `flexion` on the three plugs.

**Right when** no bare metal can be seen behind any plug, and no wire moves when you pull at its plug. **If not:** cut
the plug off and take the spare one. A repaired joint that somebody has pulled at is not worth a drive.

### F2. Measure the harness

It lies on the table, with nothing connected. Test H10 is the only one that needs the box: strip off, both mains plugs
out.

<!-- table: cold-leg -->
| Test | One probe on | Other probe on, one after the other | Right | If not, look at |
| --- | --- | --- | --- | --- |
| H1 | P23: + | P17: VCC, P18: VCC, P19: VCC | below 0.5 Ω | joint JP, solder in the plugs |
| H2 | P23: - | P17: GND, P18: GND, P19: GND | below 0.5 Ω | joint JN, solder in the plugs |
| H3 | P23: + | P23: - | OL or above 1 MΩ | a strand bridges the contacts of a plug |
| H4 | P24: 4 | P17: CANH, P18: CANH, P19: CANH | below 0.8 Ω | splices of the white wires |
| H5 | P24: 5 | P17: CANL, P18: CANL, P19: CANL | below 0.8 Ω | splices of the blue wires |
| H6 | P24: 4 | P24: 5 | 115 to 125 Ω | R10 in the plug P19 |
| H7 | P24: 4 | P23: +, P23: - | OL or above 1 MΩ | CAN touches power in a plug |
| H8 | P24: 5 | P23: +, P23: - | OL or above 1 MΩ | CAN touches power in a plug |
| H9 | P24: 1 | P23: +, P23: -, P24: 4, P24: 5 | OL or above 1 MΩ | the shield touches a core: cut it back and shrink a tube over it |
| H10 | **Plug P24 into the box. No drive on the harness.**<br>X3: 4 | X3: 5 | 57 to 66 Ω | one end resistor is missing or there are three |
<!-- end -->

**Right when** all ten rows are right. **If not,** the last column says where to look. H1 to H3 and H7 to H9 decide
whether the drives live.

### F3. The first braking with this box

> [!CAUTION]
> **A motor turns a steel disc of almost 4 kg here.** It runs only behind the clear sheet, and the door of the box stays
> closed. Nobody reaches in before a red button is pressed, the disc stands still, BUS LIVE is dark and OUTPUT is off.

**A motor that brakes is a generator.** The clamp has to burn what it sends back. If it does not, a fast stop destroys
the drives. Row 2 of E4 has shown that the clamp burns the charge of the capacitors. This section shows it with a motor
that really brakes. It takes an hour.

**You need** the frame of the motor rig in setup B, with [the steel
disc](04-build-the-rig.md#step-9-the-steel-disc-setup-b) and the clear sheet, and the motor that does not go into this
leg: the X6. It still has the CAN number 1, as on the rig. Without the disc a motor gives back too little to prove
anything, and so do the slow motions of the leg (calculated). So no program of the leg can take the place of this test.

**The frame is gone already?** Leave this section out. The [four tests before each
session](../../electrical/stop_circuit.md#tests-to-repeat) show a dead clamp too. And `stops` and `stumble` in
[chapter 13](13-zero-and-test-the-leg.md) watch the bus voltage: they say how far it rose, and they end when that was
more than 3 V.

1. Red button pressed, OUTPUT off, BUS LIVE dark. The box stands beside the rig, and wire 105 is on the rig's frame. The
   harness is not plugged in yet. Set the supply: 48.0 V, protection 52 V, limit 1 A.
2. Start `python -m trike_bench watch --profile leg` and do rows 1 to 4 of E4 once more. For this box they are the test
   of the day that the braking program asks about.
3. Red button, OUTPUT off, BUS LIVE dark. Plug P23 into the socket of the box and P24 into the CAN socket. Fix P17 with
   tape, its contacts toward you and away from metal. **P18 and P19 get their caps or tape around them: they will have
   48 V.**
4. **Measure P17 before it goes into the motor.** Turn the red button back, OUTPUT on, START. Red probe on VCC, black
   one on GND: **+47 to +48.5 V.** If the meter shows minus, stop: this plug would destroy the motor.
5. Red button, OUTPUT off. Wait until BUS LIVE is dark, and measure less than 5 V at P17. End `watch` with Ctrl+C.
   **Only now** plug P17 into the motor, and cover the second connector of the motor. Set the limit to **15 A**.
6. Turn the red button back and start the program:

   ```bash
   source ~/trike/bin/activate
   export TRIKE_ROBOT=rig
   python -m trike_bench first-braking --box leg
   ```

   **Do not forget `--box leg`.** The big capacitor of this box takes what a slower motor gives back, so a dead clamp
   shows only at the last speeds. With `--box leg` the program knows that. It asks how the rig stands: answer `B`. It
   asks whether the test of the day has passed: answer `y`.
7. The program knows the order of the rig: START first, then OUTPUT. This box does that too. You hear one click at
   START, and the second one when OUTPUT comes. The motor turns with 5 rpm, brakes, and goes a quarter faster each time.
8. Then the same with the red button. You press it each time the program says so, and the clamp has to work without the
   supply. After each press: OUTPUT off, button back, START, OUTPUT on. The program stops at 2 V this time. A good
   clamp lets the voltage rise by 1.7 V, one that stops together with the contactors by 2.1 to 3.2 V (simulated).

   ```bash
   python -m trike_bench first-braking --box leg --button
   ```

| The program says | It means |
| --- | --- |
| `The clamp works` | The voltage has never risen by more than 3 V, although the motor gave back enough to prove it |
| `the clamp also works alone` | With the red button it has never risen by more than 2 V |
| `The motor gave back too little` | Nothing is proved. Is the disc on, have you answered `B`, and did the row go up to its last speed? |
| `THE CLAMP DOES NOT BURN THE ENERGY` | It has risen too far. **No drive goes onto this box** before that is repaired. Look at the clamp's lamps, at its switch `OTP EN`, at R2 and at the wires 113 to 118 |
| the same, but **only with the red button** | The clamp may stop when the contactors open. Do row 2 of E4 once more: less than 10 V after two seconds means that it works alone |

**Right when** the first program ends with `The clamp works`, and the one with the red button with `the clamp also works
alone`. **If not:** the table says what to do.

Afterwards: red button, OUTPUT off, BUS LIVE dark, plugs out. Now the frame of the rig can [become the stand of the
leg](../../cad/stand/BUILD.md#take-the-rig-apart).

### F4. Lay it on the leg

The leg is on its stand now. The clips, the length of the free pieces and the order are in the last assembly step of
[chapter 11](11-build-the-leg.md). **Do not push a plug into a drive yet.** A plug with two swapped wires destroys the
drive at once. Let each one hang beside its drive. It goes in during part G, one drive at a time, after you have
measured it.

1. Bring the box to [its last place](#the-place-of-the-box), and wire 105 to the post of the stand, as step 20 says.
2. JP and JN sit on the cable bracket TR-L-708 in front of the front bulkhead, one above the other. All spare length
   lies there, in one flat loop.
3. Where the bundle moves, no wire is bent tighter than a radius of 25 mm (estimated, eight times the thickness of one
   wire). The CAN lead C24 does not move. Its radius is at least 60 mm.
4. Tie the leads to the post on the toe side, 540 mm over the board, and leave a loop behind it. Tie each cable that
   goes into the box to one of its feet.
5. Cover the connector of each drive that stays empty (`XT30-CAP`).
6. Put the thermistors 1 to 3 at their places, as step 21 says.

**Right when** you can swing each joint by hand from stop to stop, and nothing gets tight, rubs on an edge or hangs into
a gap that closes. **If not:** move the tie, not the wire. Look at all moving places again after the first hour of
running, then every ten hours. A stiff spot or a broken strand means a new harness. Push each drive plug with a finger
at the same time: only friction holds it, and it must sit against its stop.

## Part G. First power with drives

> [!CAUTION]
> **From step 5 on nobody is inside the yellow tape while OUTPUT is on.** The second person has a hand on a red button.
> The three zero pins are out of the leg, and the clear sheet is in its slots.

1. Press a red button. OUTPUT off, BUS LIVE dark. Plug P23 into the socket of the box and P24 into the CAN socket. No
   drive is plugged in.
2. **Measure the three plugs. Nothing can move yet, so you may stand at the leg.** First fix each plug with tape, its
   contacts toward you and away from metal: they will have 48 V. Set the current limit to 1 A. Start
   `python -m trike_bench watch --profile leg`, turn the red button back, OUTPUT on, START. At P17, P18 and P19, red
   probe on VCC, black one on GND: **+47 to +48.5 V.** If the meter shows minus, stop: this plug is wired the wrong way
   round and would destroy the drive.
3. Press a red button, OUTPUT off. Wait until BUS LIVE is dark. Measure less than 5 V at each plug.
4. **Measure the three drives,** at the connector that stays empty: from the metal housing to VCC more than 100 kΩ, from
   VCC to GND no short circuit, the number climbs. Then put its cover on again.
5. Plug P17 into the roll drive. The other two stay out and get a cap. End `watch` with Ctrl+C. Everybody leaves the
   tape. Turn the red button back, then:

   ```bash
   source ~/trike/bin/activate
   export TRIKE_ROBOT=leg
   python -m trike_bench find --profile leg
   ```

   It says when to switch OUTPUT on and when to press START. Then it asks for all numbers from 1 to 32. **It must find
   exactly one motor: 7, `rl_roll`.** The motor makes no loud sound and does not move. At the end the contactors open by
   themselves.
6. Red button, OUTPUT off, BUS LIVE dark. Plug P18 into the pitch drive and repeat step 5: now there are two motors, 7
   and 8 `rl_pitch`. Then P19 into the flexion drive: three, with 9 `rl_flexion`. The supply shows a little more current
   each time. Write it down.
7. Set the current limit of the supply to **15 A**. Check once more: 48.0 V, protection 52 V. Lock its buttons if it can
   do that. Write on it: "48 V, limit 15 A, protection 52 V".
8. Start `watch` again, OUTPUT on, START. Each drive answers now: behind its name stands its temperature instead of
   `silent`. Press each red button once. Both contactors click at once.

**Right when** three motors answer with their right names, and each red button takes the power away at once. **If not:**
see [If it does not work](#if-it-does-not-work).

Four programs of [chapter 13](13-zero-and-test-the-leg.md) ask for a hand at the leg while OUTPUT is on: `direction`,
`zero`, `watch`, and `stumble` while you measure the play. Then one person does what the program says, with fingers
outside the joints, and the second one has a hand on a red button. All others stay outside the tape, always.

## Switching on and off

| When | Order |
| --- | --- |
| Power on | strip on, start a program (it gives the permit), OUTPUT on, **look: BUS LIVE is still dark,** START |
| After a stop | find out why. Red button back, start the program again if it says `STOPPED`, START |
| Before you reach in | press a red button and leave it pressed, BUS LIVE goes dark, OUTPUT off |
| Before you work in the box | the same, strip off, both mains plugs out, less than 5 V between XD1 and XD0 |
| At the end | as before you reach in, then end the program, strip off |

**On the leg OUTPUT comes first, then START.** The box fills its capacitors slowly by itself, so the contactors close
without a spark. On the rig it was the other way round, because the rig has no such path.

**Before each session** do the four tests of [this list](../../electrical/stop_circuit.md#tests-to-repeat), with the
plug P23 of the leg pulled out. The same list says what to repeat each month and each half-year. Print it and hang it
beside the box.

## If it does not work

| You see | Look at |
| --- | --- |
| START does nothing, In1 and In2 are dark | A red button is still pressed, no program is running, or K3 has no permit: V25 |
| START does nothing, In1 and In2 light | A contactor or K5 is stuck or has pulled in by itself (point 2 of E1), or the feedback loop is open: rows C36 to C40 |
| The contactors click and BUS LIVE lights, but nobody has pressed START | **A red button, and leave it pressed.** Then the end of [E4](#e4-every-stop) |
| BUS LIVE lights with OUTPUT, before START | **No red button can cut the power.** OUTPUT off at once. Then the end of [E3](#e3-48-v) |
| One click instead of two | OUTPUT is off, or the bus does not fill: end of [E3](#e3-48-v) |
| `there are no 48 V. Is OUTPUT on?` | OUTPUT, fuses F1 and F2, the limit of the supply |
| `the contactor is open. Press START` | START comes after OUTPUT and after the program |
| `somebody pressed the red button` although nobody did | Wires 302 to 314 and the cables of the buttons |
| `a drive does not answer`, or `find` finds too few | Its plug, its fuse, CANH and CANL swapped in its plug. With everything off, 57 to 66 Ω between contacts 4 and 5 of the CAN plug |
| `two motors on the cable have the same number` | Plug in only one and give it its number again: [chapter 8](08-set-up-the-drives.md#later-part-b-the-number-of-its-place-in-the-leg) |
| `the CAN bus does not work` | The end resistors: S101 and R10, then the splices. About 40 Ω with a drive on the harness, but 57 to 66 Ω without: [this drive has a resistor of its own](../../electrical/can.md#the-two-ends) |
| `the bus voltage was too high` | The clamp: [F3](#f3-the-first-braking-with-this-box). No fast motion before it works |
| `bus_signed_A` in a log of the leg is below zero while the motors work | Wires 112 and 113 are swapped at the current sensor U1. No danger, because the stop circuit does not use this value. But no measured power is right before you have swapped them, with everything off |
| `A MOTOR WAS TOLD TO LET GO AND DID NOT CONFIRM IT` | OUTPUT off. Do not use this drive before you know why |
| `THE POWER DID NOT GO` or `THE MOTORS HAVE POWER` | The next section, at once |

After a fault the board gives no permit until somebody clears it. A program does that when you start it again. Then
START.

## If the power does not go

A red button is pressed, and BUS LIVE stays lit. Or a program says `THE POWER DID NOT GO` or `THE MOTORS HAVE POWER`.

1. **Switch OUTPUT off.**
2. **Switch the power strip off.**
3. **Keep your hands out** until BUS LIVE is dark.

**It sinks slowly, over ten seconds or more?** Then the contactors have opened, and the clamp does not work: [the first
braking](#f3-the-first-braking-with-this-box) says what to look at.

If it is still lit after a minute with the strip off, the display or its wires are wrong. Measure XD1 to XD0 before you
touch anything.

Then find the reason. Pull both mains plugs and the plug P23 of the leg, open the door, and measure less than 5 V
between XD1 and XD0 before anything else:

| Measure | If it is wrong |
| --- | --- |
| C9 or C10 | Take the wires out of terminal 1 of this contactor and measure from 1 to 6 again. **Still wrong: it is welded or stuck. Replace it.** Do not knock it loose and go on: it may weld again. Right without the wires: a wire goes around it |
| C11 and C12 | Both are wrong: a wire goes around both contactors. Only one of them is wrong: around one, or this one is stuck |
| C28 to C31 | A contact of a red button does not open. Replace the button |
| C34, C35, C41 | K3 is stuck, or its test button is locked. Replace the relay |
| KS: 37 to 38 and KS: 47 to 48, before you pull its blocks off | Below 1 MΩ: a contact in the stop relay is welded. Replace the relay |
| C42 and C43 | A wire goes around the stop relay |
| C44 | K5 is stuck. Replace it |

**One broken part alone cannot keep the power on** ([every one has been
tried](../../electrical/stop_circuit.md#every-single-failure) in a calculation). So two things are wrong, or a wire goes
around both contactors at once. Do not stop at the first thing that you find. Then do parts D and E again.

## Check before you go on

- [ ] Rows C1 to C56, V1 to V40 and H1 to H10: every value is written down and inside its limits.
- [ ] Each red button has cut the power ten times. In1 and In2 went dark each time, and nothing started by itself.
- [ ] Two seconds after a stop, without drives, BUS LIVE showed less than 10 V.
- [ ] START did nothing before the board had given its permit.
- [ ] With the heartbeat held at 5 V, K3 stayed off. Wire 410 is back in its place.
- [ ] With the Teensy's program stopped, both contactors opened within 0.3 s.
- [ ] The hot plate opened K3 between 80 and 90 °C.
- [ ] Too much voltage opened the contactors between 52.9 and 53.9 V.
- [ ] The stop relay has shown its delay once, 1.2 to 1.8 s, and is **back at 0 s**.
- [ ] The first braking with `--box leg` has ended with `The clamp works`, and with the red button with `the clamp also
      works alone`. Or the frame of the rig was gone.
- [ ] `find --profile leg` finds three motors: 7 `rl_roll`, 8 `rl_pitch`, 9 `rl_flexion`.
- [ ] The free connector of every drive is covered.
- [ ] The supply stands at 48.0 V, limit 15 A, protection 52 V, and this is written on it.
- [ ] The box is closed and locked, stands on its feet, and no tool is inside.

Next: [chapter 13](13-zero-and-test-the-leg.md) tells the drives where zero is and lets the leg move.
