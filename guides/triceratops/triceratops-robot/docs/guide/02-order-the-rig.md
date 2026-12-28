# 2. Order the rig

**Status, December 2026: designed and checked on the computer. Nobody has ordered this list yet, and no shop has made an
offer.** Prices and stock are those of 23 to 27 December 2026, most of them from search results.

**What you will have at the end:** every bought part of the rig on your table, counted, and with the right label.

**Time:** three or four evenings, and some weeks of waiting in between (estimated). **Cost:**
[the table below](#what-it-costs-and-what-can-wait).

**The list itself:** [everything to order for the motor rig](../../parts/rig.md). This chapter says what to ask before
you use it, in which order to buy, and what to look at when the parcels arrive.

## First, what costs nothing

1. Read [SAFETY.md](../../SAFETY.md). It may tell you not to build this.
2. [Let the simulated robot bow, press the red button of a virtual motor](README.md#what-you-can-do-today-for-nothing).
   An evening shows you whether you like this kind of work.
3. Go through [the check of chapter 1](01-before-you-start.md#check-before-you-go-on): room, table, tools, a second
   person.

## What it costs, and what can wait

<!-- made by parts/build_lists.py: rig ways -->

| Order | What it answers | Likely price | With tax and shipping |
| --- | --- | --- | --- |
| **1.** The controller and its cable | Does the program run on the real chip and talk to your computer? [Chapter 7](07-flash-the-teensy.md) | $40 |  |
| **2.** The rig with the X4 only, without the brake | The main question: how much torque does an X4 hold for good? And everything else in chapter 9 for this motor, except the brake | $1,872 | $2,222 |
| **3.** The whole list | The same for both motors, and the brake | $2,381 | $2,772 |

<!-- end: rig ways -->

Tools are not in it: [chapter 1](01-before-you-start.md#tools). You can go from one row to the next at any time. This is
what makes the difference:

<!-- made by parts/build_lists.py: rig leave out -->

| Leave out | Lines of the list | Saves | What you lose |
| --- | --- | --- | --- |
| **The brake** (setup C) | `CORK-COASTER-100x6`, `F8-16M`, `DIESPRING-20x10x25-RED`, `TAPE-DOUBLE-SIDED` | $32 | Whether a motor holds as much while it turns slowly as it does at rest. You can add it later |
| **The X6** and what only it needs | `RMD-X6-P20-60-E`, `TR-R-102`, `TR-R-112`, `ISO4762-M3x14-12.9` | $477 | What an X6 holds for good. The robot gets at least two, in its front knees, and no data sheet says it for this model. You can add it later and pay for one more parcel |
| **The two clamps,** if you own two that fit | `CLAMP-F-150` | $22 | Nothing |

<!-- end: rig leave out -->

**If it gets too dear, save in this order:** leave out the brake, borrow the two clamps, ask a third laser shop, begin
with the X4 alone. **Never save on** the red button, the contactor, the fuses, the clamp, the clear sheet or the warning
tape.

**Do not buy anything for the leg yet,** not even with a discount for several motors: the rig decides which ones the leg
gets.

## Ask before you pay

These answers can change what you buy. Send all of them on the same day. Write down the date, and ask again after two
weeks.

| Ask | Because |
| --- | --- |
| [the motor shop](#ask-the-motor-shop) which X6 it sends | Two motors have nearly the same name, and only one of them counts |
| [for the clamp](#ask-for-the-clamp) | It was sold out |
| [for the load cell](#ask-for-the-load-cell) | Its size was nowhere to be seen, and not every one fits |
| [for the 48 V supply](#ask-for-the-supply) | It has to fit your outlet, and its protection has to go to 52 V |
| [two laser shops](03-order-made-parts.md#ask-two-shops) | The price of the plates is only our estimate |

### Ask the motor shop

The maker's US shop has a [contact page](https://myactuator.us/contact-us). For any other shop, send the same questions.

```text
Subject: RMD-X4-P36-36-E-L and RMD-X6-P20-60-E: which version ships, stock and cables

Hello. I would like to order one RMD-X4-P36-36-E-L and one RMD-X6-P20-60-E.
(1) Which X6 do you ship today, the RMD-X6-P20-60-E (V4) or the RMD-X6-P20-50-E-L (V4.1)?
I need the first one.
(2) Is one of each in stock, where does it ship from, and when would it arrive? What does it
cost with shipping and duty to my address?
(3) Which cables come with each drive? I need the power and CAN lead with the XT30(2+2) plug,
both EtherCAT cables, and one RJ45 adapter plate for each drive: V2.0 for the X4 and V1.0 for
the X6.
(4) Which firmware version do they ship with?
(5) May I send a drive back if its label shows another type?
Thank you.
```

| Answer | Then |
| --- | --- |
| It is the X6-P20-60-E | Order both motors |
| It is the X6-P20-50-E-L | Do not buy it for this. It fits the same plates, but it is weaker, and its numbers say nothing about the robot. Ask another shop, or begin with the X4 alone |
| It ships from the factory in China | Duty and a fee for customs come on top. For the US, this project counts with about 41.5 % |
| Cables or adapter plates cost extra | The rig works without the EtherCAT cables and the plates. [A later trial](../../hardware/plem_trial/README.md) needs them, about $40 |

### Ask for the clamp

A motor that brakes pushes its energy back into the wires. The clamp burns it there. **Without a clamp no motor may ever
brake:** the voltage would rise until something breaks.

Look at [the shop's page of the clamp](https://shop.odriverobotics.com/products/odrive-regeneration-clamp) first. If
PWR-CLMP1-ST is no longer "Sold out", order it and leave out question 1.

```text
Subject: Regen Clamp PWR-CLMP1-ST: when is it back in stock?

Hello. I would like to buy one Regen Clamp with screw terminals and its 2 ohm 50 W resistor
(PWR-CLMP1-ST). Both your US and your EU shop showed it as sold out on 24 December 2026.
(1) When do you expect it back, and can I reserve one?
(2) Does the clamp still work while its input is open? In my circuit a contactor opens between
the 48 V supply and the clamp. For a moment the motor may still brake, and then only its own
energy feeds the clamp.
(3) How large are the capacitors on the clamp?
Thank you.
```

**If it takes too long,** there are two other ways: the same clamp from a shop in Germany for more than twice the price,
or one of another make, which changes some wires and is too small for the leg.
[If the clamp cannot be bought](../../electrical/rig/README.md#if-the-clamp-cannot-be-bought) describes both. Nobody
knows the answers to (2) and (3) yet. [Tell us](../../CONTRIBUTING.md) if you get them.

### Ask for the load cell

[The page of the load cell](https://www.phidgets.com/?prodid=1319) may show a drawing with these sizes. We could not
open it.

```text
Subject: Phidgets S-type load cell 50 kg, class C3 (FRC4163): dimensions

Hello. Before I order one FRC4163, could you send me its drawing or tell me these sizes?
(1) Height between the two faces with the threads. I need 60 to 88 mm.
(2) Width and thickness. I have room for 53 mm by 18 mm.
(3) Size and depth of the two threads. I need M8 x 1.25, at least 12 mm deep.
(4) Rated output in mV/V, and which wire has which color.
(5) Up to which temperature may it be used, and by how much does its zero move for each degree?
Thank you.
```

**Any S-shaped load cell for 50 kg with these sizes does.** The height may be anything from 60 to 88 mm, because the
insulators of the rig slide up and down. A wider or thicker one touches the plate or the arm. A smaller load, such as
20 kg, would be spoiled by the X6.

### Ask for the supply

```text
Subject: Bench supply SPS-6015H (0 to 60 V, 15 A): four questions

Hello. Before I order this supply:
(1) For which mains voltage is it made? Mine is 120 V (or: 230 V). Do I have to set a switch?
(2) Can its over-voltage protection be set to 52 V while the output runs at 48 V?
(3) Has it a terminal for protective earth? Is its output separate from earth?
(4) Can I set it so that the output stays off when the mains comes on (no OPN mode)?
Thank you.
```

If one of the answers to (2), (3) or (4) is no, take another supply. What it must do stands beside `PSU-60V-15A` in
[the list](../../parts/rig.md#electronic-and-electrical-parts).

**Two short ones.** To the shop of the profile: "How wide is the opening of the slot?" It must be 8.0 to 8.3 mm. To the
shop of the M3 and M4 screws: "Which strength class are they?" It must be 12.9.

## In this order

| No. | Buy | Wait for | Why |
| --- | --- | --- | --- |
| 1 | The controller `TEENSY-4.1` with its cable | nothing | [Chapters 6 and 7](06-set-up-the-computer.md) fill the time until the parcels come |
| 2 | Motors, clamp, load cell, supply | their answers | They take longest, cost most, and other parts depend on them |
| 3 | The rest of the electronics, the box, the frame, the screws | the answers about clamp, slot and screws | Another clamp needs other wires |
| 4 | The plates: [chapter 3](03-order-made-parts.md) | the motors on your table, [with the right label and circles of holes](04-build-the-rig.md#before-you-start) | What a laser has cut, nobody takes back. If you cannot wait: the plates fit both kinds of X6 |
| 5 | Hardware store | everything else | You can go there again tomorrow |

**What waited longest** on 24 December 2026:

- **The clamp:** sold out at its maker's shops, without a date that we trust.
- **The motors:** both in stock at the maker's US shop. Two other shops took only advance orders for the X4.
- **The thermistor `NTC-10K-LUG` behind the link:** 17 weeks. Take one without a maker's name, or one with short wires,
  and make them longer with lever connectors.
- **The fuse `FUSE-FKS-10A`:** its maker has ended the series. Buy the three together, now.

**Order two or three more** of everything that costs less than a dollar and that you could lose under the table: thin
nuts, tee nuts, resistors, washers.

**What the sum counts for shipping is little for so many shops.** [Fewer
parcels](../../parts/rig.md#fewer-parcels) shows how to need fewer of them. For lugs, ferrules, brackets, slot nuts
and other small parts the maker does not matter: one large marketplace may have them all. Compare what stands under
"Must".

## Outside the US

The list was made for the US. Most of it is easier to find elsewhere, because the screws and the sheet are metric.

| Part | In the list | Elsewhere |
| --- | --- | --- |
| **48 V supply** | for 120 V | **Order it for the voltage of your outlets,** and look at its label and its switch before you plug it in. The wrong voltage breaks it, or worse |
| 24 V adapter | the same | [Takes 90 to 264 V](https://uk.rs-online.com/web/p/ac-dc-adapters/8808414), so it works all over the world |
| Mains cords | US plug | Your plug at one end, a C13 connector at the other, three wires. You need two, and one may come with the 48 V supply |
| Power strip | 15 A | For your outlets, with earth. Better one whose switch cuts both wires, because some plugs go in either way round |
| Wire | 14 AWG, 20 AWG | 2.5 mm² and 0.5 mm², fine strands |
| Earth wire | green | green and yellow |
| Plates | 1/4 and 3/16 in | 6 and 5 mm. [Do not mix them](03-order-made-parts.md#metric-or-us-sheet) |
| Aluminium | 6061-T6 | [6082-T6](03-order-made-parts.md#how-to-order) in Europe |
| Clear sheet | 3/16 in polycarbonate | 4 mm polycarbonate |
| Wood | 3/4 in plywood, 1 × 3 lumber | 18 mm plywood, a board of 18 to 20 × 60 to 70 mm |
| Profile | 40 series, slot 8 | 40 × 40, slot 8, light. In Germany "Nut 8, I-Typ, leicht". "Nut 10, B-Typ" is wrong |
| Screws | online | any screw shop: the ID is their name for it, such as `ISO4762-M8x16-8.8` |

- **Search for the maker's number,** not for our link. DigiKey, Mouser, RS and Farnell (Newark in the US) ship to many
  countries. RS sells the red button XALK178F in Britain, Ireland, New Zealand, Singapore, the Philippines, Malaysia and
  South Africa.
- **Motors:** openelab.io in the EU and switch-science.com in Japan listed both on 24 December 2026.
- **What comes from outside your customs area costs more than its price:** tax, often duty, and a fee of the parcel
  service. Ask before you order, and compare with a dearer shop at home.

### Germany and the EU

Seen in search results on 24 December 2026. No page was opened and nothing was ordered: check each one against "Must" in
[the list](../../parts/rig.md).

| In the list | Search for | Take care |
| --- | --- | --- |
| `RMD-X4-P36-36-E-L`, `RMD-X6-P20-60-E` | openelab.io | the right label, as everywhere |
| `ODRIVE-REGEN-CLAMP` | dhm-online.com, EUR 217.16: the only shop that showed it in stock | [ask the maker](#ask-for-the-clamp) first |
| `PSU-60V-15A` | Voltcraft DPPS-60-15, EUR 365 to 499, or PeakTech P 6167 | Nobody has confirmed that their protection goes to 52 V. Send [the four questions](#ask-for-the-supply) first |
| `PROFILE-S8-40x40x250` and the longer ones | Motedis, 40 × 40 L, I-type, slot 8, cut to length | B-type with slot 10 is wrong |
| `SHEET-PC-405x405x4` | "Polycarbonat massiv", 4 mm, cut to 405 × 405 mm. A sheet of 400 × 500 mm was about EUR 9 at ebay.de | **Never "Hohlkammerplatte" or "Stegplatte":** hollow |
| `INSULATOR-35-M8` | "Isolator SM35 M8", ten for EUR 10 to 27 at ebay.de | Those with a stud are wrong |
| `BOX-500X400X200` | RS PRO 775-5814 at de.rs-online.com, EUR 72.88, or TC-S504020 at conrad.de | Is the mounting plate in the price? |
| `XALK178F` | elektromax24.de, EUR 32.27 | the F at the end |
| `XB5AA31` | buerklin.com 06N4503, EUR 10.22 | |
| `VOLTMETER-22` | EL-R61DC, the round red one, at elsprendimai.eu | DC 6-100V, not AC |
| `POWER-STRIP-SWITCH` | Brennenstuhl Eco-Line, about EUR 17 | **one** switch for all outlets, and it cuts both wires |
| `WIRE-14AWG-RED`, `WIRE-14AWG-BLACK` | 2.5 mm², silicone, type SiF. Many shops only sell 100 m | H07V-K 2.5 mm² is easier to find but made for 70 °C. **It does for this rig, except for the wires 117 and 118** at the brake resistor. For these two take silicone |
| `WIRE-20AWG-SET` | H05V-K 0.5 mm² in rings of 10 m, galaxus.de | five colors. For the wires 722 and 723, which go to the switch on the brake resistor, take silicone here too |
| `TEENUT-M8`, `THREADLOCK-MEDIUM` | "Einschlagmutter M8", toom.de 1600671. Loctite 243, toom.de 8150185 | |

## Used and cheaper parts

| How | Parts | What to look at |
| --- | --- | --- |
| **Used is fine** | Frame, brackets, clamps, plywood, steel box, rail, computer, hand tools | Look for cracks and bent ends |
| **No name is fine** | Slot nuts, insulators, washers, lugs, ferrules, glands, resistors, thermistors, USB cables | If they do what stands under "Must". You measure most of them in chapter 5 |
| **Cheap, but look closely** | Screws for the motors, rod ends, load cell, multimeter | The bag says class 12.9. The rod end has no play that you can feel. The load cell has the right size and class. The meter says CAT II 300 V or better |
| **Always new** | Clear sheet | Sun and cleaner make an old one brittle, and you do not see it |
| **Never used, never without a name** | Fuses and their holders, contactor, red button, clamp, both supplies, mains cord, power strip | They stop the motor when everything else has failed, or they carry the voltage of the outlet. A contactor far below the price of all others may be a copy |
| **No used motors** | X4, X6 | A gear that has taken a blow looks like a good one. Your numbers would be true for that one only |

The maker's US shop advertises 20 % off for schools and universities. Clamps and torque tools can be borrowed.

## When the parcels arrive

**Open every parcel on the day it comes.** In many shops you have 14 or 30 days to send something back.

1. **Count** along [the list](../../parts/rig.md), or in a table program with [`parts/rig.csv`](../../parts/rig.csv),
   which has a column "arrived". A part counts when it lies on your table, not when you have ordered it. Screws stay in
   their bags: loose, an M3 × 12 looks like an M3 × 14, and the longer one hits the bottom in the X4.
2. **Photograph the label of each motor.** Chapter 8 asks for the serial number.
3. **Read these labels.** From the outside a wrong part looks like the right one:

   | Part | Must stand there | Wrong |
   | --- | --- | --- |
   | X4 | RMD-X4-P36-36-E-L | RMD-X4-P36-36 without the L at the end: another motor |
   | X6 | RMD-X6-P20-60-E | X6-P20-50-E-L |
   | Fuse for 48 V | 10 A and **80 V** | 32 V, the usual car fuse. It can go on burning at 48 V |
   | Contactor | LC1D09**BD**, coil 24 V DC | LC1D09 with other letters, such as B7 or M7: made for AC or another voltage |
   | Red button | XALK178**F**. Both contacts end in 1 and 2: 11-12, 21-22 | XALK178E, or a contact that ends in 3 and 4: that one closes when it should open |
   | 48 V supply | 60 V, 15 A, and **the voltage of your outlets** | any other voltage at the inlet |
   | Power strip | **one** switch for all outlets | a switch beside each outlet: one movement must cut both supplies |
   | Clamp | it has screw terminals, and a 2 Ω 50 W resistor comes with it | no resistor: do not take another one that lies around |
   | Relay module | 24 V DC, four relays | 5 V or 12 V |
   | Thermal switch | 85 °C, NC (closed when cold) | 100 °C, or NO |
   | Voltmeter | DC, up to 100 V or more | AC 60 to 500 V: it stays dark in this rig, also when 48 V are there |
   | CAN module | Unit CAN, U085 | Unit Mini CAN: it is not isolated |
   | Teensy | 4.1, pins soldered in | 4.0, or bare holes along its edges |
   | Clear sheet | polycarbonate, PC, Lexan or Makrolon, and solid all through | acrylic, PMMA or Plexiglas: it breaks into sharp pieces. Twin-wall or multiwall with channels inside: too weak |
   | Small screws for the motors | 12.9 on the bag | A2 or A4: stainless, too weak |
   | Threadlocker | medium strength, such as 242 or 243 | high strength, such as 271: the screws would only come out with heat |

4. **Measure these sizes:** [the first table of chapter 4](04-build-the-rig.md#before-you-start) has them for motors,
   load cell, brackets and insulators. Try one slot nut in the profile and one screw in the slot nut.
5. **Test these,** today and without any wiring: voltmeter, thermal switch, relay module, red button, resistors,
   thermistors, motor lead, load cell. [Part A5 of chapter 5](05-wire-the-rig.md#a5-look-at-the-parts) says how.
6. **Try the 48 V supply with nothing connected to it,** and with somebody near you:
   [points 1 to 4 of part F1](05-wire-the-rig.md#f1-set-the-supply). Do not wait longer than you may send it back.

**Something is different?**

1. Do not build it in, and do not "just try it" with power.
2. Read "Must" beside this part in [the list](../../parts/rig.md). If it does all of that, it is fine: write down what
   you have.
3. If not, send a photo of the label to the shop, and send the part back.
4. Not sure? [Open an issue](https://github.com/mesozoic-labs/triceratops-robot/issues/new/choose) with the photo, and
   wait for an answer.

## Check before you go on

- [ ] Every line of the list has arrived and is ticked off, except the plates from the laser.
- [ ] Every label in the table above is right.
- [ ] The main fuse says 80 V, the supply says the voltage of your outlets.
- [ ] Each motor has the right type on its label, and you have a photo of it.
- [ ] The load cell is 60 to 88 mm high and at most 53 × 18 mm wide and thick.
- [ ] What was wrong is on its way back, and its replacement is ordered.

Next: [3. Order the made parts](03-order-made-parts.md)
