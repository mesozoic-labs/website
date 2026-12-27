# Build the leg stand

**Status, December 2026: designed and checked on the computer. Not approved for purchase, not bought, not built.**

**What you will have at the end:** a frame on your table that holds one hind leg, a plate that feels how hard its foot
presses, a clear sheet between the leg and the people, two red buttons, and a zone on the floor that nobody enters. The
leg comes after that: [chapter 11](../../docs/guide/11-build-the-leg.md) puts it together on this stand.

![The finished stand with the leg](../../docs/guide/images/stand/overview.png)

**Cost:** about $79 for everything that the [motor rig](../rig/README.md) does not give, and $18 more for the dial
gauge of the last test. Tax and shipping come on top. [The price list](README.md#prices) says which prices were read and
which are estimated.

**Time:** about six and a half hours up to the last check (estimated). The glue dries overnight in between.

**Why it looks like this**, what it can take and how exact it is: [README.md](README.md).

| Step | What you do | Time (estimated) |
| --- | --- | --- |
| [The rig](#take-the-rig-apart) | Take it apart and sort its parts | 40 min |
| [0](#step-0-the-wood-the-day-before) | Saw, drill and glue the wood | 2 hours, then overnight |
| [1](#step-1-the-board) | Board, rails, brackets of the guard | 40 min |
| [2](#step-2-the-posts) | Two posts of 1 m | 20 min |
| [3](#step-3-the-carriage) | The carriage that will hold the leg | 40 min |
| [4](#step-4-the-stop) | The stop under it | 10 min |
| [5](#step-5-the-clear-sheet) | The clear sheet | 20 min |
| [6](#step-6-load-cell-and-foot-plate) | Load cell and foot plate | 25 min |
| [7](#step-7-table-box-buttons-tape-earth) | Table, electronics box, red buttons, tape, earth | 60 min |
| [Check](#check-before-you-go-on) | Nine checks | 15 min |
| [8](#step-8-the-bar) | The bar, only for the last test | 20 min |
| [9](#step-9-the-extra-weight) | The extra weight, only when a test asks for it | 10 min |

"Left" and "front" depend on where you stand. So the four sides have names, here and in all pictures:

| Name | What is there |
| --- | --- |
| **toe side** | The toes point there. The electronics box stands there. |
| **heel side** | The other end |
| **guard side** | The clear sheet, and behind it the people. From here the toe side is on your left. |
| **post side** | The two high posts |

## Safety

- **Nothing here is connected to power.** All mains plugs are out until chapter 12 tells you to put them in.
- **Clamp the board to the table before the posts stand on it.** Without clamps the stand tips when somebody pushes at
  the top of a post with 5 kg.
- **The carriage falls when its screws are loose.** Before you loosen its four screws into the posts, a second person
  holds it, and the stop under it is tight. Keep your fingers out of the gap between carriage and stop.
- **Wear safety glasses** when you saw, drill or file. Cut profiles and sawn wood have sharp edges: file and sand them.
- **The rig's steel disc weighs 3.8 kg.** Wear sturdy shoes.
- **Do not force parts together.** If two holes do not line up, compare the piece with its drawing in
  [`machine/stand/`](../../machine/stand/).

## Tools

You have all of them from the rig, except the 9 mm drill and the candle.

| Tool | Size | Needed for |
| --- | --- | --- |
| Hex keys | 5 and 6 mm. The short arm of the 6 mm key is at most 38 mm long | all screws |
| Torque wrench | 5 to 25 N·m, bit 6 mm with 25 mm of free length | screws M8 |
| Small torque wrench or torque screwdriver | up to 6 N·m, bit 5 mm | screws M6 of the earth |
| Open-ended wrench | 13 mm | nuts M8, bolt of the extra weight |
| Drill | wood bits 9 and 10 mm, bits 2.5 and 4.5 mm, countersink | wood |
| Saw | any that cuts straight in 18 mm plywood | wood |
| Try square, steel ruler, tape measure, calipers | | |
| Crimp tool for insulated lugs, wire stripper | up to 2.5 mm² (14 AWG) | earth wire |
| File, emery paper 120 grit, screwdriver, pencil, masking tape, a candle, weights or clamps for the glue | | |

## How tight

<!-- made by cad/stand/build.py: how tight -->

| Screw | Where | Key | Tighten to |
| --- | --- | --- | --- |
| M8 × 16 | every bracket | 6 mm | 20 N·m |
| M8 × 30, M8 × 40 | everything that presses on wood | 6 mm | 5 N·m: the large washer just starts to sink in |
| thin nut M8 | between rod end and load cell | 13 mm wrench | 10 N·m, or firmly by hand |
| M8 × 70 | extra weight | 13 mm wrench | 10 N·m |
| M6 × 12 | earth | 5 mm | 6 N·m |
| M6 × 12 | leg on the carriage, chapter 11 | 5 mm | 10 N·m |

<!-- end: how tight -->

Tighten screws that belong together one after the other, first lightly, then to the full value.

**The four screws of the carriage into the posts** sit in a gap where no torque wrench fits. Put the short arm of the
6 mm key into the screw and pull at the long one. 20 N·m are a pull of 23 kg at the end of the bare key. With a piece of
tube over the long arm, so that you pull 200 mm from the screw, 10 kg are enough. A luggage scale shows you how that
feels.

**Slot nuts.** Lay the nut into the slot with its long side along the slot, press it in and tilt it until it sits behind
the lips. Or turn it onto its screw by two turns and slide it in from the end of the profile. Turn each screw in by hand
for three turns before you use a key. The nut is in right if it does not turn with the screw.

## Before you start

| What | What must be right | If not |
| --- | --- | --- |
| The rig | Its last test is done and its results are saved. | Wait: the stand needs its parts. Or [buy them again](README.md#what-the-stand-takes-from-the-rig) and keep the rig. |
| Room | A free floor of 2.7 × 2.4 m for the zone, and behind its guard side room for a small table with the computer | A wall may stand inside the zone. Leave 0.6 m between it and the table: you work on the post side. |
| Table | Sturdy, at least 1.6 × 0.7 m (63 × 28 in), its top at most 100 mm thick | Another table. Or put the box on a second one beside it. |
| Load cell | 60 to 88 mm high, with a thread M8 at both ends that is 12 mm deep or more | The stand is not made for other ones. |
| Slot nuts M6 | They go into the slot of your profiles from the front, and an M6 × 12 turns in by hand. | Order others: four of them hold the leg. |
| New plywood | 17 to 19 mm thick (3/4 in is fine) and flat | Another panel: a bent foot plate rocks. |

## Take the rig apart

1. Press the red button, switch OUTPUT off, and wait until the voltmeter in the door of the electronics box is dark.
   Pull both mains plugs.
2. Unplug the drive, the load cell and the temperature sensors. Set the electronics box aside:
   [chapter 12](../../docs/guide/12-wire-the-leg.md) uses it again.
3. Pull the clear sheet out. Take arm, disc or brake off, and the load cell with its two rod ends out of its line.
4. Take the plate with the drive off its four insulators. The X4 goes into the leg.
5. Take posts, guard posts and rails off the board. The two battens stay under it, and the two tee nuts may stay in.
6. Sort what is left into cups. For the stand you need 10 corner brackets, 25 slot nuts M8, 20 screws M8 × 16, 10 M8 ×
   30, 3 M8 × 40, 14 large washers and 10 normal ones. [The whole list](README.md#what-the-stand-takes-from-the-rig) has
   the small rest.

## Step 0. The wood, the day before

One panel of 610 × 610 mm gives all new pieces of plywood:

![Where the pieces lie on the panel](../../docs/guide/images/stand/saw-plan.png)

![Foot plate, bar and stop, glued](../../docs/guide/images/stand/step-00.png)

<!-- made by cad/stand/build.py: parts for step 0 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 1 | `TR-S-103` | Strip |
| 3 | `TR-S-108` | Spacer |
| 1 | `TR-S-102` | Foot plate |
| 1 | `TR-S-104` | Base of the bar |
| 2 | `TR-S-109` | Foot of a stop button |
| 3 | `TR-S-105` | Layer of the bar |
| 1 | `TR-S-106` | Stop, beam |
| 2 | `TR-S-107` | Stop, block |
| 2 | `TR-S-110` | Foot of the electronics box |
| 1 | `PLYWOOD-18-610x610` | Plywood 18 mm (3/4 in), 610 × 610 mm (2 × 2 ft), birch or another flat kind |
| 1 | `GLUE-WOOD` | Wood glue, white or yellow, smallest bottle |
| 13 | `WOODSCREW-4x30` | Countersunk wood screw 4 × 30 mm (No. 8 × 1-1/4 in) |
| 1 | `LUMBER-19x64x1300` | Straight board, about 19 × 64 mm (1 × 3 lumber), 1.3 m or longer |

<!-- end: parts for step 0 -->

1. Draw the pieces on the panel as in the first picture. Saw the two long cuts first, from edge to edge: one above the
   strip `TR-S-103`, one above the foot plate. Then cut each of the three rows into its pieces. Saw beside the line, so
   that each piece keeps its size to 1 mm.
2. Saw two pieces of 600 mm from the straight board: the feet `TR-S-110` of the electronics box.
3. Drill these holes of 9 mm, with a piece of waste wood underneath:

   | Piece | Holes | Where |
   | --- | --- | --- |
   | Strip `TR-S-103` | 2 | 20 mm from both ends, 25 mm from one long edge. This edge will be the lower one. |
   | Base `TR-S-104` | 4 | 39 mm from the two short edges, 20 mm from the two long ones |
   | Beam `TR-S-106` | 2 | 20 mm from both ends, in the middle of the width |
   | Spacers `TR-S-108` | 1 each | in the middle |

4. Sand all edges. Of one layer `TR-S-105` round a long edge to a radius of 2 to 3 mm: the sole of the leg will hit it.
5. **Foot plate.** Stand the strip on the table, the edge nearer to its holes down. Spread glue on its upper edge and
   lay the foot plate `TR-S-102` on it with one of its 360 mm edges, flush with the outer face of the strip. The strip
   sticks out by 52 mm at both ends. Two blocks `TR-S-107` on edge hold the other side of the plate at the same height.
6. Drill three holes of 4.5 mm through the plate, 9 mm from this edge: one in the middle and one 20 mm from each end of
   the plate. Sink them, drill on into the strip with 2.5 mm, 10 mm deep, and turn in three wood screws 4 × 30.
7. **Bar.** Glue the three layers `TR-S-105` on the base `TR-S-104` and on each other: 130 mm from one short edge of the
   base, 10 mm from the other, and 36 mm from both long ones. The layer with the round edge is the top one, and this
   edge looks to the side with the 130 mm. Put two wood screws 4 × 30 into each layer, sunk 2 mm deep, and never one
   above another.
8. **Stop.** Glue the two blocks `TR-S-107` on each other and on the middle of the beam `TR-S-106`, 43 mm from both
   ends, the upper edges of all three in one line. Put two wood screws 4 × 30 into each block, sunk 2 mm deep.
9. Lay weights on everything, or clamp it, until the next day.
10. **Cross.** Lay the foot plate in front of you with the strip toward you: the heel side is on your right. Draw a
    cross on it, 160 mm from the right edge and 202 mm from the edge with the strip. The foot will stand on it.

**Right when** the try square shows a right angle between foot plate and strip, and the base of the bar does not rock on
a flat table. **If the base rocks,** sand its underside: it must lie flat on both rails.

## Step 1. The board

The rig's board gets seven new holes. Its old front edge becomes the toe side.

![Seven new holes, from above](../../docs/guide/images/stand/step-01.png)

![Rails, stud and two brackets on the board](../../docs/guide/images/stand/step-01b.png)

![The same board from below](../../docs/guide/images/stand/step-01c.png)

<!-- made by cad/stand/build.py: parts for step 1 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 1 | `TR-S-101` | Base board |
| 2 | `TR-R-142` | Batten |
| 2 | `PROFILE-S8-40x40x320` | T-slot aluminium profile 40 × 40 mm, slot 8, light type, cut square to 320 ±0.5 mm |
| 4 | `SLOTNUT-S8-M8` | Slot nut M8 for slot 8, steel, the kind that goes in from the front (drop-in) |
| 8 | `DIN9021-M8` | Large washer M8, 24 × 8.4 × 2 mm (DIN 9021) |
| 4 | `ISO4762-M8x30-8.8` | Socket head screw M8 × 30, class 8.8 |
| 3 | `ISO4762-M8x40-8.8` | Socket head screw M8 × 40, class 8.8 |
| 1 | `ISO4035-M8-04` | Thin nut M8, used as a lock nut |
| 2 | `BRACKET-S8-40` | Corner bracket 40 × 40 × 40 mm, die-cast, for 40 mm profile with slot 8 and M8 screws |
| 2 | `ISO7089-M8-200HV` | Washer M8, 200 HV |
| 2 | `DIN985-M8-8` | Locknut M8, class 8 |

<!-- end: parts for step 1 -->

1. Stand in front of the board's old front edge and write the new names on its edges: this one is the toe side, on your
   right is the guard side, on your left the post side, and the far one is the heel side. The two battens lie under the
   guard side and the post side.
2. Measure from the edge of the heel side and from the edge of the post side, as in the first picture. Drill the four
   holes for the rails with 10 mm and the other three with 9 mm. The rig's old holes stay empty.
3. Stand the board on the edge of the heel side. Put a large washer on each of the four M8 × 30 and push them from below
   through the rail holes. Turn a slot nut onto each, two turns, with its long side along the rail.
4. Slide a rail over the two nuts of each row. Both rails end 99 mm from the edge of the post side, and 82 mm are free
   between them. Tighten the four screws from below to 5 N·m.
5. **Stud for the load cell.** Push an M8 × 40 with a large washer from below through the hole between the rails. On top
   follow a large washer and a thin nut. Tighten to 5 N·m. 14 mm of thread stand out over the nut.
6. **Guard.** Screw the two corner brackets on: M8 × 40 with a washer from above, a large washer and a locknut below.
   The upright face of each looks to the guard side and is 542 mm from the edge of the post side. Lay a straight piece
   of wood along both faces and tighten to 5 N·m.

**Right when** the gap between the rails is 82 mm at both ends, to 1 mm, and a ruler lies flat across both.
**If not,** loosen the four screws. The holes leave 1 mm to every side.

**You have a new board?** Cut it and its battens as in [step 1 of the
rig](../../docs/guide/04-build-the-rig.md#step-1-the-board), but leave out the rig's six holes.

## Step 2. The posts

**First clamp the board.** Lay it on the heel-side end of the table. Its edges on the heel side and on the guard side
are flush with the edges of the table, and 1 m of the table stays free on the toe side. Set two F-clamps at two corners
across from each other: one on the guard side near the toe side, one on the heel side near the post side. Under both
lies the end of a batten.

![The two posts on the rails](../../docs/guide/images/stand/step-02.png)

<!-- made by cad/stand/build.py: parts for step 2 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 2 | `PROFILE-S8-40x40x1000` | T-slot aluminium profile 40 × 40 mm, slot 8, light type, cut square to 1000 ±0.5 mm |
| 4 | `BRACKET-S8-40` | Corner bracket 40 × 40 × 40 mm, die-cast, for 40 mm profile with slot 8 and M8 screws |
| 8 | `SLOTNUT-S8-M8` | Slot nut M8 for slot 8, steel, the kind that goes in from the front (drop-in) |
| 8 | `ISO4762-M8x16-8.8` | Socket head screw M8 × 16, class 8.8 |
| 2 | `CLAMP-F-150` | F-clamp that opens 150 mm (6 in) and reaches 60 mm (2-1/2 in) |

<!-- end: parts for step 2 -->

1. Lay a post on the floor. Screw a corner bracket to its guard side and one to its post side: M8 × 16 and slot nut.
   Push the end of the post and the feet of both brackets against a flat piece of wood, so that they are level. Tighten
   to 20 N·m.
2. Put an M8 × 16 into the foot of each bracket and turn a slot nut onto it, two turns.
3. Slide each post onto its rail from the post side until its bracket is flush with the end of the rail.
4. Tighten the four screws of the feet only by hand. The carriage of step 3 gives the posts their distance.

**Right when** both posts stand upright, 82 mm apart, and their brackets are flush with the ends of the rails.
**If a post wobbles,** a foot of its brackets is not level with its end: do point 1 again.

## Step 3. The carriage

Two short bars that hang between the posts. The leg will hang on them.

![The carriage between the posts, seen from the post side](../../docs/guide/images/stand/step-03.png)

![A slice through it, from above](../../docs/guide/images/stand/step-03b.png)

![Four slot nuts M6, seen from the guard side](../../docs/guide/images/stand/step-03c.png)

<!-- made by cad/stand/build.py: parts for step 3 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 2 | `PROFILE-S8-40x40x250` | T-slot aluminium profile 40 × 40 mm, slot 8, light type, cut square to 250 ±0.5 mm |
| 4 | `BRACKET-S8-40` | Corner bracket 40 × 40 × 40 mm, die-cast, for 40 mm profile with slot 8 and M8 screws |
| 8 | `SLOTNUT-S8-M8` | Slot nut M8 for slot 8, steel, the kind that goes in from the front (drop-in) |
| 8 | `ISO4762-M8x16-8.8` | Socket head screw M8 × 16, class 8.8 |
| 4 | `SLOTNUT-S8-M6` | Slot nut M6 for slot 8, steel, the kind that goes in from the front (drop-in) |

<!-- end: parts for step 3 -->

1. Lay the two bars of 250 mm side by side. Screw a corner bracket to both ends of each one, all four on the same face:
   M8 × 16 and slot nut. The bracket is flush with the end of the bar, and its free leg stands up on the outer side, 1
   mm beyond the bar. Tighten to **20 N·m**. These four screws stay tight from now on.
2. Turn both bars over. Push two slot nuts M6 into the slot of each bar, 45 mm and 85 mm from the lower end. They will
   hold the leg. A nut without a spring slides down later: stick masking tape over the slot below it.
3. Put an M8 × 16 through the free leg of each bracket, its head toward the other bar, and turn a slot nut onto it, two
   turns, with its long side along the bar.
4. Rub candle wax into the inner slots of both posts, where these four nuts will slide. **Only into the slots:** on the
   outside the brackets hold by friction.
5. Hold both bars side by side over the posts, the M6 nuts toward the guard side. Let the four slot nuts slide into the
   inner slots of the posts. The posts end about 1.8 m over the floor: stand on something firm, or do it with two
   people.
6. Lower the carriage until the lower ends of both bars are as high as [the table](#changing-the-setup) says for setup
   A: 530 mm over the board with a load cell of 76 mm. Turn the four screws tight by hand.
7. Press each post against the brackets of the carriage and tighten the four screws into the posts to **20 N·m**, with
   the short arm of the 6 mm key. [This is how](#how-tight).
8. Now tighten the four feet of the posts to **20 N·m**.

**Right when** all four brackets lie flat on the posts, the lower ends of both bars are equally high to 1 mm, and the
try square shows no gap between a rail and its post. **If a bracket does not touch its post,** loosen the feet of that
post and do points 7 and 8 again.

## Step 4. The stop

The catch for the leg. It hangs right under the carriage in every setup except C.

![The stop behind the posts](../../docs/guide/images/stand/step-04.png)

<!-- made by cad/stand/build.py: parts for step 4 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 1 | `TR-S-106` | Stop, beam |
| 2 | `TR-S-107` | Stop, block |
| 2 | `SLOTNUT-S8-M8` | Slot nut M8 for slot 8, steel, the kind that goes in from the front (drop-in) |
| 2 | `DIN9021-M8` | Large washer M8, 24 × 8.4 × 2 mm (DIN 9021) |
| 2 | `ISO4762-M8x30-8.8` | Socket head screw M8 × 30, class 8.8 |

<!-- end: parts for step 4 -->

1. Put a large washer on each of the two M8 × 30, push them through the beam and turn a slot nut onto each, two turns.
2. Hold the stop against the posts from the post side, its two blocks between them. Press the nuts into the slots of the
   posts.
3. Push it up until the blocks touch both lower brackets of the carriage. Tighten to **5 N·m**.

**Right when** no paper goes between the blocks and the two brackets. **If it does at one side,** that end of the beam
hangs lower: loosen its screw and push it up.

## Step 5. The clear sheet

![The guard posts and the clear sheet](../../docs/guide/images/stand/step-05.png)

<!-- made by cad/stand/build.py: parts for step 5 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 2 | `PROFILE-S8-40x40x345` | T-slot aluminium profile 40 × 40 mm, slot 8, light type, cut square to 345 ±0.5 mm |
| 4 | `SLOTNUT-S8-M8` | Slot nut M8 for slot 8, steel, the kind that goes in from the front (drop-in) |
| 4 | `ISO4762-M8x16-8.8` | Socket head screw M8 × 16, class 8.8 |
| 6 | `ISO7089-M8-200HV` | Washer M8, 200 HV |
| 1 | `SHEET-PC-405x405x4` | Clear polycarbonate sheet 405 × 405 × 4 mm or 16 × 16 × 3/16 in, not acrylic |

<!-- end: parts for step 5 -->

1. Screw a guard post of 345 mm to each of the two brackets of step 1: M8 × 16 and slot nut, 20 N·m. It stands on the
   board, and the inner slots of both posts look at each other.
2. Press a slot nut into each inner slot, its upper end 150 mm over the board. An M8 × 16 with three washers presses it
   tight: 20 N·m.
3. Slide the clear sheet into the inner slots from above until it stands on the two nuts.
4. Chapter 11 needs the room: take the sheet out before you put the leg together, and put it back before any test.

**Right when** its lower edge is 150 mm over the board at both ends. **If the sheet jams,** the guard posts are not
parallel: loosen their brackets on the board and set the distance with the sheet in place.

## Step 6. Load cell and foot plate

The plate only lies on the load cell. Its outer edge hangs on the guard posts.

![Load cell and foot plate](../../docs/guide/images/stand/step-06.png)

![The load cell pulled apart](../../docs/guide/images/stand/step-06b.png)

<!-- made by cad/stand/build.py: parts for step 6 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 1 | `TR-S-102` | Foot plate |
| 1 | `TR-S-103` | Strip |
| 2 | `SLOTNUT-S8-M8` | Slot nut M8 for slot 8, steel, the kind that goes in from the front (drop-in) |
| 3 | `DIN9021-M8` | Large washer M8, 24 × 8.4 × 2 mm (DIN 9021) |
| 2 | `ISO4762-M8x30-8.8` | Socket head screw M8 × 30, class 8.8 |
| 2 | `ISO7089-M8-200HV` | Washer M8, 200 HV |
| 1 | `LOADCELL-S-50KG` | S-beam load cell, 50 kg, tension and compression, M8 × 1.25 threads, 60 to 88 mm high, at most 53 mm wide and 18 mm thick, 2 mV/V, error 0.1 % of full scale or better, safe overload 150 % |
| 1 | `ISO4035-M8-04` | Thin nut M8, used as a lock nut |
| 1 | `ROD-END-M8-MALE` | Rod end, male M8 right-hand thread, bore 8 mm, PTFE-lined and free of play (size SA8T/K) |

<!-- end: parts for step 6 -->

**Hold the load cell at the block next to the thread that you turn.** If you twist one end against the other, it is
ruined.

1. Put two washers M8 on the stud of step 1. Turn the load cell onto it, the end with the cable down, until it sits on
   the washers, firmly by hand. It may stand in any direction. Lay its cable between the rails to the post side.
2. Turn the thin nut onto the rod end as far as it goes. Turn the rod end into the load cell as far as it goes and one
   turn back, until its hole looks to the toe side. Tighten the thin nut against the load cell: 10 N·m, or firmly by
   hand.
3. Hold a large washer under the foot plate, its middle 44 mm from the edge on the post side and 160 mm from the edge on
   the heel side. Fix it with two strips of masking tape over its rim, one on the heel side and one on the toe side. The
   rod end will press between them.
4. Put a large washer on each of the two M8 × 30, push them through the strip and turn a slot nut onto each, two turns.
5. Hold the plate over the rod end, with the strip against the guard posts. Press the two nuts into the slots of the
   guard posts and let the plate down on the rod end.
6. Measure from the board to the top of the plate at all four corners. Move the strip up or down until all four are
   equal to 2 mm: about 149 mm with a load cell of 76 mm. Tighten to **5 N·m**.
7. Write the height of your plate on its edge. If it is more than 3 mm off the value in
   [the table](#changing-the-setup), add the difference to the heights for A, B and C.

**Right when** the plate touches nothing but the rod end and the guard posts, and does not rock when you press on its
corners. **If it rocks,** the strip is too high: loosen it, press the plate down on the rod end and tighten again.

## Step 7. Table, box, buttons, tape, earth

![Where everything stands, from above](../../docs/guide/images/stand/step-07.png)

![The earth screw on the post, pulled apart](../../docs/guide/images/stand/step-07b.png)

<!-- made by cad/stand/build.py: parts for step 7 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 2 | `TR-S-109` | Foot of a stop button |
| 2 | `TR-S-110` | Foot of the electronics box |
| 2 | `SLOTNUT-S8-M6` | Slot nut M6 for slot 8, steel, the kind that goes in from the front (drop-in) |
| 4 | `DIN6797-A-M6` | Toothed lock washer M6, outside teeth (DIN 6797 A) |
| 2 | `ISO4762-M6x12-12.9` | Socket head screw M6 × 12, class 12.9 |
| 10 | `WOODSCREW-4x16` | Round-head wood screw 4 × 16 mm (No. 8 × 5/8 in) |
| 1 | `CLAMP-F-150` | F-clamp that opens 150 mm (6 in) and reaches 60 mm (2-1/2 in) |
| 1 | `WIRE-14AWG-GREEN-YELLOW` | Wire 14 AWG or 2.5 mm², stranded, green and yellow, a piece of 0.8 m |
| 2 | `LUG-M6` | Ring lug M6 for wire of 14 AWG, blue |
| 1 | `TAPE-WARNING-50` | Floor marking tape, yellow and black, 50 mm wide |

<!-- end: parts for step 7 -->

1. **Electronics box.** It needs two wooden feet, and they go on before its mounting plate goes in: do this point in
   [chapter 12](../../docs/guide/12-wire-the-leg.md#a5-the-mounting-plate-goes-into-the-box), before its step A5. Drill
   three holes of 4.5 mm for each foot through the lower wall of the box: 60 mm from its left and from its right end,
   and 40, 100 and 160 mm behind the door. Screw the feet `TR-S-110` on from inside, at right angles to the door, with
   three wood screws 4 × 16 each. They reach 360 mm out in front of the door and 40 mm out behind the box.
2. Set the box on the toe side of the board, 150 mm away from it. The door looks to the guard side, and the front ends
   of the feet are flush with the edge of the table. Clamp the foot on the toe side to the table with the third F-clamp.
   The open door may rest on the clamp.
3. **Supplies.** They stand on the toe side of the box, less than 1 m away. Both mains plugs go into the power strip
   with a switch, later, in chapter 12. The strip lies beside the computer. If the mains cables are too short, take an
   extension cord.
4. **Red buttons.** Screw the yellow box of each one on a foot `TR-S-109` with two wood screws 4 × 16. S0 stands beside
   the computer, where you reach it without getting up. S1 stands on the heel side outside the tape, on a stool or a
   chair. Stick its foot down with tape.
5. **Tape.** Stick the yellow tape on the floor. Measure from the edges of the board, straight outward, and round off
   the corners:

<!-- made by cad/stand/build.py: zone -->

| Side of the board | Tape, from the board's edge |
| --- | --- |
| toe side | 1080 mm |
| heel side | 940 mm |
| guard side | 940 mm |
| post side | 800 mm |

<!-- end: zone -->

6. **Earth.** Crimp a ring lug M6 onto both ends of 0.8 m of green and yellow wire. Press a slot nut M6 into the outer
   slot of the post on the toe side, 300 mm over the board. File the skin of the profile away there, as wide as the
   washer, until the metal is bright: the skin does not conduct. Put on the M6 × 12 a toothed washer, one lug of this
   wire, the lug of wire 105 from the box, and a second toothed washer. Tighten to **6 N·m**. Wire 105 comes in
   chapter 12: leave the screw loose until then.
7. Do the same with the other end of the short wire on the outer side of the carriage, 160 mm above its lower end. Leave
   the wire slack: the carriage moves up and down.
8. **Cables,** when chapter 12 brings them: tie the leads of the leg to the post on the toe side, 540 mm over the board,
   and leave a loop on the post side of it. Tie each cable that goes into the box to one of its feet. Then a pull at a
   cable cannot tip it.

**Right when** the door of the box opens all the way, and you reach START, both supplies, S0 and S1 without a step over
the tape. **If the room is too small for the tape,** use another room. Do not make the zone smaller.

## Check before you go on

| Check | Right | If not |
| --- | --- | --- |
| Push at the top of a post with one hand, about 10 kg, to all four sides | the board does not lift | the two F-clamps |
| Look along the posts | upright and parallel, brackets without gaps | steps 2 and 3 |
| Pull the carriage down with both hands | it does not move | its four screws into the posts |
| Pull a strip of paper between stop and carriage | it does not go in | step 4 |
| Shake each guard post | firm | its two screws M8 |
| Measure the foot plate at four corners | equal to 2 mm | step 6 |
| Lay 5 kg on the cross | the plate does not rock and touches no rail | step 6 |
| Pull each slot nut M6 of the carriage with an M6 screw | it does not slip out of the slot | other nuts |
| Tape on the floor | closed all around, nothing inside but the table | step 7 |

Then go on with [chapter 11](../../docs/guide/11-build-the-leg.md). The clear sheet is out while you build the leg.

## Step 8. The bar

Only for [the last test](README.md#what-the-stumble-test-shows-and-what-not). Do all others first: this one may cost a
drive.

![The bar on both rails](../../docs/guide/images/stand/step-08.png)

![Measuring the play behind the bar](../../docs/guide/images/stand/step-08b.png)

<!-- made by cad/stand/build.py: parts for step 8 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 1 | `TR-S-104` | Base of the bar |
| 3 | `TR-S-105` | Layer of the bar |
| 4 | `SLOTNUT-S8-M8` | Slot nut M8 for slot 8, steel, the kind that goes in from the front (drop-in) |
| 4 | `DIN9021-M8` | Large washer M8, 24 × 8.4 × 2 mm (DIN 9021) |
| 4 | `ISO4762-M8x30-8.8` | Socket head screw M8 × 30, class 8.8 |
| 1 | `DIAL-GAUGE-MAGNET` | Dial gauge, 0 to 10 mm, 0.01 mm for each line, on a magnetic foot with an arm |

<!-- end: parts for step 8 -->

1. Press a red button, switch OUTPUT off at the 48 V supply, and wait until the lamp BUS LIVE or the voltmeter on the
   box is dark. Bring the carriage to the height of setup A, if it is not there: [this is how](#changing-the-setup).
2. Take out the two screws of the strip. Lift the foot plate off the rod end and pull it out to the heel side.
3. Unscrew the load cell from its stud by hand and lay it aside. Lay its cable where the leg cannot reach it.
4. Pull the clear sheet out, take the two nuts out on which it stood, and slide it in again until it stands on the
   board.
5. Press two slot nuts M8 into the upper slot of each rail. Lay the base with the bar on the rails, the round edge to
   the heel side. Look through its four holes and push the nuts until they lie under them. Screw the base down with four
   M8 × 30 and large washers: **5 N·m**.
6. Bring the carriage down to the height for setup D. A second person holds the foot on the heel side of the bar, so
   that it does not come to lie on it.

**Right when** the round edge of the bar is 11 mm toward the heel side from the inner face of the post on the toe side,
and the bar does not move when you push hard against it. **If its place is wrong,** the base lies the other way around.

## Step 9. The extra weight

Only for setup C, when the leg shall carry more than itself. It is the rig's steel disc.

![The disc behind the carriage](../../docs/guide/images/stand/step-09.png)

<!-- made by cad/stand/build.py: parts for step 9 -->

| Quantity | Part | What it is |
| --- | --- | --- |
| 3 | `TR-S-108` | Spacer |
| 1 | `TR-R-122` | Disc |
| 1 | `SLOTNUT-S8-M8` | Slot nut M8 for slot 8, steel, the kind that goes in from the front (drop-in) |
| 1 | `ISO4017-M8x70-8.8` | Hexagon head screw M8 × 70, threaded up to the head (ISO 4017 or DIN 933), class 8.8 |

<!-- end: parts for step 9 -->

1. The disc covers the four screws of the carriage. So first [bring the stand into setup C](#changing-the-setup).
2. Press a slot nut M8 into the post-side slot of the carriage's bar on the toe side, 166 mm above its lower end.
3. Put the disc and the three spacers `TR-S-108` on the bolt M8 × 70, by the hole in the middle of the disc. Push the
   spacers between the posts and turn the bolt into the slot nut with the 13 mm wrench: **10 N·m**.

**Right when** you can lift the carriage by 100 mm and the disc touches neither the posts nor the stop.
**If it touches,** a spacer is missing.

**Take the disc off** before you change to another setup, before you cut the power on purpose, and before the bar test.

## Changing the setup

All heights are in millimeters, from the top of the board to the lower ends of the carriage's two bars. Setup C has the
height of the stop's upper edge, because there the carriage moves.

<!-- made by cad/stand/build.py: heights -->

| Height of your load cell | Top of the foot plate | A, free | B, all joints at zero | B, more than 150 N | C, top of the stop | D, bar as 45 mm | D, bar as 30 mm |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 60 mm | 133 | 520 | 393 | 453 | 287 | 323 | 338 |
| **76 mm, as drawn** | 149 | 530 | 409 | 469 | 303 | 323 | 338 |
| 88 mm | 161 | 540 | 421 | 481 | 315 | 323 | 338 |
| 76 mm, with 3/4 in plywood | 150 | 530 | 410 | 470 | 304 | 324 | 339 |

<!-- end: heights -->

**Before every change:** press a red button, switch OUTPUT off at the 48 V supply, and wait until the lamp BUS LIVE or
the voltmeter on the box is dark. Two people are better than one: leg and carriage weigh about 4 kg.

**Down:**

1. The four screws of the carriage are tight. Loosen the stop, push it down to the new height and tighten it to 5 N·m.
   Its upper edge must be where the lower ends of the bars will be.
2. One person holds the carriage. The other one loosens its four screws into the posts by half a turn.
3. Let the carriage down until it lies on the stop. The leg folds, with its knee to the toe side.
4. Tighten the four screws to 20 N·m.

**Up:**

1. One person holds the carriage. The other one loosens its four screws into the posts by half a turn.
2. Lift it to the new height and tighten the four screws to 20 N·m.
3. Push the stop up until it touches the lower brackets, and tighten it to 5 N·m.

**Into setup C:**

1. Bring the stop to its height as in point 1 under "Down".
2. One person holds the carriage. The other one loosens its four screws into the posts by a quarter turn and puts the
   foot on the cross, the toes to the toe side.
3. Let the carriage down until the leg carries it, with its knee to the toe side. The rubber stop of the knee holds the
   weight, and the carriage hangs about 16 mm above the wooden stop. If it lies on the wooden stop, the foot is not
   under the hip.
4. Slide the carriage up and down by hand over the whole way. It must not jerk. If it jams, rub more wax into the slots.

Look at the four screws every ten minutes while the leg works in setup C: they must not turn out any further. The disc
covers them, so look also each time before it goes on.

**Into setup D:** first [step 8](#step-8-the-bar). Measure from the upper edge of the bar to the lower ends of the bars
of the carriage: 211 mm for a bar of 45 mm, 226 mm for one of 30 mm.

**Back from D:** carriage up to the height of A, bar off, sheet up again, then step 6.

**After every change:** check that the four screws are tight, that the stop touches, and that no cable is caught or
hangs where the leg moves.

## Taking the leg off

The pitch drive covers the four screws of the leg, so it comes off together with the carriage.

1. Take the disc off, unplug the leg's cables and take the earth screw off the carriage.
2. Loosen both clamps and set the whole stand on the floor, with two people: it weighs 18 kg with the leg.
3. One person puts a foot on the board. The other one loosens the four screws of the carriage by half a turn, and lifts
   it with the leg over the tops of the posts.
