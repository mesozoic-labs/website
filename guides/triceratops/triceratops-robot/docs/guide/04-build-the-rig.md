# 4. Build the motor rig

**You need:** the bought parts from [chapter 2](02-order-the-rig.md) and the made parts from
[chapter 3](03-order-made-parts.md), counted and measured.

**Status, December 2026: designed and checked on the computer. Not bought, not built.**

**What you will have at the end:** a board on your table with one X4 on a black plate, a clear sheet in front of it and
a red stop button. Nothing is wired yet, so nothing can move by itself. Later tests add a steel disc, a lever arm with
a load cell, or a brake: steps 9 to 11. Then the X6 takes the place of the X4.

![The finished rig with an X4](images/rig/overview.png)

A **drive** is a motor with its gear and its electronics in one housing. The X4 and the X6 are the two drives that this
rig compares.

**Cost:** about $570 for everything in steps 1 to 10 except the two drives, which cost about $700. The brake of step 11
is an extra for about $32. Tax and shipping come on top. [The price list](../../cad/rig/README.md#prices) says which
prices were read and which are estimated.

**Time:** about five hours up to the last check, and one more if you saw the profiles yourself (estimated). The paint
dries overnight in between.

**Why it looks like this**, what it can take and how exact it is: [`cad/rig/README.md`](../../cad/rig/README.md).

| Step | What you do | Time (estimated) |
| --- | --- | --- |
| [Cut](#cut-the-profiles) | Saw six pieces of profile, if no shop has done it | 60 min |
| [The day before](#the-day-before-paint-the-drive-plates) | Paint the two drive plates | 30 min, then overnight |
| [1](#step-1-the-board) | Board, battens and two rails | 75 min |
| [2](#step-2-the-posts) | Two posts | 20 min |
| [3](#step-3-the-insulators) | Four insulators | 25 min |
| [4](#step-4-the-drive-on-its-plate) | The drive on its plate | 15 min |
| [5](#step-5-spacers-and-face-plate) | Spacers and face plate | 25 min |
| [6](#step-6-the-drive-on-the-posts) | The drive on the posts, temperature sensors | 20 min |
| [7](#step-7-the-clear-sheet) | The clear sheet | 20 min |
| [8](#step-8-table-stop-button-tape-earth-screw) | Table, stop button, tape, earth screw | 30 min |
| [Check](#check-before-you-go-on) | Eleven checks | 15 min |
| [9](#step-9-the-steel-disc-setup-b) to [11](#step-11-the-brake-setup-c-an-extra) | Only when a test asks for it | 20 to 60 min each |
| [The X6](#put-the-x6-on-the-rig) | After the tests with the X4 | 40 min |

## Safety

- **Do not connect a drive to power in this chapter.**
- **The drives crush fingers.** At the lever arm an X6 can press with up to 545 N, the weight of 56 kg.
- **The steel disc weighs 3.8 kg.** Wear sturdy shoes, and keep your fingers out from under it.
- **Cut plates and profiles have sharp edges.** File them blunt before you handle them. Wear safety glasses when you
  saw, drill or file.
- **What you drill or saw is held by the clamps, never by a hand.** A drill can catch and tear the part around. No
  gloves at the drill: it winds them up.
- **Never hammer on a drive** or on anything that is screwed to it. A blow can mark the balls of its bearing.
- **Do not force parts together.** If two holes do not line up, stop and compare the part with its drawing in
  [`machine/rig/`](../../machine/rig/). Do not pull it straight with the screws.

**Rules for every test.** From chapter 5 on a drive can have power. Then these rules hold:

1. The clear sheet stands in its slots.
2. One adult sits in front of it, one hand free for the stop button. Nobody else is within reach of the rig.
3. No hand goes past the yellow tape.
4. **Before you reach behind the sheet:** press the stop button. Wait until everything stands still and the voltmeter in
   the door of the electronics box is dark. Then switch OUTPUT off at the supply. The button stays pressed until the
   sheet is back in its slots. With an X4 the disc can go on turning for 10 seconds or longer.
5. Sleeves are rolled up and long hair is tied back. No gloves, no scarf, no loose cable near the disc.
6. Nobody leaves the rig while a drive has power, also not during the long hold.
7. After a long test the motor and its plate can be up to 85 °C hot. **Wait until motor and plate both show less than
   45 °C** (the first two temperatures in the line of `watch.py`). That can take an hour. The brake disc has no sensor:
   give it that hour.

## Tools

| Tool | Size | Needed for |
| --- | --- | --- |
| Hex keys | 2.5, 3, 4, 5, 6 mm, long leg 60 mm or more | all screws |
| Small torque tool, a screwdriver or a wrench | 1.2 to 2 N·m or further, bits 2.5 and 3 mm | screws in the drives |
| Torque wrench | 5 to 20 N·m or further, bit 5 mm, and bit 6 mm with 25 mm of free length | arm, disc, M8 |
| Open-ended wrenches | 7 and 13 mm | locknut M4, all M8 nuts |
| Drill | wood bit 10 mm, bits 2.5 and 4.5 mm, countersink | board and battens |
| Hacksaw, or a miter saw | fine blade (24 teeth per inch), or a blade for aluminium | profiles, if you cut them yourself |
| Wood saw, hammer, screwdriver | | board, tee nuts, wood screws |
| Try square, steel ruler, tape measure | 100 mm, 300 mm, 1 m or more | posts, places on the board |
| Calipers | 150 mm | insulators, load cell, sheets, the disc's thickness |
| Scale | reads 10 g, for 5 kg or more. Chapter 9 needs 25 kg, or weighs in pieces | the disc |
| Multimeter | with a continuity beeper | stop button, earth |
| Safety glasses, waste wood | | drilling, sawing, filing |
| Flat file, fine emery cloth, emery paper 120 grit, sharp knife, pencil, paint pen, masking tape, rubbing alcohol, a little grease, dish soap, aluminium foil, a plastic card | | |
| Tap M6 with its wrench, drill 5.0 mm | | only if the shop left the six threads of the face plate to you |

All tools of all chapters, with prices: [chapter 1](01-before-you-start.md#tools).

You need a sturdy table, at least 1.6 × 0.7 m (63 × 28 in). The board takes 0.6 m at its right end. The electronics box
of chapter 5, its supply and the computer stand to the left of it. The table top may be up to 100 mm thick, so that the
clamps fit.

## How tight

<!-- made by cad/rig/build.py: tightening -->

| Screw | Where | Tool | Tighten to |
| --- | --- | --- | --- |
| M3 × 12, M3 × 14 | drive to its plate | 2.5 mm | 1.2 N·m |
| M3 × 20 | face plate to the X4 | 2.5 mm | 1.2 N·m |
| M4 × 20 | face plate to the X6 | 3 mm | 2 N·m |
| M4 × 20 | thermistor on the plate | 3 mm and 7 mm wrench | by hand, until the lug no longer turns |
| M6 × 20 | arm or disc to the face plate | 5 mm | 6 N·m |
| Set screw M8 × 20 | insulators to the posts | 4 mm | by hand: 9 mm must stick out |
| Insulator | on its set screw | your hand | as tight as you can |
| M8 × 16 | brackets, earth screw | 6 mm | 20 N·m |
| M8 × 16 | drive plate to the insulators | 6 mm | 10 N·m |
| M8 × 30 | in the wooden board | 6 mm | 5 N·m: the washer just starts to sink in |
| M8 × 40 | both ends of the load line | 6 mm and 13 mm wrench | 20 N·m |
| Thin nut M8 | load cell, center bolt | 13 mm wrench | 10 N·m, or firmly by hand |

<!-- end: tightening -->

US tools show inch-pounds (in-lb): 1.2 N·m are 10.6, 2 are 17.7, 5 are 44, 6 are 53, 10 are 89, 20 are 177.

Tighten screws that belong together crosswise, first lightly, then to the full value. The small screws of the drives
need a torque tool: they hold by friction alone, and too much ruins the threads in the drive.

**Slot nuts.** Lay the nut into the slot with its long side along the slot, press it in and tilt it until it sits behind
the lips. Or turn it onto its screw by two turns and slide it in from the end of the profile. Turn each screw in by hand
for three turns before you use a key. The nut is in right if it does not turn with the screw.

## Before you start

Check these first. A wrong part costs a day if you find it in step 5.

| Part | What must be right | If not |
| --- | --- | --- |
| X4 | Label `RMD-X4-P36-36-E-L`. Six threads M3 on a circle of 48 mm. In its output six threads M3 and three smooth holes of 3 mm, all on a circle of 26 mm. | Ask the shop. No other type fits these plates. |
| X6 | Label `RMD-X6-P20-60-E`. Ten threads M3 and two steel pins on a circle of 72.5 mm. In its output twelve threads M4 on a circle of 44 mm. | The shop may have sent the X6-P20-50-E-L. By the maker's 3D model it fits the same plates, but it is another motor. Ask for the right one: all numbers in this repository are for the P20-60. |
| Plates | 6 mm or 1/4 in thick, all alike. | |
| Spacers | 5 mm or 3/16 in thick. **With 1/4 in plates only 3/16 in.** The face plate and two spacers, laid on each other, are 15.2 to 16.2 mm thick. | Order new spacers. Longer screws would hit the bottom in the drives. |
| Face plate | An M6 × 20 turns through each of the six outer threads by hand. | Cut the threads: 5.0 mm drill, M6 tap, a drop of oil. |
| Holes in all plates | Each screw goes through by hand. | Open the hole with a drill of the size on the drawing, the plate clamped onto waste wood. |
| Load cell | Its body is 60 to 88 mm high, at most 53 mm wide and 18 mm thick, with a thread M8 at both ends that is 12 mm deep or more. | Another load cell |
| Corner brackets | 4 to 8 mm thick where the screws go through. | Thinner: put a washer M8 under the head of each M8 × 16. Thicker: M8 × 20 from a hardware store, two for each bracket. |
| Insulators | An M8 screw goes in for 9 mm or more, at both ends. | 8 mm will do: let the set screws in step 3 stick out by 8 mm, and use two washers in step 6. |

To measure a circle of holes, set the calipers to the outer edge of one hole and the inner edge of the hole opposite.

## Cut the profiles

Skip this if a shop has cut them to length. Two bars of 1 m make all six pieces:

![Two bars of 1 m and their six pieces](images/rig/cut-profiles.png)

| Bar | Pieces |
| --- | --- |
| 1 | 345, 345 and 250 mm |
| 2 | 320, 320 and 250 mm |

1. Mark the first length on the bar and draw the line around all four sides with the try square.
2. **Clamp the bar down.** Never hold it by hand under a power saw. Saw next to the line, on the side of the rest.
3. Mark the next piece only now, because the saw eats up to 3 mm at each cut.
4. File the edges blunt, inside the slots as well: the slot nuts must slide in from the end.

**Right when** each piece has its length to 1 mm, and the try square shows no gap wider than 0.5 mm across the ends of
the two 250 mm pieces. They stand on their ends. The other four may be a little slanted. **If a 250 mm piece is worse,**
file it, or cut a new one from a spare bar.

## The day before: paint the drive plates

The leg's plates will be anodized, and an anodized plate gives off heat as radiation. A bare one hardly does. On a bare
plate a drive would get about 35 % warmer, and it would look about 10 % weaker than it is. Matte black paint cools
nearly like the anodized plate. Skip this if your shop has anodized the plates, in any color.

Spray outdoors or with the window open, and keep flames away.

![Both faces of a plate, painted, with the tape still on](images/rig/step-00.png)

<!-- made by cad/rig/build.py: parts for step 0 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 1 | `TR-R-101` | Drive plate X4 |
| 1 | `TR-R-102` | Drive plate X6 |
| 1 | `PAINT-MATTE-BLACK` | Spray paint for metal, matte black, heat-proof to 100 °C or more, 1 can |

<!-- end: parts for step 0 -->

1. File all edges blunt. Wipe both plates with rubbing alcohol.
2. Find the face that will touch the drive. With the X4 both faces fit. With the X6 only one does: set the drive on the
   plate, its two pins in the two 5.6 mm holes, and turn it until ten threads lie behind ten holes. If you cannot find
   that place, turn the plate over. Write "drive" on that face with a pencil, close to the large hole.
3. Trace the drive on that face. Cover the round spot with masking tape, a little larger than the drive: 60 mm for the
   X4, 85 mm for the X6. The drive must sit on bare metal, because its heat goes out there.
4. On the other face cover a round spot of the same size, and a piece of 20 mm over each corner hole. Screws press
   there. Paint under a screw gives way, and the screw comes loose.
5. Spray both faces and the edges, two thin coats, as the can says. Hang the plates by a corner hole overnight.
6. Pull the tape off.

**Right when** the plates are evenly black and all the covered spots are bare. **If paint has crept under the tape,**
scrape it off with a plastic card and rub the spot with alcohol.

## Step 1. The board

![Where the six holes go](images/rig/step-01.png)

![The board from below: battens, four screws with large washers, two tee nuts](images/rig/step-01b.png)

<!-- made by cad/rig/build.py: parts for step 1 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 1 | `TR-R-141` | Base board |
| 2 | `TR-R-142` | Batten |
| 2 | `PROFILE-S8-40x40x320` | T-slot aluminium profile 40 × 40 mm, slot 8, light type, cut square to 320 ±0.5 mm |
| 4 | `SLOTNUT-S8-M8` | Slot nut M8 for slot 8, steel, the kind that goes in from the front (drop-in) |
| 4 | `DIN9021-M8` | Large washer M8, 24 × 8.4 × 2 mm (DIN 9021) |
| 4 | `ISO4762-M8x30-8.8` | Socket head screw M8 × 30, class 8.8 |
| 2 | `TEENUT-M8` | Tee nut M8 × 1.25 for wood, four prongs, barrel 9.5 mm across and 9 to 15 mm long |
| 1 | `PLYWOOD-18-610x610` | Plywood 18 mm (3/4 in), 610 × 610 mm (2 × 2 ft), birch or another flat kind |
| 1 | `LUMBER-19x64x1300` | Straight board, about 19 × 64 mm (1 × 3 lumber), 1.3 m or longer |
| 8 | `WOODSCREW-4x30` | Countersunk wood screw 4 × 30 mm (No. 8 × 1-1/4 in) |

<!-- end: parts for step 1 -->

1. Saw the board to 600 × 600 mm and the two battens to the same length. A board of 610 × 610 mm (2 × 2 ft) may stay as
   it is. Sand the edges.
2. Mark one edge as the front. Measure everything from the front left corner, as the first picture shows. Clamp the
   board to the table with a piece of waste wood underneath, so that it does not splinter, and drill six holes of 10 mm.
3. Turn the board over. Lay the battens along the left and the right edge, flush with the outside. Drill four holes of
   4.5 mm through each batten, sink them, and drill on into the board with 2.5 mm, 10 mm deep. Turn in the wood screws.
4. Hammer a tee nut into each of the two holes for the guard posts, from below, until its flange lies flat on the wood.
5. Stand the board on its front edge. Put a large washer on each of the four M8 × 30 and push them from below through
   the four rail holes. Turn a slot nut onto each, two turns, with its long side along the rail.
6. Slide one rail over the two nuts of each row. The rails touch each other. Both begin 175 mm from the left edge of the
   board.
7. Tighten the four screws from below to 5 N·m.

**Right when** the front rail is 300 mm away from the front edge at both ends, to 1 mm, and a ruler lies flat across
both rails. **If not,** loosen the four screws. The holes leave 1 mm to every side.

## Step 2. The posts

![Two posts on the back rail](images/rig/step-02.png)

<!-- made by cad/rig/build.py: parts for step 2 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 2 | `PROFILE-S8-40x40x250` | T-slot aluminium profile 40 × 40 mm, slot 8, light type, cut square to 250 ±0.5 mm |
| 4 | `BRACKET-S8-40` | Corner bracket 40 × 40 × 40 mm, die-cast, for 40 mm profile with slot 8 and M8 screws |
| 8 | `SLOTNUT-S8-M8` | Slot nut M8 for slot 8, steel, the kind that goes in from the front (drop-in) |
| 8 | `ISO4762-M8x16-8.8` | Socket head screw M8 × 16, class 8.8 |

<!-- end: parts for step 2 -->

1. Lay a post on the table. Screw a bracket to its left and to its right side: M8 × 16 and slot nut. Push the end of the
   post and the feet of both brackets against a flat piece of wood, so that they are level. Tighten to 20 N·m.
2. Put an M8 × 16 into the foot of each bracket and turn a slot nut onto it, two turns.
3. Slide both posts onto the back rail from its right end. The front rail stays free.
4. Set the left post 40 mm from the left end of the rail. Leave 90 mm between the two posts.
5. Press each post down and tighten its two screws to 20 N·m.

**Right when** the try square shows no gap at the front and at the side of each post, and a ruler across the front faces
of both posts shows no gap wider than 0.3 mm. **If a post leans,** loosen its brackets, set it again and tighten.

## Step 3. The insulators

The leg cools its drives only through a thin plate. The insulators keep the frame from cooling the drive better than the
leg will. Their height also makes the lever arm lie level later, so it comes from your load cell.

![The insulators on the posts](images/rig/step-03.png)

![One insulator pulled apart: post, slot nut, set screw, insulator, plate, washer, screw](images/rig/step-03b.png)

<!-- made by cad/rig/build.py: parts for step 3 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 4 | `INSULATOR-35-M8` | Busbar insulator 35 mm high, M8 inserts at both ends (sold as SM-35 M8), glass-filled polyester |
| 4 | `SLOTNUT-S8-M8` | Slot nut M8 for slot 8, steel, the kind that goes in from the front (drop-in) |
| 4 | `ISO4026-M8x20-45H` | Set screw M8 × 20, flat point, 45H |

<!-- end: parts for step 3 -->

1. Measure the height of the load cell's body, without rod ends. Work out the two heights:

   | Load cell | Middle of the lower insulators, above the rail | Middle of the upper insulators |
   | --- | --- | --- |
   | 76 mm | 96 mm | 226 mm |
   | any other | its height + 20 mm | 130 mm higher than the lower ones |

2. Put two slot nuts M8 into the front slot of each post.
3. Turn a set screw into each nut with the 4 mm key until **9 mm** stick out of the post. Measure with the calipers.
4. Turn an insulator onto each set screw until it sits on the post. Slide it to its height and tighten it lightly.
5. Take the painted plate `TR-R-101` as a gauge, without the drive. Screw it to the insulators by hand, with the four
   M8 × 16 and washers of step 6. Measure from its two upper corners down to the rail: both must be equal to 0.5 mm.
   Move the insulators until they are.
6. Mark each insulator's place on the post with a pencil. Take the plate off and tighten each insulator on its mark, by
   hand, as tight as you can.

**Right when** all four screws of the plate go in by hand again, and the plate touches all four insulators before you
tighten a screw. **If one gap is wider than 0.3 mm,** swap that insulator with another one, or lay a strip of aluminium
foil under it.

## Step 4. The drive on its plate

Start with the X4. Write down the type and the serial number of the drive first: later you cannot see the label.

![The X4, the drive plate, six washers and six screws](images/rig/step-04.png)

<!-- made by cad/rig/build.py: parts for step 4 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 1 | `TR-R-101` | Drive plate X4 |
| 1 | `RMD-X4-P36-36-E-L` | Drive MyActuator RMD-X4-P36-36-E-L |
| 6 | `ISO7089-M3-200HV` | Washer M3, 200 HV |
| 6 | `ISO4762-M3x12-12.9` | Socket head screw M3 × 12, class 12.9 |

<!-- end: parts for step 4 -->

1. Wipe the face of the drive and the bare spot of the plate with rubbing alcohol: only friction holds them together.
   Stand the drive on the table with its output up. Lay the plate over it, the face marked "drive" down. The small
   single hole near one edge shows which edge is the lower one.
2. The drive has two equal pairs of plugs on opposite sides. The large plug of a pair has two thick and two thin
   contacts, for power and for CAN, the drives' data line. The small one beside it stays empty. Turn the drive until its
   six threads lie behind the six holes, one pair of plugs points to the upper edge of the plate and the other one to
   the lower edge. Two smooth holes next to the threads stay empty.
3. Put a washer M3 on each M3 × 12 and turn all six in by hand for three turns. Tighten crosswise, first lightly, then
   to **1.2 N·m**. No threadlocker here.
4. Draw a line with the paint pen across each screw and its washer. A broken line will show you a screw that came loose.
5. **Cover the large plug that points down** with the cap `XT30-CAP` from the electronics, or wrap insulating tape
   around it. By the maker's drawing both large plugs are joined inside: as soon as the upper one gets 48 V, the lower
   one carries them too.

**Right when** you see no light between drive and plate, and the output turns by hand with an even, light resistance.
**If a screw does not start,** do not force it: compare the circle of holes with the table in
[Before you start](#before-you-start).

**The usual mistake:** an X4 fits in six positions, and it sits one hole too far. Then its plugs point to the side. With
the small single hole at the bottom, one large plug has to point straight up.

## Step 5. Spacers and face plate

The face plate stays on the drive in every test. The bolt in its middle centers the disc and the arm. Later it also
carries the spring of the brake.

![Pins, spacers, bolt, face plate and screws in front of the drive](images/rig/step-05.png)

<!-- made by cad/rig/build.py: parts for step 5 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 2 | `TR-R-111` | Spacer X4 |
| 1 | `TR-R-113` | Face plate |
| 1 | `ISO4017-M8x70-8.8` | Hexagon head screw M8 × 70, threaded up to the head (ISO 4017 or DIN 933), class 8.8 |
| 1 | `ISO4035-M8-04` | Thin nut M8, used as a lock nut |
| 6 | `ISO4762-M3x20-12.9` | Socket head screw M3 × 20, class 12.9 |
| 3 | `ISO8734-3x20` | Dowel pin 3 m6 × 20, hardened |
| 1 | `THREADLOCK-MEDIUM` | Threadlocker, medium strength (undone with hand tools), smallest bottle |

<!-- end: parts for step 5 -->

First on the table, away from the drive. No wrench gets to the thin nut later.

1. Only friction holds these plates on the output, so make them rough. Lay the emery paper flat on the table. Rub both
   faces of both spacers and one face of the face plate on it, ten strokes in one direction and ten across.
2. The rough face of the face plate is its back. Push the M8 × 70 through the middle hole from the back and turn the
   thin nut onto it from the front, loosely.
3. Lay both spacers on the back, so that the head sits in their six-sided holes. Push the three pins through spacers and
   face plate. Now all holes lie in line.
4. Push an M3 × 20 through all three plates, from the front. **3.8 to 4.8 mm** of it must stick out at the back. If it
   is more or less, the plates have the wrong thickness: see [Before you start](#before-you-start).
5. Tighten the thin nut with the 13 mm wrench, 10 N·m or firmly by hand. Take out screw and pins, take off the spacers.

Then on the drive, which still stands on the table with its output up:

6. Wipe the output, both spacers and the back of the face plate with rubbing alcohol.
7. Put the three pins into the three smooth holes in the output, by hand. They go 3 mm deep, 17 mm stick out. If a pin
   is tight, rub it thinner with fine emery cloth.
8. Put one spacer over the pins, then the other one, then the face plate. The head of the bolt drops into the six-sided
   holes. The six holes next to the pins lie over the six threads of the output.
9. Put a small drop of threadlocker on the tip of each M3 × 20 and turn all six in by hand. Hold the face plate with one
   hand and tighten crosswise, first lightly, then to **1.2 N·m**.
10. The pins stand out of the face plate by about 1 mm. Stick a strip of the polyimide tape of step 6 over each one, so
    that it cannot wander out.

**Right when** no gap is left between output, spacers and face plate, and the face plate turns by hand without touching
the drive plate. Hold a pencil tip still in front of its rim and turn it once: the gap to the tip changes by 0.3 mm at
most. **If it wobbles,** take it off and look for dirt or a burr.

Let the threadlocker cure for a day before a test with high torque.

## Step 6. The drive on the posts

![The plate on the four insulators](images/rig/step-06.png)

![Where the temperature sensors go, seen from behind](images/rig/step-06b.png)

<!-- made by cad/rig/build.py: parts for step 6 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 2 | `ISO7089-M4-200HV` | Washer M4, 200 HV |
| 1 | `ISO4762-M4x20-12.9` | Socket head screw M4 × 20, class 12.9 |
| 1 | `DIN985-M4-8` | Locknut M4, class 8 |
| 4 | `ISO7089-M8-200HV` | Washer M8, 200 HV |
| 4 | `ISO4762-M8x16-8.8` | Socket head screw M8 × 16, class 8.8 |
| 1 | `TAPE-POLYIMIDE-12` | Polyimide tape, 12 mm wide or more, heat-proof |

<!-- end: parts for step 6 -->

The three temperature sensors `NTC-10K-LUG` come with the electronics. If you do not have them yet, do points 1 and 4
later: both places stay in reach. The motor's own sensor sits inside the drive and cannot tell you how warm the plate
is.

1. Sensor 2: put a washer on the M4 × 20 and push it through the small hole below the drive, from the front. At the back
   put the ring of the sensor, a washer and the locknut on it. Tighten until the ring no longer turns, not more. The
   wires hang down.
2. Hold the plate against the insulators, drive to the back. Put a washer on each M8 × 16 and turn all four in by hand.
3. Tighten crosswise to **10 N·m**. The upper edge of the plate still lies level.
4. Sensor 1: stick a piece of polyimide tape on the round side of the drive, 14 mm behind the plate. Lay the ring flat
   on it and tape it down with a second piece.
5. Write 1, 2 and 3 on the free ends of the three sensor cables. Sensor 3 comes in step 7.

**Right when** the plate does not move when you push it, and the face plate turns freely. **If the plate is still loose
at 10 N·m,** a screw has hit the bottom of its insulator: put a second washer under it.

## Step 7. The clear sheet

The sheet is polycarbonate. Acrylic would shatter. **Keep threadlocker, brake cleaner and other solvents away from it:**
they crack it. Clean it with water and a drop of dish soap.

![The guard posts and the clear sheet above them](images/rig/step-07.png)

<!-- made by cad/rig/build.py: parts for step 7 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 2 | `PROFILE-S8-40x40x345` | T-slot aluminium profile 40 × 40 mm, slot 8, light type, cut square to 345 ±0.5 mm |
| 2 | `BRACKET-S8-40` | Corner bracket 40 × 40 × 40 mm, die-cast, for 40 mm profile with slot 8 and M8 screws |
| 2 | `SLOTNUT-S8-M8` | Slot nut M8 for slot 8, steel, the kind that goes in from the front (drop-in) |
| 2 | `ISO4762-M8x16-8.8` | Socket head screw M8 × 16, class 8.8 |
| 2 | `ISO7089-M8-200HV` | Washer M8, 200 HV |
| 2 | `ISO4762-M8x30-8.8` | Socket head screw M8 × 30, class 8.8 |
| 1 | `SHEET-PC-405x405x4` | Clear polycarbonate sheet 405 × 405 × 4 mm or 16 × 16 × 3/16 in, not acrylic |

<!-- end: parts for step 7 -->

1. On the table: screw a bracket to one side of each guard post, level with its lower end, M8 × 16 and slot nut,
   20 N·m. Once the post stands on the board, no key gets to this screw.
2. Stand each post in front of its tee nut, the bracket behind it. Put a washer on an M8 × 30 and turn it from above
   through the bracket into the tee nut.
3. Leave 384 mm between the posts. The slots in their inner sides face each other. Tighten to 5 N·m.
4. Peel the film off the sheet and break its sharp edges with emery cloth. Let it down into the two slots until it
   stands on the board.
5. Sensor 3 measures the air. Tape its wires to the back of the left guard post, so that the ring hangs free.

**Right when** you can lift the sheet out with two hands without jamming, and it stays in both slots when you push it to
the left and to the right. **If it jams or falls out on one side,** loosen one M8 × 30 and move that post by a
millimeter.

## Step 8. Table, stop button, tape, earth screw

The stop button `XALK178F` and two ring lugs M8 from the `LUG-KIT` come with the electronics. You fix them now.
[Chapter 5](05-wire-the-rig.md) connects them.

![Clamps, stop button and tape](images/rig/step-08.png)

![The earth screw pulled apart, seen from behind](images/rig/step-08b.png)

<!-- made by cad/rig/build.py: parts for step 8 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 2 | `SLOTNUT-S8-M8` | Slot nut M8 for slot 8, steel, the kind that goes in from the front (drop-in) |
| 4 | `DIN6797-A-M8` | Toothed lock washer M8, outside teeth (DIN 6797 A) |
| 2 | `ISO7089-M8-200HV` | Washer M8, 200 HV |
| 2 | `ISO4762-M8x16-8.8` | Socket head screw M8 × 16, class 8.8 |
| 2 | `CLAMP-F-150` | F-clamp that opens 150 mm (6 in) and reaches 60 mm (2-1/2 in) |
| 4 | `WOODSCREW-4x16` | Round-head wood screw 4 × 16 mm (No. 8 × 5/8 in) |
| 1 | `TAPE-WARNING-50` | Floor marking tape, yellow and black, 50 mm wide |

<!-- end: parts for step 8 -->

1. Lay the board on the right end of the table, its front edge level with the edge of the table. Set a clamp on each
   front corner, over the batten, and tighten it by hand.
2. Open the box of the stop button. Set its base on the board, the middle 465 mm from the left edge and 60 mm from the
   front edge. Turn in the 4 × 16 wood screws, as many as the base has holes. Close the box. Left-handed? Set it 135 mm
   from the left edge instead.
3. Stick the yellow tape on the board along the back edge, and along the left and the right edge from the guard post to
   the back.
4. The earth screw goes into the slot at the back of the back rail, 20 mm from its left end. The order from the rail
   outward: slot nut, toothed washer, ring lug, toothed washer, washer, head of the M8 × 16. Tighten to 20 N·m. Never
   leave the lug out: the screw would reach the bottom of the slot and hold nothing. The lug has no wire yet. Chapter 5
   takes it off once more and crimps the wire on.
5. **The front rail touches no other metal** that conducts. So it gets a screw of its own: the same again, with the second
   ring lug, in the slot on its top, 20 mm from its left end. In chapter 5 a short wire joins the two screws. The two posts
   of the clear sheet stand on wood and get no earth wire. Lay no cord of the lamp or of the 48 V supply against them.
6. Measure from the earth screw to the bare cut end of the back rail and of each of the two posts behind the drive: less
   than 0.5 Ω, after you take off what the meter shows with its tips together. The front rail follows in chapter 5.

**Right when** you can hit the stop button with your flat hand from where you sit, without leaning over. **If a post or
the back rail shows more than 0.5 Ω,** loosen its nearest screw, scratch the skin of the profile with the tip of a file
where the nut and the bracket press, and tighten again.

### The ways of the cables

The cables come with chapter 5. All of them come from the left. Lay them like this, so that none hangs in the space
between drive plate and clear sheet, and no pull reaches a plug.

![The cables, seen from behind and from the left](images/rig/step-08c.png)

| Cable | Way | Held by |
| --- | --- | --- |
| Motor lead | Up the back of the left post, then over to the upper large plug, with a loop as wide as your hand | Two cable ties around the post |
| Sensors 1 and 2 | Beside the motor lead | The same ties |
| Sensor 3 | Down the back of the left guard post | Yellow tape |
| Stop button | Along the front of the board, in front of the clear sheet | Yellow tape |
| Earth wire | Behind the rails to the earth screw. A short one from there around the left end of the rails to the front rail | The two earth screws |
| Load cell, in setups A and C | Down to the board and to the left, in front of the rails. Keep it a hand's width away from the motor lead: its signal is weak, and the lead would disturb it | Yellow tape |

The cable ties are in the `SMALL-SET` of the electronics.

## Check before you go on

Everything is still without power. Behind each line stands where to look if it is not true.

- [ ] You pushed the top of each post behind the drive as hard as a stuck door, and nothing moved or rocked. If not:
      clamps, brackets, step 2.
- [ ] The face plate turns by hand, one full turn, with the same light resistance all the way, and touches nothing. If
      not: steps 5 and 6.
- [ ] The paint lines on the six screws of the drive are unbroken. If not: 1.2 N·m and new lines.
- [ ] The large plug that points down is covered. If not: step 4.
- [ ] The sheet lifts out and comes down again without jamming, and stays in both slots when you push it aside. If not:
      step 7.
- [ ] Your hand on the stop button has more than a hand's width of room to the sheet. If not: step 8.
- [ ] Both pairs of contacts in the stop button are closed on the multimeter. Pressed they are open, and stay open until
      you turn the button back. If not: replace the button.
- [ ] From the earth screw to the back rail and to both posts the meter shows less than 0.5 Ω. If not: step 8, point 6.
      The front rail gets its wire in chapter 5.
- [ ] From a screw of the drive to the earth screw it shows more than 1 MΩ. If not: a screw, a wire or a tool bridges an
      insulator.
- [ ] You pulled at the board, and it did not move on the table. If not: the clamps.
- [ ] Behind the sheet lies no tool and no loose screw, and no cable hangs near the face plate.

Next: [chapter 5, wire the rig](05-wire-the-rig.md).

## Later: change the setup for a test

[Chapter 9](09-test-the-motors.md) says which setup a test needs. What stands now is the free setup: nothing sits on the
face plate.

**The lever arm of step 10 comes before the disc of step 9.** Only the arm shows how much torque an ampere makes. Until
the controller knows that, it allows an X4 3 N·m, an X6 6 N·m, and both 20 rpm, too little for the test with the disc.

Before every change:

1. Press the stop button. Wait until everything stands still and the voltmeter is dark. A voltmeter that was never lit
   proves nothing.
2. Switch OUTPUT off at the supply. Leave the button pressed.
3. After a long test: wait until motor and plate both show less than 45 °C, as in [rule 7](#safety).
4. Lift the clear sheet out.

After every change, turn the output by hand and look for anything that touches. Put the sheet back. Only then turn the
button back.

### Step 9. The steel disc (setup B)

The disc is the known inertia. The test compares how fast the drive speeds up with it and without it. Your own disc is
the reference, so weigh and measure it.

![Ring, disc and six screws in front of the face plate](images/rig/step-09.png)

<!-- made by cad/rig/build.py: parts for step 9 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 1 | `TR-R-114` | Ring |
| 1 | `TR-R-122` | Disc |
| 6 | `ISO4762-M6x20-8.8` | Socket head screw M6 × 20, class 8.8 |

<!-- end: parts for step 9 -->

1. Weigh the disc to 10 g. Measure its diameter D in two directions to 0.3 mm. No calipers that large? Lay a thin steel
   tape around the edge and divide the length by 3.1416. Measure the hole d in the middle, and with the calipers the
   thickness at four places, about 20 mm inside the rim, where the edge of the cut does not spoil it.

   **This checks your scale.** The disc has to weigh **0.629 kg for each millimeter** of its thickness, within 2 %. If
   not, take another scale before you weigh anything else. In chapter 9 the same scale weighs the weights for the load
   cell, and every torque rests on them.
2. Write down mass m, D and d. The disc's moment of inertia is m × (D² + d²) / 8, in kilograms and meters. The drawing
   gives 3.77 kg, 0.320 m and 0.0084 m, which makes 0.0483 kg·m². With 1/4 in steel it is 3.99 kg and 0.0511 kg·m². Your
   own numbers count.
3. Push two M6 × 20 from the front through opposite holes of the disc and hang the ring on their tips, behind the disc.
   Nothing else would hold it. Put the middle hole of the disc over the bolt, which then carries the weight, and turn
   these two screws in by hand.
4. Turn in the other four, all without washers. Hold the disc by its rim and tighten crosswise to **6 N·m**.

**Right when** the disc turns freely in front of the rails and its rim runs true to 2 mm. **If it wobbles more,** look
for dirt or a burr between disc, ring and face plate.

**The usual mistake:** the ring has been left out. Then disc or arm lies on the heads of the six small screws, not on a
flat face, and comes loose.

### Step 10. The lever arm and the load cell (setup A)

> [!CAUTION]
> **Never power a drive while the arm is fitted but not tied to the load cell.** The arm would whirl around with the
> full force of the drive.

Calibrate the load cell once, before you fit it: [part 2 of chapter 9](09-test-the-motors.md#part-2-the-load-cell).

![The lever arm, tied to the front rail through the load cell](images/rig/step-10.png)

![The load line pulled apart](images/rig/step-10b.png)

<!-- made by cad/rig/build.py: parts for step 10 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 1 | `TR-R-114` | Ring |
| 1 | `TR-R-121` | Lever arm |
| 6 | `ISO4762-M6x20-8.8` | Socket head screw M6 × 20, class 8.8 |
| 2 | `ROD-END-M8-MALE` | Rod end, male M8 right-hand thread, bore 8 mm, PTFE-lined and free of play (size SA8T/K) |
| 1 | `LOADCELL-S-50KG` | S-beam load cell, 50 kg, tension and compression, M8 × 1.25 threads, 60 to 88 mm high, at most 53 mm wide and 18 mm thick, 2 mV/V, error 0.1 % of full scale or better, safe overload 150 % |
| 2 | `ISO4035-M8-04` | Thin nut M8, used as a lock nut |
| 8 | `ISO7089-M8-200HV` | Washer M8, 200 HV |
| 2 | `ISO4762-M8x40-8.8` | Socket head screw M8 × 40, class 8.8 |
| 2 | `DIN985-M8-8` | Locknut M8, class 8 |
| 1 | `BRACKET-S8-40` | Corner bracket 40 × 40 × 40 mm, die-cast, for 40 mm profile with slot 8 and M8 screws |
| 1 | `SLOTNUT-S8-M8` | Slot nut M8 for slot 8, steel, the kind that goes in from the front (drop-in) |
| 1 | `ISO4762-M8x16-8.8` | Socket head screw M8 × 16, class 8.8 |

<!-- end: parts for step 10 -->

First the load line, on the table. Later there is no room for the wrenches.

1. Lay the load cell on its side, connect it and **read its zero**, while nothing presses on it. The same part says how.
2. Turn a thin nut onto each rod end, as far as it goes. Turn the rod ends into the load cell, both equally deep, until
   the middles of the two balls are 64 mm farther apart than the load cell is high: 140 mm with a cell of 76 mm. About
   10 mm of thread then sit in the cell at each end. The end with the cable goes down, to the bracket.
3. Look through both balls: their holes must point in the same direction. Tighten both thin nuts against the load cell
   with the 13 mm wrench, firmly by hand. Hold the cell at the block next to that nut. Do not twist one end of the cell
   against the other: that ruins it.
4. Screw the lower rod end to a bracket: washer and M8 × 40 from behind through the upright leg, then one washer, the
   ball, one washer, the locknut. **20 N·m.**

Then on the rig:

5. Hang the ring behind the arm on the tips of two M6 × 20, as with the disc in step 9. Put the arm over the bolt,
   pointing to the right, and turn all six M6 × 20 in. Hold the arm and tighten them crosswise to **6 N·m**.
6. Put an M8 × 16 into the foot of the bracket and turn a slot nut onto it, two turns. Slide it into the upper slot of
   the front rail from the right end, the load cell in front of the bracket.
7. Choose the hole in the arm: **110 mm** for an X4, **160 mm** for an X6. Set the middle of the bracket below it: 85 mm
   from the right end of the rail for the 110 mm hole, 35 mm for the 160 mm hole.
8. Push the other M8 × 40 with a washer from the front through the arm. Behind the arm follow three washers, the ball,
   one washer and the locknut. Hold the nut with the 13 mm wrench and tighten the screw to **20 N·m**.
9. Hold the try square on the rail next to the load line. When it stands upright to 2 mm, tighten the bracket to
   **20 N·m**.
10. Lead the load cell's cable down to the board and to the left, [as in the picture](#the-ways-of-the-cables). It must
    not touch the hot plate.

**Right when** the screw in the arm is as high above the rail as the bolt in the middle, to 3 mm, and you feel no play
and hear no click when you push and pull the end of the arm. **If it clicks,** a thin nut is loose or a rod end has
play. A rod end with play must be replaced, because it falsifies every reading near zero. **If the arm is not level,**
the insulators are too high or too low: step 3.

**The usual mistake:** the rod end sits in the other hole of the arm. Nothing looks wrong, but every torque that the
programs show is wrong by 30 % or more. 110 mm for an X4, 160 mm for an X6, unless chapter 9 names another one for a
test.

**If an X4 clicks in a test with high torque** and its angle at rest has moved by a degree or two, the face plate has
slipped on the output. Take it off, clean the faces and do step 5 again with six new M3 × 20: the old ones are bent.

### Step 11. The brake (setup C, an extra)

You need this only to find out what a drive holds while it turns slowly. The disc stands still, tied to the load cell. A
spring presses it on a ring of cork that turns with the drive.

![The disc as a brake](images/rig/step-11.png)

![The brake pulled apart](images/rig/step-11b.png)

<!-- made by cad/rig/build.py: parts for step 11 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 1 | `TR-R-122` | Disc |
| 1 | `CORK-COASTER-100x6` | Round cork coaster, 100 mm (4 in) across, 6 mm (1/4 in) thick, plain cork, not coated |
| 3 | `DIN9021-M8` | Large washer M8, 24 × 8.4 × 2 mm (DIN 9021) |
| 1 | `F8-16M` | Thrust ball bearing 8 × 16 × 5 mm |
| 1 | `DIESPRING-20x10x25-RED` | Die spring, red (heavy load, ISO 10243), for a 20 mm hole and a 10 mm rod, 25 mm long, about 216 N per mm |
| 3 | `DIN985-M8-8` | Locknut M8, class 8 |
| 2 | `ROD-END-M8-MALE` | Rod end, male M8 right-hand thread, bore 8 mm, PTFE-lined and free of play (size SA8T/K) |
| 1 | `LOADCELL-S-50KG` | S-beam load cell, 50 kg, tension and compression, M8 × 1.25 threads, 60 to 88 mm high, at most 53 mm wide and 18 mm thick, 2 mV/V, error 0.1 % of full scale or better, safe overload 150 % |
| 2 | `ISO4035-M8-04` | Thin nut M8, used as a lock nut |
| 8 | `ISO7089-M8-200HV` | Washer M8, 200 HV |
| 2 | `ISO4762-M8x40-8.8` | Socket head screw M8 × 40, class 8.8 |
| 1 | `BRACKET-S8-40` | Corner bracket 40 × 40 × 40 mm, die-cast, for 40 mm profile with slot 8 and M8 screws |
| 1 | `SLOTNUT-S8-M8` | Slot nut M8 for slot 8, steel, the kind that goes in from the front (drop-in) |
| 1 | `ISO4762-M8x16-8.8` | Socket head screw M8 × 16, class 8.8 |
| 1 | `TAPE-DOUBLE-SIDED` | Double-sided tape, thin (0.1 to 0.2 mm), 12 mm wide or more |

<!-- end: parts for step 11 -->

1. Lay the ring `TR-R-114` on the cork coaster as a pattern. Trace its inner hole, 56 mm, and cut it out with the knife.
2. Take disc, arm and ring off the face plate. Stick the cork ring onto the face plate with double-sided tape, level
   with its rim. It covers the six M6 threads: **no M6 screw goes in here.**
3. Wipe oil off the disc with rubbing alcohol. Put a little grease on the bolt where the disc will sit, because the bolt
   turns in it. Keep the grease away from the cork. Put the disc on the bolt, its single hole to the right.
4. Fit the load line of step 10, but through the single hole of the disc in place of the arm: washer and M8 × 40 from
   the front, behind the disc three washers, the ball, one washer, the locknut.
5. Put on the bolt, in this order: large washer, thrust bearing, large washer, spring, large washer, locknut.
6. Turn the locknut until the spring just touches. One turn more makes about 3.8 N·m, but cork differs, so the load cell
   has the last word. Expect about two turns for 8.5 N·m and three for 12 N·m. Never go beyond six: the spring would be
   pressed flat.
7. Turn the nut only while the drive has no power. Try it first with an X4 and one turn.

**Right when** the drive turns at 10 to 30 rpm and the load cell shows a torque that stays within a tenth. **If the
drive stands still,** the cork grabs: press the stop button and loosen the nut by half a turn. **If the torque keeps
falling,** the cork wears or gets hot: let it cool for an hour, then tighten by a quarter turn. After half an hour of
braking the disc can be 60 °C warmer than the room near the cork, and it has no sensor. Open a window when it smells.

### Put the X6 on the rig

![What is different with an X6](images/rig/change-x6.png)

**Give the X4 its number for the leg first:**
[part B of chapter 8](08-set-up-the-drives.md#later-part-b-the-number-of-its-place-in-the-leg). That is the last thing
before it leaves the rig.

1. Take the power off [as before every change](#later-change-the-setup-for-a-test), and wait until motor and plate show
   less than 45 °C. Take arm, disc or brake off. Unplug the motor lead and take the tape of sensor 1 off. Take out the
   four M8 × 16 at the corners and lift the plate off with its drive.
2. Take the six M3 × 20 out of the face plate and pull it off the X4 with its bolt. The threadlocker gives way with a
   firm turn of the key. Keep pins and spacers with the X4.
3. Wipe the X6 (0.82 kg) and its plate `TR-R-102` as in step 4, and screw them together. Only one face fits, the one
   marked "drive". The drive's own two pins go through the two 5.6 mm holes. Ten **M3 × 14** with washers, **1.2 N·m**.
   **Never put an M3 × 14 into the X4:** it would hit the bottom of the thread.
4. Rub the two spacers `TR-R-112` on the emery paper and wipe everything as in step 5, then put spacers and face plate
   on. The X6 needs no loose pins. Twelve **M4 × 20** with threadlocker go through the outer circle of small holes,
   **2 N·m**. As in step 5, 3.8 to 4.8 mm of them must stick out behind the spacers before you put them on.
5. Cover the large plug that points down, as in step 4. Move sensors 1 and 2 to the new drive and plate, as in step 6.
   Hang the plate on the four insulators, **10 N·m**. If an insulator has turned with its screw, tighten it again by
   hand first.
6. **Do not plug the motor lead in yet.** First do [part G of chapter 5](05-wire-the-rig.md#part-g-the-first-motor) with
   this motor as well, all eight points. It compares the plug, looks for a short circuit, and only then plugs the lead in.
   A plug with other contacts would get 48 V the wrong way round and destroy the motor.
7. In setup A the load line now goes to the 160 mm hole of the arm.

   ![Setup A with an X6: the load line sits farther out](images/rig/setup-a-x6.png)

**Right when** the same checks pass as in steps 4 to 6. The X6 is harder to turn by hand than the X4: take the face
plate with both hands.

## Later: after the tests

**Do not give any part away yet.** The X4 goes into the first leg and the X6 into the robot. The board, the profiles,
the brackets, the clear sheet, the load cell, two clamps and the steel disc become the stand for the first leg: [what
the stand takes from the rig](../../cad/stand/README.md#what-the-stand-takes-from-the-rig).

What is left is for whoever tests the next motor: [other motors on this
rig](../../cad/rig/README.md#other-motors-on-this-rig). That person needs a new frame, or you build the leg's stand from
new profiles and keep the rig whole.
