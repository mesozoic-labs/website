# 3. Order the made parts

**Status, December 2026: drawn and checked on the computer. Nobody has ordered these parts yet, and no shop has made an
offer.**

**What you will have at the end:** ten metal plates of eight kinds and three boards, each one checked with your own
screws.

**Time:** one evening to order, one to check (estimated). **Cost:** in [the table](#what-you-order), without tax and
shipping.

**Wait for the motors if you can.** All holes follow the maker's 3D models. So first compare
[the labels and the circles of holes](04-build-the-rig.md#before-you-start) of the motors that you really got, then
order the plates. If you cannot wait: the plates `TR-R-102` and `TR-R-112` fit both kinds of X6 that a shop may send.

## What you order

![The eight kinds of plates at one scale, beside a bank card](images/order/rig-parts.svg)

<!-- made by parts/build_lists.py: rig made parts -->

| Part | Pieces | Material, sheet, size | Files | Fair price for all pieces |
| --- | --- | --- | --- | --- |
| `TR-R-101`<br>Drive plate X4 | 1 | 6061-T6 aluminium<br>6 mm plate, or 1/4 in<br>165 × 165 mm | [DXF](../../machine/rig/TR-R-101_drive_plate_x4.dxf) [PDF](../../machine/rig/TR-R-101_drive_plate_x4.pdf) [STEP](../../machine/rig/TR-R-101_drive_plate_x4.step) | **$25**<br>$16 to $40 |
| `TR-R-102`<br>Drive plate X6 | 1 | 6061-T6 aluminium<br>6 mm plate, or 1/4 in<br>165 × 165 mm | [DXF](../../machine/rig/TR-R-102_drive_plate_x6.dxf) [PDF](../../machine/rig/TR-R-102_drive_plate_x6.pdf) [STEP](../../machine/rig/TR-R-102_drive_plate_x6.step) | **$26**<br>$17 to $42 |
| `TR-R-111`<br>Spacer X4 | 2 | 6061-T6 aluminium<br>5 mm plate, or 3/16 in<br>35.5 × 35.5 mm | [DXF](../../machine/rig/TR-R-111_spacer_x4.dxf) [PDF](../../machine/rig/TR-R-111_spacer_x4.pdf) [STEP](../../machine/rig/TR-R-111_spacer_x4.step) | **$15**<br>$10 to $25 |
| `TR-R-112`<br>Spacer X6 | 2 | 6061-T6 aluminium<br>5 mm plate, or 3/16 in<br>55.5 × 55.5 mm | [DXF](../../machine/rig/TR-R-112_spacer_x6.dxf) [PDF](../../machine/rig/TR-R-112_spacer_x6.pdf) [STEP](../../machine/rig/TR-R-112_spacer_x6.step) | **$19**<br>$12 to $31 |
| `TR-R-113`<br>Face plate | 1 | 6061-T6 aluminium<br>6 mm plate, or 1/4 in<br>100 × 100 mm | [DXF](../../machine/rig/TR-R-113_face_plate.dxf) [PDF](../../machine/rig/TR-R-113_face_plate.pdf) [STEP](../../machine/rig/TR-R-113_face_plate.step) | **$28**<br>$18 to $44 |
| `TR-R-114`<br>Ring | 1 | 6061-T6 aluminium<br>6 mm plate, or 1/4 in<br>100 × 100 mm | [DXF](../../machine/rig/TR-R-114_ring.dxf) [PDF](../../machine/rig/TR-R-114_ring.pdf) [STEP](../../machine/rig/TR-R-114_ring.step) | **$15**<br>$10 to $24 |
| `TR-R-121`<br>Lever arm | 1 | 6061-T6 aluminium<br>6 mm plate, or 1/4 in<br>225 × 100 mm | [DXF](../../machine/rig/TR-R-121_lever_arm.dxf) [PDF](../../machine/rig/TR-R-121_lever_arm.pdf) [STEP](../../machine/rig/TR-R-121_lever_arm.step) | **$22**<br>$14 to $34 |
| `TR-R-122`<br>Disc | 1 | S235 steel<br>6 mm plate, or 1/4 in, any mild steel<br>320 × 320 mm | [DXF](../../machine/rig/TR-R-122_disc.dxf) [PDF](../../machine/rig/TR-R-122_disc.pdf) [STEP](../../machine/rig/TR-R-122_disc.step) | **$38**<br>$25 to $61 |
| together |  |  |  | **$189**<br>$123 to $302 |

<!-- end: rig made parts -->

**Download:** open a file in GitHub and click the arrow "Download raw file". Or take everything at once: the green
button **Code** on [the front page](../../README.md), then **Download ZIP**. The files are in `machine/rig/`.

## Metric or US sheet?

Both work, and the files are the same. **Mixing them is what goes wrong.** Decide once, for all parts:

| Part | Metric | US |
| --- | --- | --- |
| Drive plates, face plate, ring, lever arm: aluminium | 6 mm | 1/4 in (0.250 in, 6.35 mm) |
| Spacers: aluminium | 5 mm, or 3/16 in | **only 3/16 in** (0.187 in, 4.75 mm) |
| Disc: mild steel | 6 mm | 1/4 in |

With plates of 1/4 in and spacers of 5 mm, the screws in the X6 would hold in too little thread.

## How to order

1. **Choose a shop** with a laser or a water jet. A plasma cutter is too rough: the smallest holes are 3.4 mm wide.
   [Some that take these files](#which-shop).
2. **Upload the eight DXF files.** If the shop asks, they are in millimeters, at full size (1:1).
3. **Look at the preview.** The lever arm has to be 225 × 100 mm (8.86 × 3.94 in). If it shows 225 inches, the shop has
   read the wrong unit: change it, do not scale by eye.
4. **Set number, material and thickness** for each part from the table above. The shop's page does not know them.
5. **Set the rest** as the next table says.
6. **Send the PDF drawings along** if a person looks at your order.

Do not upload the STEP files if you take US sheet: they are 6 and 5 mm thick.

| Setting | Choose | Why |
| --- | --- | --- |
| Aluminium | 6061-T6. In Europe 6082-T6 does as well: it is [stronger][6082] | A softer sheet, such as 5052 or 5754, was not checked for this rig |
| Steel for the disc | any mild steel: S235, A36, 1018. Not stainless, not galvanized | You weigh it later. Only its shape and its weight count |
| Edges | deburred, on both faces | A burr keeps two plates apart |
| Threads | `TR-R-113` only: **M6 × 1.0 in the six outer holes**, 5.0 mm wide in the file | You can also [cut them yourself](#threads) |
| Bending, countersinks, inserts | none | |
| Finish | none | Friction holds spacers and face plate on the motor, so they must stay bare |
| Finish of the drive plates `TR-R-101` and `TR-R-102` | none, or anodized in any color | Anodized ones you need not paint. **Never powder coating:** it is thick and soft under the screws |

[6082]: https://www.rightonblackburns.co.uk/datasheets/render/Righton-Blackburns-Ltd_Aluminium-Alloy-6082-T6-T651-Sheet-Plate_148

## Ask two shops

Prices for such small parts differ a lot. For a shop that quotes by mail, attach the eight DXF and the eight PDF files:

```text
Subject: Quote for eight flat parts, ten pieces, cut from sheet

Hello. Please quote these parts. The DXF files are in millimeters at 1:1.

Part       Name             Pieces  Material             Thickness        Size in mm
TR-R-101   Drive plate X4   1       6061-T6 aluminium    6 mm or 1/4 in   165 x 165
TR-R-102   Drive plate X6   1       6061-T6 aluminium    6 mm or 1/4 in   165 x 165
TR-R-111   Spacer X4        2       6061-T6 aluminium    5 mm or 3/16 in  35.5 round
TR-R-112   Spacer X6        2       6061-T6 aluminium    5 mm or 3/16 in  55.5 round
TR-R-113   Face plate       1       6061-T6 aluminium    6 mm or 1/4 in   100 round
TR-R-114   Ring             1       6061-T6 aluminium    6 mm or 1/4 in   100 round
TR-R-121   Lever arm        1       6061-T6 aluminium    6 mm or 1/4 in   225 x 100
TR-R-122   Disc             1       mild steel           6 mm or 1/4 in   320 round

All edges deburred, both faces flat, no coating.
(1) How exact are your holes in 6 mm aluminium? The smallest ones are for M3 and M4 screws.
(2) TR-R-113 needs six M6 threads. Can you tap them, and what does that add?
(3) Would a water jet make better holes, and at what price?
(4) What does shipping cost, and how long does it take?
Thank you.
```

**How to read the answer.** Compare the end of the bill, not the price of one plate:

| On the quote | Right | Look out |
| --- | --- | --- |
| Pieces | ten: two of each spacer, one of the rest | One spacer of each kind is not enough |
| Material and thickness | as above, for each line | "5052", "gauge", or the same thickness on every line |
| Threads | six, M6 × 1.0 | 1/4-20 is another thread. M6 screws do not fit it |
| Holes | cut through | "marked" or "etched": then you would drill them yourself |
| Extras | deburring, threads, handling | A minimum order. Then put everything into one order |
| The end | with shipping and tax. The disc alone weighs 3.8 kg | A cheap plate with dear shipping |

**A fair price** stands in [the first table](#what-you-order). It is our own estimate from the size, the length of the
cut, the threads and some dollars of handling for each piece ([the method](../../cad/rig/README.md#prices)). Real offers
can be far away from it. If yours is above the upper end, ask a third shop. The disc can come from a workshop near you:
it is simple and heavy.

## Which shop

A search for "laser cutting" with your town finds the shop that you can talk to. These take the files over the web. **We
have tried none of them.** What stands here comes from search results of 24 December 2026.

| Where | Service | What it says |
| --- | --- | --- |
| US, Canada | [SendCutSend](https://sendcutsend.com/materials/6061-aluminum/) | 6061 in 0.250 and 0.187 in, steel, [threads](https://sendcutsend.com/services/tapping/). Its smallest hole is half as wide as the sheet is thick: ours pass, by 0.2 mm |
| US | [OSH Cut](https://oshcut.com/capabilities) | Aluminium and steel, threads, deburring |
| Europe | [Xometry](https://xometry.eu/en/laser-cutting/) | Aluminium up to 6 mm priced at once from a DXF file |
| Europe | [Fractory](https://fractory.com/frequently-asked-questions/) | No smallest order. Not seen: whether it sells to private persons |
| China, ships to many countries | [PCBWay](https://www.pcbway.com/rapid-prototyping/Sheet-metal/Laser-Cutting.html) | 6061 and 5052 up to 10 mm, threads. Choose 6061 |

[JLCCNC](https://jlccnc.com/capabilities/sheet-metal-fabrication) cuts sheet too, but showed only the softer 5052:
not for these parts.

## When they arrive

Have the screws, the calipers and a flat table ready. **Do this before you paint anything:** a painted plate cannot go
back.

1. **Count:** ten pieces. Write the number on each one with a pencil, by the pictures below.
2. **Put the screws through.** Each kind of hole has its color and its screw in the pictures. Every screw must go
   through by hand, in every hole.
3. **Measure** what the table says.
4. **Lay every aluminium plate on the flat table,** first on one face, then on the other. It must not rock when you
   press on its edges.

| Measure | Right | If not |
| --- | --- | --- |
| Thickness of the plates | 5.8 to 6.5 mm, all the same to 0.2 mm | Back to the shop |
| Face plate and two spacers, laid on each other | 15.2 to 16.2 mm | Wrong spacers. Longer screws would hit the bottom in the motors |
| Lever arm, between the near edges of the middle hole and of the first M8 hole | 101.3 ±0.3 mm | Back to the shop: the length of this arm goes into every torque that you measure |
| Lever arm, between the near edges of the two M8 holes | 41.6 ±0.3 mm | The same |
| Hole in the middle of the ring | 56 mm: the ring lies flat on the face plate while twelve M4 screws stick in it | File it wider |
| Disc, laid on the table | the gap under its edge is 1 mm at most | Back to the shop: it would wobble and shake the frame |

**A hole is too tight:** open it with a drill of the size in the picture, slowly, the plate clamped down. **It is too
wide** by 0.5 mm or more, or the holes do not line up: do not build it in, ask the shop.

<!-- made by parts/build_lists.py: rig pictures -->

![TR-R-101 Drive plate X4: 6 holes 3.4 mm, circle of 48 mm: M3 goes through; 1 hole 4.5 mm, 60 mm from the middle: M4 goes through; 4 holes 9 mm, square of 130 mm: M8 goes through; 1 hole 37.5 mm, in the middle: measure it. TR-R-102 Drive plate X6: 10 holes 3.4 mm, circle of 72.5 mm: M3 goes through; 1 hole 4.5 mm, 60 mm from the middle: M4 goes through; 2 holes 5.6 mm, circle of 72.5 mm: for the two pins of the X6; 4 holes 9 mm, square of 130 mm: M8 goes through; 1 hole 57.5 mm, in the middle: measure it](images/order/tr-r-101-tr-r-102.svg)

![TR-R-111 Spacer X4: 9 holes 3.4 mm, circle of 26 mm: M3 goes through; six-sided hole, 13.3 mm across: for the head of the M8 × 70. TR-R-112 Spacer X6: 12 holes 4.5 mm, circle of 44 mm: M4 goes through; six-sided hole, 13.3 mm across: for the head of the M8 × 70](images/order/tr-r-111-tr-r-112.svg)

![TR-R-113 Face plate: 9 holes 3.4 mm, circle of 26 mm: M3 goes through; 12 holes 4.5 mm, circle of 44 mm: M4 goes through; 6 holes 5 mm, circle of 80 mm: thread M6, an M6 turns in; 1 hole 8.4 mm, in the middle: M8 goes through. TR-R-114 Ring: 6 holes 6.6 mm, circle of 80 mm: M6 goes through; 1 hole 56 mm, in the middle: measure it](images/order/tr-r-113-tr-r-114.svg)

![TR-R-121 Lever arm: 6 holes 6.6 mm, circle of 80 mm: M6 goes through; 1 hole 8.4 mm, 110 mm from the middle hole: M8 goes through; 1 hole 8.4 mm, 160 mm from the middle hole: M8 goes through; 1 hole 9 mm, in the middle: M8 goes through. TR-R-122 Disc: 6 holes 6.6 mm, circle of 80 mm: M6 goes through; 1 hole 8.4 mm, in the middle: M8 goes through; 1 hole 8.4 mm, 110 mm from the middle: M8 goes through](images/order/tr-r-121-tr-r-122.svg)

<!-- end: rig pictures -->

## What you do yourself

**Edges.** Run a flat file along every edge until it no longer cuts your finger. Turn a large drill a few times by hand
in each hole to take the burr away. Shops leave small parts such as the spacers as they are.

### Threads

Only if the shop has not cut the six M6 threads in `TR-R-113`. You need a tap M6 with its wrench, a drill of 5.0 mm and
a drop of oil. Wear safety glasses.

1. Try it first in a hole of 5.0 mm in scrap. A tap that breaks stays in the plate.
2. Clamp the face plate flat, with a gap under the hole, so that the tap can come out below.
3. Run the 5.0 mm drill through the hole once.
4. Set the tap upright, with a drop of oil. Turn it with a light push until it bites. Look from two sides: it must stand
   square to the plate.
5. Half a turn forward, a quarter back, and so on until it runs free. The step back breaks the chip.
6. **Right when** an M6 × 20 turns through each of the six by hand.

**Paint** for the two drive plates:
[chapter 4, the day before](04-build-the-rig.md#the-day-before-paint-the-drive-plates).

## The boards

No shop with a laser needed. `TR-R-141` is a piece of plywood of 600 × 600 mm, and a panel of 2 × 2 ft (610 × 610 mm)
may stay as it is. `TR-R-142` are two battens of 600 mm from one straight board. Many hardware stores saw both for you
while you wait. The drawings: [board](../../machine/rig/TR-R-141_base_board.pdf),
[batten](../../machine/rig/TR-R-142_batten.pdf). You drill them in
[step 1 of chapter 4](04-build-the-rig.md#step-1-the-board).

## Later parts

**Order nothing from these folders yet.**

| For | Files | State |
| --- | --- | --- |
| The stand of the leg | [`machine/stand/`](../../machine/stand/) | not ready to order: it waits for the leg |
| The first hind leg | [`machine/leg/`](../../machine/leg/) | drawn and checked. Its order list comes with chapter 10 |
| The head | [`machine/head/`](../../machine/head/) | not ready: drawn, then paused until the robot walks |
| The circuit board of leg and robot | [the page of the circuit board](../../electrical/pcb/README.md) | drawn and checked on the computer. The rig does not need it |
| Front leg, body, tail | | not drawn |

## Check before you go on

- [ ] Ten metal pieces, each one with its number on it.
- [ ] Every screw goes through its hole by hand. An M6 × 20 turns through the six threads of the face plate.
- [ ] Face plate and two spacers together are 15.2 to 16.2 mm thick.
- [ ] No plate rocks on the flat table, and no edge cuts.
- [ ] One panel and one straight board lie there.

Next: while other parcels travel, [6. Set up the computer](06-set-up-the-computer.md). When everything is there,
[4. Build the rig](04-build-the-rig.md).
