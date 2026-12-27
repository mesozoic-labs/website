# 1. Before you start

**Status, December 2026:** the motor rig is designed and checked on the computer. Nobody has built it yet, so all times
are estimated. You may be the first.

**What you will have at the end:** a clear yes or no, a table that is large enough, every tool, a second person, and a
notebook.

**Time:** one evening. **Cost:** nothing for the robot yet. Tools for [about $520](#tools), if you own none at all.

> [!CAUTION]
> **Not a toy, and nothing for children.** The rig works with 48 V, with the voltage of the wall outlet and with a motor
> that breaks fingers. Read [Safety](../../SAFETY.md) first. It takes ten minutes, and it may answer the next question.

## Is this for you?

Chapters 2 to 9 explain every step, also to somebody who does it for the first time. This is what they ask of you:

| You will | Chapter | If you have never done it |
| --- | --- | --- |
| Order from six kinds of shops, and compare what arrives with a list | 2, 3 | It takes patience, no skill |
| Read a drawing and a table | 3 to 5 | [How to read a drawing](#how-to-read-a-drawing) |
| Measure to a millimeter with a ruler, and to a tenth with calipers | 4, 5 | Try it on anything in the house |
| Drill wood and thin steel, file edges, saw a board. Saw aluminium only if no shop does it for you | 4, 5 | Drill ten holes into waste wood first |
| Tighten screws to a given torque | 4 | The tool clicks when it is enough |
| Cut 117 wires to length, crimp their ends, number both | 5 | Make the first ten on spare wire, and tug at each |
| Work through 97 checks with a multimeter, 32 of them with power on | 5 | Each line says where the two probes go and what is right |
| Type commands into a window and compare what comes back | 6 to 9 | Try it [today, for nothing](README.md#what-you-can-do-today-for-nothing) |
| Sit beside a machine for hours, look and listen, and stop it when something is odd | 9 | |

**You do not need** to solder, to print in 3D, to mill or turn metal, to write programs, or to know anything about
robots.

**You do need** the calm to stop when a check fails. Every chapter ends with a list. While one line of it is not true,
the next chapter waits.

## How much time

| Chapter | Hands at work (estimated) | A good place to stop |
| --- | --- | --- |
| [2. Order the rig](02-order-the-rig.md), [3. Order the made parts](03-order-made-parts.md) | 5 or 6 evenings | while you wait for answers and parcels: some weeks |
| [4. Build the rig](04-build-the-rig.md) | 5 h. One more if you saw the profiles yourself | after each step. The paint dries overnight |
| [5. Wire the rig](05-wire-the-rig.md) | 10.5 h | after each step |
| [6. Set up the computer](06-set-up-the-computer.md), parts A and B | 0.5 h | |
| [7. Flash the Teensy](07-flash-the-teensy.md) | 1 h | |
| [8. Set up the drives](08-set-up-the-drives.md), both of them | 0.5 h | after the first |
| [9. Test the motors](09-test-the-motors.md), the X4 | 10 to 12 h | after each command. The longest takes 90 minutes |
| Chapter 9 again, the X6 | 9.5 to 11.5 h | the same |
| Change the setup between the tests, put the X6 on | 2 to 5 h | |
| **Together** | **39 to 47 h**, and the evenings for the orders | |

That is five or six full days, or about fifteen evenings. Keep two whole days free for each motor in chapter 9. The
brake test is an extra and not in the sum: two to three hours for each motor.

**Do chapters 6 and 7 while the parcels travel.** All they need is a computer, the small controller board
`TEENSY-4.1` and its cable, and most of it goes without the board, too.

## What it costs, and when

| When | What | About |
| --- | --- | --- |
| Today | Look at the robot, practice on the virtual rig | nothing |
| Before you order | The tools that you do not have | up to $520 |
| Chapters 2 and 3 | Everything for the rig: two motors, frame, electrics, with 8 % tax and $200 for shipping in the US | [$2,772, somewhere between $2,323 and $4,786](../../parts/rig.md#what-it-costs) |
| If you break a motor | One X4 | [$269](../../parts/rig.md#motors) |
| After chapter 9 | Nothing, before your numbers have said which motors the first leg gets | |

These prices were read in shops and search results, or estimated. No shop has made an offer. You can also begin smaller:
[chapter 2](02-order-the-rig.md#what-it-costs-and-what-can-wait) shows what can wait.

**You keep the rig,** for the first leg and for your next robot. Both motors, the frame, the load cell and most of the
electrics work again in the legs: [what works again](../steps.md#what-works-again-and-what-is-left-over). What the next
stages cost stands in [the stages and their costs](../steps.md).

**Buy no batteries now.** They come late, in stage 6, and have rules of their own for shipping and storing.

## Room and table

- **A sturdy table, 1.6 × 0.7 m (63 × 28 in) or larger,** its top at most 100 mm thick, so that the clamps fit. It
  stays occupied for weeks.
- On it stand, from right to left: the rig (0.6 m wide, 15 kg with its disc), the electronics box (500 × 400 × 200 mm)
  with its door that opens downward and needs 400 mm, the 48 V supply, and the computer.
- **Two outlets.** One is for the power strip, which carries both supplies. Its one switch takes the power from both at
  once. They take up to about 600 W (estimated), so do not put a heater on the same circuit. The other outlet is for
  the computer, because it has to keep running when you switch the strip off.
- A dry room with good light and a door that shuts. The way to the switch of the strip stays free.
- A place outdoors, away from flames, to spray two plates black.
- **Later, for the leg:** a free floor of 2.7 × 2.4 m around the table, where nobody walks while it has power.

## People, animals, neighbors

- **Find your second person now.** From the first 48 V on (chapter 5, part F), somebody else is within earshot and
  knows the red button and the switch of the strip. For the leg it has to be a second adult in the same room.
- **Children and animals stay out** whenever a motor has power. If you cannot shut a door between them and the rig, do
  not begin: [who should not build this](../../SAFETY.md#who-should-not-build-this).
- **Neighbors:** saw and drill by day. How loud the motors are, nobody knows yet. One test listens to them and needs a
  quiet room.

## Tools

This is everything that chapters 2 to 9 use and that does not come with [the order](../../parts/rig.md). "First in" is
the chapter that needs it first.

**Prices:** one with a link was read in a search result between 24 and 27 December 2026, the others are estimated. They
are for the cheapest tool that will do.

### For screws

| Tool | It must | First in | About |
| --- | --- | --- | --- |
| Hex keys, metric | be 2.5, 3, 4, 5 and 6 mm, with a long leg of 60 mm or more | 4 | [$11, Home Depot](https://homedepot.com/p/TEKTON-1-5-10-mm-Long-Arm-Ball-End-Hex-Key-Wrench-Set-9-Piece-25271/205539287) |
| **Small torque tool,** a screwdriver or a wrench | go from 1.2 to 2 N·m or further, with bits of 2.5 and 3 mm. The set behind the link names no 2.5 mm bit: buy one extra | 4 | [$65, Zoro](https://www.zoro.com/neiko-025-in-drive-torque-screwdriver-set-for-hvac-and-gunsmiths-20-bits-10-50-in-lbs-range-10573b/i/G322983057/) |
| **Torque wrench** | go from 5 to 20 N·m or further, with a 5 mm bit, and a 6 mm bit that is free for 25 mm | 4 | [$50, Home Depot](https://www.homedepot.com/p/TEKTON-1-4-in-Drive-Click-Torque-Wrench-20-200-in-lb-24320/205539233), and $10 for the bits |
| Wrenches | be 7 and 13 mm for chapter 4. For chapter 5: 8 mm, 10 mm, and an adjustable one that opens to 30 mm | 4 | $15 |
| Screwdrivers | be Phillips PH1 and PH2, flat 0.4 × 2.5 mm, and one that fits your wood screws | 4 | $10 |
| Hammer | | 4 | $10 |

**Do not save on the two torque tools.** The small screws hold the motors by friction alone, and too much ruins the
threads in the motor. Tools in the US are marked in inch-pounds:

| N·m | Inch-pounds (in-lb) |
| --- | --- |
| 1.2 | 10.6 |
| 2 | 17.7 |
| 5 | 44 |
| 6 | 53 |
| 10 | 89 |
| 20 | 177 |

If your small tool clicks only at every 5 in-lb, take 10 and 15: the screws still hold (calculated).

### To drill, saw and file

| Tool | It must | First in | About |
| --- | --- | --- | --- |
| Drill | take bits of up to 10 mm, or bits with a thinner shank | 4 | [$100, Home Depot](https://www.homedepot.com/p/BLACK-DECKER-20V-MAX-Lithium-Ion-Cordless-3-8-in-Drill-and-Project-Kit-with-1-1-5Ah-Battery-Charger-and-Kit-Bag-LDX120PK/204067339) |
| Metric drill bits for steel, which drill wood too | go from 1 to 10 mm or further, in steps of 0.5 mm. For a size in between, such as 3.2 mm, take the next larger one | 3 | [$31, Walmart](https://www.walmart.com/ip/EBTOOLS-25Pc-Set-1mm-13mm-Twist-HSS-High-Speed-Cobalt-Steel-Metric-Drill-Bit-Tool-Kit-Metal-Twist-Drill-Bit/616560985) |
| Step drill, a cone with steps | go through 2 mm of steel, with 12 steps from 3/16 to 7/8 in: 12.7, 15.9, 20.6 and 22.2 mm are among them. Many others jump from 19 to 22 mm, and three holes need 20.5 mm | 5 | [$10, Zoro](https://www.zoro.com/neiko-steel-spiral-quick-change-step-drill-bit-for-metal-12-sizes-in-1-step-bit-unibit-10180a/i/G321697436/) |
| Flat file, half-round file, center punch, countersink, small hacksaw | | 3 | $20 |
| Wood saw, sharp knife, fine emery cloth, emery paper 120 grit | | 4 | $20 |
| Hacksaw with 24 teeth per inch, or a miter saw with a blade for aluminium | *only if you saw the profiles yourself.* The two clamps of the order hold the bar | 4 | $15 |
| M6 tap with its wrench, a drop of oil | *only if the shop did not cut the six threads of the face plate.* Its hole has to be 5.0 mm, not larger | 3 | $10 |

### To measure

| Tool | It must | First in | About |
| --- | --- | --- | --- |
| Calipers | open to 150 mm (6 in) and show millimeters | 2 | $25 |
| Multimeter, and one test lead with a clip | beep, test diodes, show 0.1 Ω and 60 V DC. "CAT II 300 V" or better is printed beside its sockets | 2 | $30 |
| Tape measure of 1 m or more, steel ruler of 300 mm, try square of 100 mm | | 4 | $20 |
| Scale | show 10 g and carry 5 kg. For chapter 9 it carries 25 kg, or you weigh in pieces | 4 | $25 |

### For wires

| Tool | It must | First in | About |
| --- | --- | --- | --- |
| Crimping tool for insulated lugs, red and blue | have a ratchet | 5 | $20 |
| Wire stripper, side cutters | strip 26 to 14 AWG. That is the size of a wire: the smaller the number, the thicker the wire | 5 | $20 |

The tool for the other wire ends comes with `FERRULE-KIT`, a part of the order.

### To protect you

| Tool | What counts | First in | About |
| --- | --- | --- | --- |
| Safety glasses | for you and for whoever helps | 4 | $5 |
| Fire extinguisher for electrical equipment | in the US with the letter C, such as ABC | 5 | [$27, Target](https://target.com/p/first-alert-dhome1-designer-home-multipurpose-abc-rechargeable-fire-extinguisher-gray/-/A-13794210) |
| Sturdy shoes | the steel disc weighs 3.8 kg | 4 | |

**All of it together: about $520,** without the two lines that begin with "only if". If you have metric hex keys, a
drill and the usual toolbox in the house: about $330.

### Small things

| Chapter | What |
| --- | --- |
| 2 | To test what arrives: a 9 V battery, pliers, a pot of boiling water, a sewing needle |
| 4 | Pencil, paint pen, masking tape, rubbing alcohol, a little grease, dish soap, aluminium foil, a plastic card, waste wood |
| 5 | Vacuum cleaner, flashlight. Waste wood of one thickness for under the drill. The two clamps of the order hold what you drill, never a hand |
| 6 | A computer with 4 processor cores and 8 GB of memory, best with [Ubuntu 24.04](06-set-up-the-computer.md#which-computer) |
| 8 | A felt pen that writes on metal |
| 9 | Colored tape, a phone that records sound, three weights of about 5, 10 and 20 kg, each on a string. Water canisters are fine. And something to hang them from, one at a time: a hook in a ceiling beam, or a pull-up bar, made for 50 kg or more. Not in plasterboard, not a lamp hook, and not on the rig |

## How to read a drawing

Each part that a shop makes for you has a PDF in [`machine/rig/`](../../machine/rig/). They all follow one pattern:

![The lever arm as an example, with the five marks that the list below explains](../images/guide/drawing.svg)

1. **The red cross is the zero point** of this view, at its lower left corner.
2. **Every hole has a name.** The same letter means the same kind of hole.
3. **The table says where it is and how large.** C1 lies 160 mm to the right of the red cross and 50 mm up. "Ø8.4
   through" is a hole of 8.4 mm that goes right through. "M6 through" is one with a thread.
4. **From where you look, and the scale.** Never measure on the paper: take the numbers.
5. **Number, name, material, thickness, finish, how many.** All lengths are millimeters. One inch is 25.4 mm.

The files with the same name beside it are for the shop: STEP is the exact shape, DXF the outline for the laser.
[Chapter 3](03-order-made-parts.md) says which one goes where.

## Names and numbers

| You see | It means |
| --- | --- |
| `TR-R-121` | A part that this project designed, here the lever arm. Its drawing has the same number |
| `ISO4762-M8x16-8.8` | A part that you buy, here a screw by the standard ISO 4762: thread M8, 16 mm long, strength 8.8 |
| Drive | A motor with its gear and its electronics in one housing. In this guide "motor" means the same |
| X4, X6 | The two drives that the rig compares: `RMD-X4-P36-36-E-L` and the larger `RMD-X6-P20-60-E`. [How to tell them apart](04-build-the-rig.md#before-you-start) |
| Wire 104 | Every wire has a number, and carries it at both ends |
| `K1: 13` | Terminal 13 of part K1. [More about wires and their colors](05-wire-the-rig.md#how-to-read-the-pictures-and-tables) |
| T22, V31 | A check with the meter: T without power, V with power |
| OL | What the meter shows when no current gets from one probe to the other. Some meters show a single 1 at the left edge |
| C, NO and NC | The contacts of a button or a relay. C belongs to both others. NO is open until somebody presses the button or the relay switches on. NC is closed until then |
| Ferrule | A small metal sleeve, crimped onto the bare end of a wire, so that no strand stands out |
| Gland | A nut with a rubber ring that holds a cable in the wall of the box. Nobody can pull the cable out |
| Grommet | A soft rubber ring in a hole. It keeps the sharp edge away from the cable |
| DIN rail | A steel rail, 35 mm wide, onto which parts for electrics boxes clip |
| N (newton) | A force. 10 N are the weight of 1 kg |
| N·m | A torque, how hard something turns. 1 N·m is the weight of 100 g at the end of a lever of 1 m |

TR stands for this Triceratops. The letter after it says where the part belongs: R motor rig, S stand of the leg, L leg,
H head, E electrics. [The order list](../../parts/rig.md) explains every part that you buy, and says what may take its
place.

**How sure is a number?** The pages always say it:

| Word | It means |
| --- | --- |
| measured | on a real part. **So far nobody has measured anything** |
| maker | from the maker's data sheet or shop |
| calculated, simulated | our own arithmetic, or a model on the computer |
| estimated | experience, or a good guess |

## Keep notes

Put a paper notebook beside the rig. When something does not work three weeks later, it is worth more than your memory.
Write down, with the date:

- what arrived, with a photo of each label, and the serial numbers of the motors
- what differs from the guide: another name on a terminal, a hole that you had to open
- the value of each check in chapter 5, not only a tick
- each stop that nobody asked for, and what you found
- a photo after each step, and always before you close the box

The programs of chapter 9 keep their own record in [`bench_data/`](../../bench_data/README.md).

## When you are stuck

1. **Power off.** Then read the step again from its start. Is it the right part, and the right way round?
2. Look at the end of the chapter: several have a table of what goes wrong and why.
3. Look whether [somebody has asked before](https://github.com/mesozoic-labs/triceratops-robot/issues?q=is%3Aissue).
4. [Open an issue](https://github.com/mesozoic-labs/triceratops-robot/issues/new/choose), form "A step did not work".
   It asks for the step, what you expected and what you saw. It is public, so leave out your address and order numbers.
5. Leave the power off until you have an answer. It can take some days.

**A sentence that you had to read three times is a fault of the guide.** Tell us that, too.

## Check before you go on

- [ ] You have read [SAFETY.md](../../SAFETY.md), and none of its reasons against it is yours.
- [ ] You have practiced on the [virtual rig](06-set-up-the-computer.md#part-b-practice-on-the-virtual-rig), and pressed
  its red button while the motor turned.
- [ ] A second person has said yes, also for the long days of chapter 9.
- [ ] The table is large and stiff enough, and there is a door to shut.
- [ ] Every tool is there, or you know where it comes from.
- [ ] The money is there, also if it gets dearer, and nobody needs it for anything else.

Next: [2. Order the rig](02-order-the-rig.md)
