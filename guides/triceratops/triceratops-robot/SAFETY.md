# Safety

This project works with 48 V, with the voltage of the wall outlet and with motors that break fingers. This page says
what can hurt you at each stage, how badly, what protects you, and what does not. Read it before you buy anything.

**Something has just gone wrong?** Go to [When something has gone wrong](#when-something-has-gone-wrong).

**Status, December 2026: nothing has been built or measured.** The numbers here are calculated or simulated, or a maker
gives them. A real machine can surprise you. If it does something that these pages do not explain, press the red button
and stop for the day. You build and use all this at your own risk: it comes [without any warranty](NOTICE).

- [Who should not build this](#who-should-not-build-this)
- [Rules that always hold](#rules-that-always-hold)
- [What the red button does, and what it does not](#what-the-red-button-does-and-what-it-does-not)
- [What can hurt you: the motor rig](#what-can-hurt-you-the-motor-rig), [the first leg](#the-first-leg-on-its-stand),
  [head and neck](#head-and-neck), [the whole robot](#the-whole-robot-later)
- [Alone, children, visitors, animals](#alone-children-visitors-animals)
- [Before every session](#before-every-session)
- [When something has gone wrong](#when-something-has-gone-wrong)
- [What nobody has checked](#what-nobody-has-checked)

## Who should not build this

Leave it, or look at the robot [on your computer](docs/guide/README.md#what-you-can-do-today-for-nothing) only, if one
of these is true:

- **No adult is in charge.** Young people can help to screw, wire and program. An adult decides what they may do, and
  only adults run the motors.
- **You are always alone.** From the first 48 V on, a second person has to be near you.
- **You cannot keep children and animals out of the room.**
- **It has to meet a standard:** in a school, a company, a museum or a public show. The clear sheet is no guard in the
  sense of a machine standard, the red button is no certified safety function, and nobody has checked either of them.
- **You want to save the tests, the second person or the red button.**
- **You wear a pacemaker or another electronic implant.** Nobody has looked at the magnetic fields of these motors. Ask
  your doctor first.

## Rules that always hold

| Word | What it is |
| --- | --- |
| **START** | The green button on the electronics box. It lets the power go to the motor |
| **OUTPUT** | The button of the 48 V supply that switches its output on and off |
| **Voltmeter** | In the door of the box. It is lit while the motor has 48 V |
| **Contactor** | The strong switch in the box that the red button opens |
| **Mains** | The voltage of the wall outlet |

1. **Whoever runs a motor has the red button in reach.** Nobody leaves while a motor has power, also not during a test
   of several hours.
2. **No hand goes to a motor that has power.** Before you reach in, always in this order: press the red button. Wait
   until everything stands still and the voltmeter is dark. Switch OUTPUT off at the 48 V supply. The button stays
   pressed until your hands are out again and the clear sheet is back.
3. **A dark voltmeter that was never lit proves nothing.** Reach in only if it was lit before, is dark now, and OUTPUT
   is off.
4. **Never open a power supply.** The voltage of the wall outlet can kill. Pull the mains plugs before you work on the
   wires of a supply.
5. **Never bridge a contact of the stop circuit,** not even for one test, and never lay anything on START.
6. **Never plug a motor in or out while the voltmeter is lit.**
7. **Do not go on after a stop that you cannot explain.**
8. **No rings, no watch, no necklace** near 48 V. Near anything that turns: no gloves, no scarf, sleeves rolled up, long
   hair tied back.
9. **Safety glasses** when you saw, drill or file. **Sturdy shoes** when you carry the rig or its steel disc.
10. **Clamps hold what you drill or saw, never a hand,** neither yours nor a helper's.

## What the red button does, and what it does not

| The red button | Motor rig | First leg on its stand |
| --- | --- | --- |
| **It takes the 48 V away from the motors** | at once. Its first contact opens the contactor, with no program in the way | at once too, within 0.2 seconds. A safety relay opens two contactors, one behind the other, with no program in the way |
| **What the motor does then** | It lets go. The steel disc keeps turning: for up to 10 seconds with an X4, less than one with an X6 | All three let go, and the leg drops until the stand catches it. A limp leg still pinches |
| **What stays on** | The supply and the wires up to the contactor (48 V), the 24 V side, the mains | the same |
| **If the contactor sticks** | There is only one. The voltmeter stays lit. The motor should stop all the same: the button also tells the controller | A second one opens. A safety relay tests both before every start. **But if the voltmeter is lit before START, a wire leads around both: no red button can cut the power. Switch OUTPUT off** |

**It never does this:** brake, hold something up, cool something down, or help a hand that is already inside.

**After a stop nothing starts by itself.** On the motor rig always in this order: OUTPUT off, turn the red button back,
press START, OUTPUT on. OUTPUT goes off first, because a contact that is stuck would bring the 48 V back at once. Only
the last step of the test of the day leaves it on, to prove that this does not happen. The box of the leg has an order
of its own: [switching on and off](docs/guide/12-wire-the-leg.md#switching-on-and-off).

Two more ways to cut the power, for the moment when the button fails: **OUTPUT** at the 48 V supply and the **switch of
the power strip.** Know both without looking.

Neither of the two circuits is a certified safety function. Sources: [the stop circuit of the
rig](electrical/rig/README.md#how-the-power-is-cut) and [of the leg](electrical/stop_circuit.md), [the turning
disc](cad/rig/README.md#calculations).

## What can hurt you: the motor rig

Chapters 4 to 9 of [the guide](docs/guide/README.md). One motor on a frame, on a table, behind a clear sheet.

| What | How badly | What protects you | What does not |
| --- | --- | --- | --- |
| **Your finger between the lever arm and what it presses on** | It breaks. 191 to 236 N within the limits of the program, 545 N (the weight of 56 kg) if an X6 gives all it has in the short hole | The clear sheet in front, the yellow tape on the other three sides, and your hands outside of both | The first limit of 3 N·m (X4) or 6 N·m (X6) and 20 rpm. It still breaks a finger |
| **The disc or the black face plate catches hair, a sleeve, a finger** | Its rim reaches up to 2.7 m/s before the controller switches off, and hits like 1.3 kg that fall from 1 m (13 J) | the same | The red button: the disc keeps turning |
| **Something flies off** | A loose screw, or the lever arm, if a motor turns it freely | The sheet in front. Nothing sits on the bare face plate, and the arm is screwed to the load cell before the power comes | The tape, and the sheet if you look past it. Nobody has shot anything at it |
| **48 V** | Below 60 V dry skin protects you. But up to 480 W weld a ring to a wire, burn you and start a fire | Fuse, current limit, closed door, no rings, one hand when you measure | The red button, for everything in front of the contactor |
| **The mains side of the two supplies** | can kill | You never open them, and their plugs are out when you work on the wires | The red button does not touch the mains |
| **Heat** | Motor, plate and brake disc reach 85 °C after a long test | Wait until motor and plate both show less than 45 °C: the first two temperatures in the line of `watch.py`. That can take an hour. The brake disc has no sensor: give it that hour | The red button, a dark voltmeter |
| **Something falls on your foot** | The steel disc weighs 3.8 kg. Up to 20 kg at a time hang from a hook while you calibrate the load cell | Sturdy shoes, one hand on the disc while you turn its screws, no foot below a weight. A hook in a ceiling beam, or a pull-up bar, made for 50 kg or more. Each weight hangs a hand's width above the floor | A hook in plasterboard, a lamp hook, the rig |
| **The spring of the brake,** an extra | is pressed together with up to 1,200 N | Turn its nut only when the power is off | |
| **The step drill catches** in the steel box | It tears the box around, with its sharp edges, or the drill out of your hands | Two clamps hold the box. Both hands on the drill, slowly | Somebody who holds the box. Gloves: the drill winds them up |
| **Edges, chips, paint** | cuts, something in your eye, fumes | File every edge blunt, wear glasses, spray outdoors and away from flames | |

**It can be worse than in the table:** closer to the axis the arm pushes harder. And if the controller failed too, the
rim would reach 3.7 m/s and hit like 4 kg that fall from 1 m (42 J).

Sources: [why a clear sheet and tape are enough](cad/rig/README.md#why-a-clear-sheet-and-tape-are-enough),
[the rig's calculations](cad/rig/README.md#calculations),
[48 V and never above 55 V](electrical/rig/README.md#48-v-and-never-above-55-v), and the safety sections of
[chapter 4](docs/guide/04-build-the-rig.md#safety), [chapter 5](docs/guide/05-wire-the-rig.md#safety) and
[chapter 9](docs/guide/09-test-the-motors.md#safety).

**The sheet has to be polycarbonate.** Acrylic breaks into sharp pieces. Keep solvents and threadlocker away from it.

## The first leg on its stand

**This leg breaks hands.** The rig holds one motor behind a sheet. The leg has three, and it swings freely.

| What | How badly | What protects you | What does not |
| --- | --- | --- | --- |
| **The foot hits you or presses you against something** | It moves with 3 m/s and more, and presses with up to 630 N when the knee is nearly straight. That breaks bones | Nobody is inside the yellow tape while the 48 V supply is on. It lies 1 m outside everything that the leg can reach | The sheet alone. It stands on one side only |
| **Your finger in a joint** | 1,200 N at 30 mm from the axis, the weight of 120 kg. Under the first limit of 3 N·m still 100 N | Power off before you reach in | A stop: a limp leg still pinches |
| **The leg drops when the power goes,** after every stop too | 4 kg with its carriage, 7 kg with the extra weight | a stop under the carriage, and your hands outside | |
| **Something breaks in the last test and flies** | small pieces of plastic or metal | Everybody stands behind the clear sheet and wears safety glasses | |
| **The stand tips over** | 48 N at the top of its posts are enough without clamps | two clamps, at two corners across from each other | |

There are two red buttons, and two adults who know both. The zone takes about 2.7 × 2.4 m of floor, so plan the room
early. A few programs ask for a hand at the leg while it has power. Then one person does exactly what the program says,
and the other keeps a hand on a red button.

Source: [nobody in the yellow zone](cad/stand/README.md#nobody-in-the-yellow-zone).

## Head and neck

The head runs on 12 V, and its servos are small. It still pinches, because the levers are short (calculated):

| Where | Push, typical | At the shortest lever |
| --- | --- | --- |
| Edge of the neck opening against the neck | 130 N | 160 N |
| Skull or frill against the front hips (on the robot) | 70 N | 140 N |
| Root of the tail against the hind hips (on the robot) | 20 N | 70 N |
| Corner of the mouth | 17 N | 26 N |
| Tip of the beak | 2 N | 2 N |

For most adults a squeezed finger becomes too painful between 37 and 97 N. In the only test we found, a small child's
finger began to deform at 78 N. So **press STOP before a hand goes in, and keep children and visitors an arm's length
away** while the servos have power. STOP takes the power from every servo. Eyes and lights stay on: a head that looks at
you may be safe, and a dark one may not be. The spring that carries the head pulls with up to 33 N. Wear glasses when
you hook it in or out.

Sources: [where it pinches](docs/expression.md#where-it-pinches), [the page of the head](cad/head/README.md).

## The whole robot, later

It is a plan, and so is this section. What is known today:

- **It is heavy and can fall.** It weighs about 20 kg, calculated
  ([the weights in the simulation](simulation/CHANGES.md)). After a stop it takes one second to sit down, then the
  motors let go. From a high stance the last piece is a drop of up to 75 mm, simulated
  ([how the robot sits down](firmware/README.md#how-the-robot-sits-down)).
- **A controller that has gone wrong keeps power for up to 1.8 seconds after a stop.** The part that has to prevent this
  is not designed yet ([a stop of the whole robot](electrical/robot.md#a-stop)).
- **It carries lithium batteries** with 146.5 Wh ([the parts of its electrics](electrical/robot.md#the-parts-and-why)).
  A damaged or wrongly charged one can burn. How to charge, store and carry them is not written yet. **Do not buy any
  now.** Rig, leg and head run on supplies from the wall outlet.
- **People keep their distance** in the first public demos, and nobody touches it
  ([decision P8 in the decision log](hardware/triceratops_build/DECISION_LOG.md)). The proposal is 1 m outside
  everything that it can reach.

## Alone, children, visitors, animals

| Work | You may be alone | Children, visitors, animals |
| --- | --- | --- |
| Look at the robot on the computer, practice on the virtual rig | yes | welcome |
| Saw, drill, screw, wire (chapters 4 to 7, but not parts F and G of chapter 5) | yes, with a phone in reach | not beside the saw or the drill |
| 48 V in the box, a motor on the rig (chapter 5 from part F on, chapters 8 and 9) | **no.** A second person is within earshot and knows the red button and the switch of the strip | out of the room, door closed |
| A leg on its stand (chapters 12 and 13) | **no.** A second adult is in the same room and knows both red buttons | out of the room, door closed |
| The head on its stand, with power | its guide will say, and is not written yet | an arm's length away |

Neither rig nor stand is something to show to an audience. **A cat does not know what yellow tape means,** so animals
stay out whenever a motor has power.

At the end of the day: red button, voltmeter dark, OUTPUT off, strip off, both mains plugs out. The box then has no
voltage, whatever a curious hand presses.

## Before every session

At the rig:

- [ ] The second person is there and knows the red button and the switch of the strip.
- [ ] Children and animals are out, and the door is closed.
- [ ] Rings, watch and scarf are off, sleeves up, hair tied back.
- [ ] Both clamps hold the board. No screw of the setup is loose. Behind the sheet lies no tool, no screw, no cable.
- [ ] The clear sheet stands in both slots.
- [ ] The supply shows 48.0 V, limit 10 A, protection 52 V.
- [ ] The test of the day, `python3 electrical/rig/watch.py test`, has ended with "All nine steps were right"
  ([chapter 5](docs/guide/05-wire-the-rig.md#every-day)).
- [ ] The way to the switch of the strip and the way to the door are free.
- [ ] A phone is in reach, and a fire extinguisher for electrical equipment (in the US with the letter C, such as ABC).

At the leg come [the four tests of its stop circuit](electrical/stop_circuit.md#tests-to-repeat) in place of the test of
the day, and nobody is inside the tape.

## When something has gone wrong

**911 is the emergency number in the US.** If you live elsewhere, write yours beside the red button.

### A motor does not stop, or does what nobody asked for

1. **Press the red button.**
2. Voltmeter still lit, or the motor still pushes: **OUTPUT off, then the switch of the strip.**
3. **Keep your hands out, and never hold the disc.** With an X4 it keeps turning for 10 seconds, and for 18 if the motor
   ran away.
4. Then read what to do if the power does not go, for [the rig](docs/guide/05-wire-the-rig.md#if-the-power-does-not-go)
   or for [the leg](docs/guide/12-wire-the-leg.md#if-the-power-does-not-go). Do not use it before you know the reason.

### Smoke, a burnt smell, something crackles

1. **Red button, switch of the strip.** Then pull both mains plugs, if you can do that without leaning into the smoke.
2. Do not open the box and do not switch on again to see what it was. Let everything cool for an hour: nobody knows
   which part is hot, and no sensor may be near it.
3. **Flames:** everybody out, close the door behind you, call the fire department from outside.
4. Use an extinguisher only if the fire is small, everybody else is out, somebody has called, and your way out is behind
   you. **Never throw water on anything that is still plugged in.**

### Somebody got a shock

1. **Do not touch the person while they touch the wire.** Switch the strip off, pull the plug or open the breaker.
2. If you cannot: push the person away with something dry that does not conduct, such as a wooden broom. Nothing wet,
   nothing of metal.
3. **Call the emergency number.** If the person does not breathe, begin with CPR (pressing the chest) and do what the
   voice on the phone says.
4. **After every shock from the mains, see a doctor,** also if you feel well. A current can do damage inside that you do
   not notice.

### A finger is caught or squeezed

1. **Press the red button.** The motor lets go. Turn it back by hand until the finger is free, and do not tear.
2. Take rings off at once, before the finger swells. Put ice in a cloth on it and hold the hand up.
3. **Go to a doctor at once** if the finger is bent, if you cannot move or feel its tip, if you see bone, if a nail is
   torn off, or if a joint or the palm is hit. Do not pull it straight, and do not splint it yourself.

### A burn

Hold it under cool running water until the pain eases. No ice, no butter, no ointment. If electricity made the burn, go
to a doctor: it can be deeper than it looks.

### Afterwards

1. **Stop for the day.** Leave everything as it is and take pictures.
2. Write down what you did last, what the voltmeter showed and what the program said. Keep the folder of the run in
   `bench_data/`.
3. Do not go on before you know the reason. After a repair in the box, repeat [parts D and
   F](docs/guide/05-wire-the-rig.md#part-d-tests-without-power) of chapter 5.
4. **Tell us,** also if it was your own mistake: [A step did not
   work](https://github.com/mesozoic-labs/triceratops-robot/issues/new/choose). The next builder reads it.

Where this comes from: MedlinePlus on [electrical injury](https://medlineplus.gov/ency/article/000053.htm), [smashed
fingers](https://medlineplus.gov/ency/article/000018.htm) and [burns](https://medlineplus.gov/ency/article/000030.htm),
the CDC on [electrical
hazards](https://www.cdc.gov/natural-disasters/response/what-to-do-protect-yourself-from-electrical-hazards.html), the
U.S. Fire Administration on
[extinguishers](https://www.usfa.fema.gov/prevention/home-fires/prepare-for-fire/fire-extinguishers/). We read them in
search results only, not the pages themselves. A first-aid course teaches more than this page can.

## What nobody has checked

- **No licensed electrician and no expert for machine safety has seen these machines,** neither on paper nor in metal.
  Let somebody who builds control cabinets for a living look at the
  [box of the first leg](docs/guide/12-wire-the-leg.md#part-e-first-power-without-drives) before it gets its first 48 V.
- **Whether a real motor lets go** when it hears nothing for 0.05 seconds. The maker says so, and
  [chapter 9](docs/guide/09-test-the-motors.md#part-1-the-first-run) tests it in the first run.
- **Whether the clamp burns the energy of a braking motor.** A dead clamp lets fast braking destroy the motor.
  [The first braking](electrical/rig/README.md#the-first-braking) shows it in small steps.
- **Whether the clear sheet stops a flying part.**
- **How loud the motors are,** and how strong their magnetic fields are outside the housing.
- **One failure that no program sees:** a motor that turns, but answers for ever with the same angle. It keeps turning
  until you press the button ([what ends a run](firmware/README.md#what-ends-a-run)). That is why your hand stays
  there.
- **The rest of the list:** [open points of the rig](cad/rig/README.md#open-points),
  [of its electrics](electrical/rig/README.md#what-nobody-has-checked-yet),
  [of the stand](cad/stand/README.md#open-points) and [of the controller](firmware/README.md#open-points).
