# 9. Test the motors

**Status, December 2026:** every command has been tried on the virtual board, none on a real motor. What a real one
should show is calculated, or it is what the maker promises. Nobody has measured it.

**What you will have at the end:** a motor that you have seen let go, whenever it is told to and whenever nobody talks
to it. And numbers that nobody has published: how much torque your motors hold for good, how heavy their rotors feel,
how much their gears give, how fast they answer, and whether they can move slowly and quietly. The first two of these
decide which motors the robot gets.

**Time:** two days for each motor (estimated). For about four hours of that you sit beside it while it holds its
torque. **Cost:** nothing new. The brake of setup C is an extra for about $32.

| You need | |
| --- | --- |
| The motor rig | Chapters [4](04-build-the-rig.md) and [5](05-wire-the-rig.md) |
| A motor that has done part A of [chapter 8](08-set-up-the-drives.md) | Begin with the X4 |
| Colored tape, a sharp pencil, a phone that records sound | for the first run |
| A scale that shows 10 g and carries 25 kg, a hook, about 35 kg of anything that hangs | once, for the load cell |
| A quiet room | for the test that listens |

## Safety

- **All rules of [chapter 5](05-wire-the-rig.md#safety) hold on.** Somebody else is within earshot. Every day begins
  with the test of the day.
- **Your hand is at the red button** whenever you type `yes`. Press it as soon as something happens that you do not
  expect. You can always begin again.
- **In parts 1 and 4 nothing sits on the face plate.** The lever arm would whirl around, a loose screw would fly.
- Until a motor has been measured, the board holds it to 3 N·m and 20 rpm. That is slow, but still strong enough to
  break a finger.
- **Change the setup only when all three are true:** the red button is pressed, the voltmeter was lit and is dark now,
  OUTPUT is off.
- From setup A on the board allows the motor's full torque. The end of the arm then presses with the weight of 20 kg
  (X4) or 24 kg (X6). **The clear sheet is in its place before you turn the red button back.**
- **The steel disc holds enough energy to break a finger,** and it goes on turning after you press the red button: the
  button cuts the power, it does not brake. Wait until the disc stands still.
- **The motor gets up to 80 °C hot,** its plate too. Let it cool for an hour before you touch it.
- **However a program ends, the board opens the contactor:** at once after Ctrl-C, a closed window or a pulled cable,
  two seconds later if the computer crashes. Switch OUTPUT off all the same.

**Press the red button and stop for the day** if you smell something burnt, if the motor clicks, scrapes or whistles in
a new way, or if anything happens that this page does not explain.

## The order

It matters. The first run shows that the motor obeys. Until that is written down, no other command moves it. Then setup
A shows what an ampere and a number in a command mean. Only then the board allows more than 3 N·m and 20 rpm.

| | Setup | Commands | Time (estimated) |
| --- | --- | --- | --- |
| 1 | Free: nothing on the face plate | `first-motion`, `direction`, `remember` | half an hour |
| 2 | The load cell on the table, once | `load-cell` | half an hour |
| 3 | [A: arm and load cell](04-build-the-rig.md#step-10-the-lever-arm-and-the-load-cell-setup-a) | `torque-constant`, `scaling`, `torque-constant`, `gear`, `delay`, three times `hold`, then `gear` with the other hole | 6 to 8 hours |
| 4 | Free again | `scaling`, `quiet`, twice `first-braking`, `inertia` | an hour and a half |
| 5 | [B: the steel disc](04-build-the-rig.md#step-9-the-steel-disc-setup-b) | twice `first-braking`, `inertia`, `speed` | an hour and a half |
| 6 | [C: the brake](04-build-the-rig.md#step-11-the-brake-setup-c-an-extra), an extra | `brake` | two hours |

**Every command works the same way.** It says which board answers and **which motor it believes to have on the rig**. It
asks whether the rig stands right, waits for START and OUTPUT, says what will move, and begins only after you typed
`yes`. At the end it prints the result. The recording goes into `bench_data/rig/`, what belongs to the motor into
`calibration/rig.yaml`. If a result cannot be right, the program says so and keeps nothing.

> [!CAUTION]
> **Another motor on the rig needs `setup-drive` before anything else** ([chapter 8](08-set-up-the-drives.md), part A).
> No motor tells its serial number, so only you can see that it is another one. With the entry of the old motor the
> board would allow the new one its full torque, although nobody has seen yet that it lets go.

Begin with this in every new terminal:

```bash
source ~/trike/bin/activate
export TRIKE_ROBOT=rig
```

## Part 1: The first run

![The motor rig with an X4, output free](images/rig/overview.png)

**Setup: free, nothing on the face plate. The clear sheet is in its place. One hand at the red button.**

### Does it obey?

Everything that comes later rests on three things, and only the motor itself can show them.

```bash
python -m trike_bench first-motion
```

It takes a minute. The motor is pushed until it turns, and told to let go. The same once more in another way of
commanding it. Then the board falls silent three times while the motor turns very slowly. At the end the motor turns
with 5, 10 and 19 rpm to both sides. **Listen.**

| It says at the end | What it means |
| --- | --- |
| `1. It tells its angle while it gets orders` | Right with less than 1 of 100 answers missing, and between 0.95 and 1.05 times as far as its speed says. Without this the board would steer it blind |
| `2. It lets go when it is told to` | Right when it comes to rest within 2 seconds, both times |
| `3. It switched itself off when the board fell silent` | Right with 3 times out of 3. That is what stops the motor when the computer, the Teensy or a cable fails |
| The six speeds | Right when each is what was asked for, give or take a tenth |
| The amperes of the six speeds | Near 0.1 A for an X4, near 0.8 A for an X6. That is what its friction should need (calculated from the maker's back-drive torque). Up to three times as much is no reason to worry (our choice) |

**If it says `STOP HERE`,** believe it. The last line names the reason. OUTPUT off. Nothing is written down, and no
other command moves this motor. Look at its plug and at the CAN wires, and try once more. If it says the same again,
send us the folder of the run, and ask the maker about what failed: 0x92 is the question for the angle, 0x80 the order
to let go, 0xB3 the time of silence after which the motor switches itself off.

**If much more current flows in one place or in one direction,** something rubs. Power off, turn the face plate by
hand, look at [step 5 of chapter 4](04-build-the-rig.md#step-5-spacers-and-face-plate). The same if it scrapes, clicks
or whistles. If the noise comes from inside a new motor, send the shop a recording.

**Record the sound with your phone,** from one meter away: start `first-motion` once more for it. Keep the file with
the motor's serial number. Nobody can tell you yet how a healthy one sounds. Your recording is what you compare with
when it sounds different one day.

### Which way does it count?

The maker does not say whether the motor's angle grows with the clock or against it. If this is wrong, a leg runs into
its stop with full force. So you look, five times.

1. Red button, voltmeter dark, OUTPUT off, sheet out. Stick a piece of tape on the rim of the face plate and put the
   sheet back.

   ![Seen from the front: tape to the left means a, tape to the right means c](images/drives/direction.svg)

2. Start the test. The motor turns by a quarter of a turn, five times, in an order that you do not know. Each time type
   `a` for against the clock or `c` for with the clock.

   ```bash
   python -m trike_bench direction
   ```

   Right when it says which way the motor counts, and `Written into ...`.

If your five answers do not agree with each other, nothing is written. Do it again: it takes a minute. Part 3 checks
the answer once more with the lever arm.

### Does it remember where it stands?

A leg finds its zero only once, with pins ([chapter 13](13-zero-and-test-the-leg.md)). That is worth something only if
the motor still knows its angle after the power was off, and also when somebody moved it meanwhile.

1. Power off as before, sheet out. Draw a fine pencil line across the rim of the face plate and on across the plate
   behind it. Sheet back in.
2. Start the test and do what it says. It switches off twice. The second time you turn the face plate by hand, by about
   a quarter of a turn. Then the motor turns itself back to where it believes the line is.

   ```bash
   python -m trike_bench remember
   ```

   Right when the two halves of the line meet again, to a millimeter, and the program says `the zero of a joint holds`.

A motor that only knows the angle of its rotor and has lost count of the turns misses the line by 9 mm (X4), by 16 mm
(X6), or by a multiple of that. A leg with this motor would need its pins before every start. Tell us before you go on.

## Part 2: The load cell

Everything in setup A rests on it. Do this once, before the rod ends go to their places on the rig. No motor and no 48
V are needed, only the box with its Teensy.

1. Weigh out three weights of about 5, 10 and 20 kg, each with the string that carries it. Water canisters are fine.
   Weigh them piece by piece if your scale does not carry them. 10 g in 5 kg are 0.2 %.
2. Screw both rod ends into the load cell as in
   [step 10](04-build-the-rig.md#step-10-the-lever-arm-and-the-load-cell-setup-a), connect its cable, and start:

   ```bash
   python -m trike_bench load-cell
   ```

3. Do what it says: the load cell lies on its side, then hangs from a hook by one rod end, then carries each weight.
   Keep your feet away from below.

   Right when `The weights lie within ... % of a straight line` shows 0.3 or less. If not, something touched the weight
   or the hook gave way. Do it again.

The factor may differ from the data sheet by up to 5 %. Your weights count.

**Later, whenever the load cell goes back to the rig,** read its zero again first. It lies on its side for that, and
the program needs a few seconds:

```bash
python -m trike_bench load-cell --zero
```

If the zero has moved by more than the weight of half a kilogram, somebody has pulled too hard at the load cell. Then
calibrate it with the weights again.

## Part 3: Setup A, the locked arm

![Setup A: the arm on the face plate, held by the load cell](images/rig/setup-a.png)

Build it after [step 10 of chapter 4](04-build-the-rig.md#step-10-the-lever-arm-and-the-load-cell-setup-a): the 110 mm
hole for an X4, the 160 mm hole for an X6. The arm moves by less than half a degree in all these tests. **If it swings
freely, something is loose: press the red button.**

### How much torque does an ampere make, and what do the numbers mean?

```bash
python -m trike_bench torque-constant
python -m trike_bench scaling
python -m trike_bench torque-constant
```

- The first one uses 3 N·m. It also proves that you answered right in `direction`: the arm has to press upward first.
- `scaling` finds out what stiffness and damping mean to this motor. Its manual can be read in two ways, which differ
  by a factor of 2 for the stiffness and of 10 for the damping.
- The second `torque-constant` goes up to 21 N·m (X4) or 37.8 N·m (X6) and is the one that counts.

| Result | Expected | If not |
| --- | --- | --- |
| Torque for each ampere, times the maker's figure | near 1.0, or near 0.71 if the motor counts peak amperes | Anything else: is it the right hole, and did you do part 2? |
| Friction between going up and going down | 0.1 to 0.5 N·m for an X4, up to 2 N·m for an X6 (estimated) | More: the rod ends or the arm rub somewhere |
| `scaling` | It names one reading and a common factor between 0.9 and 1.1 | Outside that it keeps nothing. Take it once more. If it stays, write to us |

It may say `Not decided here`. The rest follows in part 4.

### How much does the gear give?

```bash
python -m trike_bench gear
```

This is the first half. It needs the other hole of the arm as well, and that comes last in this setup.

### How long until the torque arrives?

```bash
python -m trike_bench delay
```

The torque jumps 200 times, by 6 N·m with an X4 and by 12 N·m with an X6. The table shows how long the way takes from
this program to the torque at the load cell. The swing of the arm is taken off already.

**99 of 100 jumps must arrive within 10 ms.** The walk of the robot is judged with that number. If yours is slower, the
robot can still walk, but it has to learn it with your number. Say so when you send your results.

### How much torque does it hold for good?

The most important test, and the longest one. The motor presses on the locked arm until it gets no warmer: an X4 with 7
N·m, an X6 with 10 N·m. The program works out how much it would hold if it were allowed to get 71 °C warmer than the
room.

```bash
python -m trike_bench hold
```

1. Thermistor 1 sits on the motor, 2 on its plate, 3 hangs in the air beside the rig, not above it and not in the sun.
2. Read the amperes on the supply whenever the program asks: before and at the end. So it learns how many watts became
   heat.
3. **Stay in the room.** It takes 60 to 90 minutes. Every two minutes a line tells how warm the motor is.
4. **Do it in three positions,** because a motor that stands still heats its windings unevenly. First as built. Then
   with the upper rod end one full turn farther out, then one full turn farther in than as built. To turn it:
   - red button, voltmeter dark, OUTPUT off, sheet out. The plate is hot;
   - take the upper M8 × 40 out and swing the load line to the right;
   - loosen the upper thin nut, turn the rod end by one full turn, and tighten the nut again;
   - swing the line back, put screw, washers and locknut in as before, and the sheet.

After the third run it says which torque counts, the weakest of the three, and which row of
[What the answers decide](../../cad/rig/README.md#what-the-answers-decide) fits. The table has two columns, for light
and for heavy rotors. Which one is yours comes out in part 5.

- **Compare the result as it is.** This rig cools a motor better than the leg will, and a leg loses some torque on its
  way to the foot. Both are in the table already.
- **If it stops at 82 °C,** let everything cool for an hour and start again with the torque that it names. The result
  comes out the same.
- **An X4 that holds about 8 N·m or more** can carry the robot at every joint, as planned. The maker promises 8.5 N·m.
  The exact limits depend on the weight of the robot, so they stand only in that table.

### The other hole of the arm

1. Red button, voltmeter dark, OUTPUT off, sheet out. Hang the load line into the other hole, with its bracket in the
   place that [step 10, point 7](04-build-the-rig.md#step-10-the-lever-arm-and-the-load-cell-setup-a) names for it.
2. For an X4:

   ```bash
   python -m trike_bench gear --hole 160
   ```

   For an X6 write `--hole 110`.

| Result | Expected | What it means |
| --- | --- | --- |
| The gear gives | about 0.007° for each N·m, a stiffness near 8,600 N·m/rad (estimated from gears of this size) | Softer is good for a foot that stumbles, and bad for precise steps |
| The play | an X4: up to 0.25° (maker) | Write it down. [Chapter 13](13-zero-and-test-the-leg.md) looks whether it grows |
| `the drive reads its angle behind the gear` | possible: the maker's manual does not say it clearly | Then the gear stays unknown. Tell us that as well |

**If `delay` said that the arm swings with less than 50 Hz,** take it once more here with `--hole 160`. The shorter way
of the load line makes the arm swing faster, and the result gets sharper.

## Part 4: Free again

Take arm and load line off. Nothing sits on the face plate. From now on the board knows this motor and lets it turn
fast.

### The rest of the scaling, and the test that listens

```bash
python -m trike_bench scaling
python -m trike_bench quiet
```

`quiet` is not a side dish. This robot shows moods. When it breathes, bows or leans, its joints creep with a few
degrees per second, and a motor that jerks or whines there spoils it. Nobody can read that from a data sheet.

The motor creeps with 3, 10 and 30 degrees per second. Switch off what hums in the room, stand one meter away, and say
what you heard.

| Result | It means |
| --- | --- |
| Evenly, and you heard nothing or a whisper | This motor suits slow gestures |
| Evenly, but clearly to hear | Fine for a robot that people see outdoors or in a loud hall. A cover may help |
| In jerks, or it stood still in between | It spoils gestures. If the X4 does it, too, tell us. If only the X6 does it, that counts against more X6 in the robot |

Record it with your phone as well. A whine that is hard to describe is easy to send.

### The first braking

A motor that brakes is a generator. It sends energy back into the 48 V line, and the clamp in the box has to burn it.
**If the clamp is dead, a fast stop destroys the motor.** No test without a motor can show whether it works. So the
energy grows in small steps.

```bash
python -m trike_bench first-braking
python -m trike_bench first-braking --button
```

The first one turns with 5 rpm, brakes, and goes a quarter faster each time. The second one does the same, but you
press the red button each time: then the clamp has to work without the supply. After each press: OUTPUT off, button
back, START, OUTPUT on.

| It says | It means |
| --- | --- |
| `The clamp has not been needed yet. With the disc it will be` | Go on. A bare motor gives back too little to prove anything |
| `Without the supply the bus rose by ... V at most` | Go on. Between 0 and 3 V are fine |
| `THE CLAMP DOES NOT BURN THE ENERGY`: the bus rose by more than 3 V | The program stops. **No faster motion, no disc, no leg** until the clamp is repaired. See [the first braking](../../electrical/rig/README.md#the-first-braking) |

**A dead clamp stays dead for the program,** whatever an older test said and whatever motor is on the rig, until you
have repaired it and `first-braking` with the disc has gone well. Do both rows again after every change at the clamp or
its wires. Later tests with a fast motor begin with some gentle stops of their own and watch the voltage.

### How heavy does the rotor feel? First half

```bash
python -m trike_bench inertia
```

The motor swings its bare face plate to and fro. It cannot say yet how heavy the rotor is, only how fast it speeds up.
The answer comes with the disc.

## Part 5: Setup B, the steel disc

![Setup B: the steel disc on the face plate](images/rig/setup-b.png)

Mount the disc after [step 9 of chapter 4](04-build-the-rig.md#step-9-the-steel-disc-setup-b). Weigh it before, without
its ring. An error of 1 % in the weight is an error of 1 % in the result.

```bash
python -m trike_bench first-braking
python -m trike_bench first-braking --button
python -m trike_bench inertia
python -m trike_bench speed
```

| Command | What happens | Right when |
| --- | --- | --- |
| `first-braking` | as in part 4, now with much more energy | `The clamp works`. The voltage rises by 2 to 3 V, and no more |
| `first-braking --button` | the same, stopped by you | `the clamp also works alone`. It rises by 0 to 3 V |
| `inertia` | Some gentle stops, then the disc swings to and fro, up to 60 rpm | Its torque check differs by 5 % or less from `torque-constant` |
| `speed` | Some gentle stops, then up to 83 rpm (X4) or 107.8 rpm (X6), then braking harder and harder | The speeds are as asked for. The voltage stays below 4 V more than at rest |

**What the inertia decides.** The maker's own figure for the X4 can be read in two ways, a factor of ten apart: 0.011
or 0.106 kg·m² at the output. The program says `LIGHT` or `HEAVY`, and that is the column of
[the table](../../cad/rig/README.md#what-the-answers-decide) in which your result of `hold` belongs. A heavy rotor
costs torque in every step, and it hits its own gear harder when the foot stumbles.

**If the torque check is off by more than 5 %,** one of the two tests is wrong. Look at the weight and the diameter of
the disc first, then at the hole of the arm, then at part 2.

## Part 6: Setup C, the brake (an extra)

![Setup C: the disc rubs on a cork ring and hangs on the load cell](images/rig/setup-c.png)

Everything so far measured torque at rest or speed without load. A walking robot needs both at once. The brake shows
how much torque is left while the motor turns, and how warm it gets. Cork wears, fades and grabs, so take the numbers
as a check, not as a decision.

```bash
python -m trike_bench brake
```

Begin with a loose spring. The motor turns with 5, 10, 20 and 30 rpm to both sides. To press harder: red button, dark
voltmeter, OUTPUT off, then a quarter turn at the nut. Stop when it smells burnt. Expected: an ampere makes at most a
tenth less torque than at rest (estimated).

## What the numbers decide

```bash
python -m trike_bench report
```

This writes everything that you found into `bench_data/rig/report.md`, with a list of what is still missing.

| Number | From | What it decides |
| --- | --- | --- |
| Lets go when it is told to, and when nobody talks to it | `first-motion` | Whether anybody goes on with this motor at all |
| **Torque for good** | `hold` | Which motors the robot gets. The program names the row of [the table](../../cad/rig/README.md#what-the-answers-decide): X4 at every joint, or X6 at the hind knees, or more |
| **Weight of the rotor** | `inertia` | Which column of that table counts. How hard a stumble hits the gear. The simulated robot has to learn to walk with it |
| **Slow and quiet** | `quiet` | Whether the robot can breathe, bow and lean without jerks and noise. If one kind of motor cannot, that counts against it at the joints that make gestures |
| Delay | `delay` | Whether the walk that was tried in simulation is possible as it is |
| What the gear gives, and its play | `gear` | How hard the gear is hit when a foot stumbles. Together with the last test of [chapter 13](13-zero-and-test-the-leg.md) it decides whether the X4 is strong enough for a leg at all |
| Torque per ampere, meaning of the commands | `torque-constant`, `scaling` | No choice. But without them the board gives no motor its full torque |
| Voltage while braking | `first-braking`, `speed` | Whether one clamp is enough for one motor. Twelve motors that brake at once need a test of their own |

**Before you order more motors,** let the robot walk once more in simulation with your numbers. Until then the table is
only the best guess that we have.

**Then do the same with the other motor.** An X4 leaves the rig with
[part B of chapter 8](08-set-up-the-drives.md#part-b-the-number-of-its-place-in-the-leg), where it gets its number for
the leg. [Put the X6 on the rig](04-build-the-rig.md#put-the-x6-on-the-rig), do part A of chapter 8 with it, and come
back to part 1. Only part 2 is done for good: the load cell keeps its factor.

**[Send us what you found](../../CONTRIBUTING.md#send-in-measurements),** also when it looks wrong. Yours may be the
first measured numbers of this motor. This copies everything into the folder
[`measurements/`](../../measurements/README.md) and says how to send it:

```bash
python -m trike_bench share
```

An old recording can be worked out again at any time, for example after somebody has improved a program. No motor is
needed. Put in the folder that you want:

```bash
python -m trike_bench analyze bench_data/rig/2027-01-15_141210_hold
```

## If it does not work

| You see | Do this |
| --- | --- |
| `Nobody has seen yet whether motor ... lets go when it is told to` | `first-motion` is missing, or it has said `STOP HERE` |
| `This is not the motor that you believe to have on the rig` | Look at the label of the motor. Then `setup-drive`, part A of [chapter 8](08-set-up-the-drives.md) |
| `The last first braking with the disc ... was not good` | The clamp was dead. Repair it, then `first-braking` with the disc |
| `The board has stopped: a sensor stopped answering, a motor stopped telling its angle, or its angle and its speed do not fit together` | The plug of the motor or of the load cell. If it happens in the first run of a motor and both plugs are in, we may read its speed in a wrong scale. Do nothing else with it and send us the folder of the run |
| `The board still holds this motor to 20 rpm` | `torque-constant` and `scaling` in setup A are missing, or `scaling` in part 4 |
| `The motor had no power for a moment ...` | Somebody pressed the button, or OUTPUT was off for a moment. The board forgets a motor on the rig when it loses power. Start the command again, it tells the board everything once more |
| `The arm went down where it should go up` | An answer in `direction` was wrong, or the two signal wires of the load cell are swapped. Do `direction` again first |
| `The clocks of the board and of the computer contradict each other` | The computer has too much else to do. Close other programs, then `delay` again |
| `the load cell felt ... where ... were asked for` | The arm touches something, or part 2 is missing, or the wrong hole was named |
| `The recording cannot be written` | The disk of the computer is full. Make room, then start the command again |
| `it did not settle: too hot` | Let everything cool. Start `hold` with the torque that it names |
| The motor clicks, and its angle at rest has moved by a degree or two | The face plate has slipped. [Chapter 4](04-build-the-rig.md#step-5-spacers-and-face-plate), step 5, with new screws |
| `The board has stopped: a drive does not answer` | The CAN cable or the plug of the motor. After that the usual order: OUTPUT off, red button back, START, OUTPUT on |

## Check before you go on

- [ ] `first-motion` has said its three sentences without `STOP HERE`. The sound is recorded.
- [ ] `direction`: five answers that agree. `remember`: the pencil line met again.
- [ ] `python -m trike_bench report` lists nothing under "Not done yet" but `stops`, and `brake` if you left setup C
  out.
- [ ] `hold` has all three positions.
- [ ] The first braking with the disc has said `The clamp works` and, with the red button, `the clamp also works alone`.
- [ ] The torque check of `inertia` is within 5 %.
- [ ] You know which row of the table your motors are in, and `quiet` has an answer for each kind of motor.
- [ ] The motor has its joint's number, and the number is written on it.

Next: [the gates](README.md#the-gates) say what comes now. Order nothing for the leg before that.
