# 9. Test the motors

**You need:** the motor rig from [chapter 5](05-wire-the-rig.md), wired and tested, and on it a motor that has done part
A of [chapter 8](08-set-up-the-drives.md).

**Status, December 2026:** every command has been tried on the virtual board, none on a real motor. What a real one
should show is calculated, or it is what the maker promises. Nobody has measured it.

**What you will have at the end:** a motor that you have seen come to rest, whenever it is told to let go and whenever
nobody talks to it. And numbers that nobody has published: how much torque your motors hold for good, how heavy their
rotors feel, how much their gears give, how fast they answer, and whether they can move slowly and quietly. The first
two of these decide which motors the robot gets.

**Time:** two days for each motor (estimated). For up to four and a half hours of that you stay near it while it holds
its torque. **Cost:** nothing new. The brake of setup C is an extra for about $32.

| You need | Note |
| --- | --- |
| The motor rig | Chapters [4](04-build-the-rig.md) and [5](05-wire-the-rig.md) |
| A motor that has done part A of [chapter 8](08-set-up-the-drives.md) | Begin with the X4 |
| Colored tape, a sharp pencil, a phone that records sound | for the first run |
| A scale that shows 10 g and carries 25 kg, three weights of about 5, 10 and 20 kg, and something to hang them from, one at a time: a hook in a ceiling beam, or a pull-up bar, made for 50 kg or more, and 2 m of cord that carries as much. Not in plasterboard, not a lamp hook, and not on the rig | once, for the load cell |
| A quiet room | for the test that listens |

## Safety

- **All rules of [chapter 5](05-wire-the-rig.md#safety) hold on.** Somebody else is within earshot. Every day begins
  with the test of the day.
- **Your hand is at the red button** whenever you type `yes`. Press it as soon as something happens that you do not
  expect. You can always begin again.
- **In parts 1 and 4 nothing sits on the face plate.** The lever arm would whirl around, a loose screw would fly.
- Until a motor has been measured, the board holds it to 3 N·m (X4) or 6 N·m (X6) and 20 rpm. That is slow, but still
  strong enough to break a finger.
- **Change the setup only when all three are true:** the red button is pressed, the voltmeter was lit and is dark now,
  OUTPUT is off.
- From setup A on the board allows the motor's full torque. The end of the arm then presses with the weight of 20 kg
  (X4) or 24 kg (X6). **The clear sheet is in its place before you turn the red button back.**
- **The steel disc holds enough energy to break a finger,** and it goes on turning after you press the red button: the
  button cuts the power, it does not brake. Wait until the disc stands still.
- **The motor gets up to 80 °C hot,** its plate too. Wait until motor and plate both show less than 45 °C (the first two
  temperatures in the line of `watch.py`). That can take an hour.
- **However a program ends, the board opens the contactor:** at once after Ctrl-C, a closed window or a pulled cable,
  two seconds later if the computer crashes. Switch OUTPUT off all the same.

**Press the red button and stop for the day** if you smell something burnt, if the motor clicks, scrapes or whistles in
a new way, or if anything happens that this page does not explain.

**If the voltmeter stays lit after you pressed the red button,** switch OUTPUT off, then the strip, and keep your hands
away. Then go to [If the power does not go](05-wire-the-rig.md#if-the-power-does-not-go).

## The order

It matters. The first run shows that the motor obeys. Until that is written down, no other command moves it. Then setup
A shows what an ampere and a number in a command mean. Only then the board allows full torque and speed.

| No. | Setup | Commands | To practice, add | Time (estimated) |
| --- | --- | --- | --- | --- |
| 1 | Free: nothing on the face plate | `first-motion`, `direction`, `remember` | nothing | half an hour |
| 2 | The load cell on the table, once | `load-cell` | cannot be practiced | half an hour |
| 3 | [A: arm and load cell](04-build-the-rig.md#step-10-the-lever-arm-and-the-load-cell-setup-a) | `torque-constant`, `scaling`, `torque-constant`, `gear`, `delay`, three times `hold`, then `gear` with the other hole | `--setup arm` | 5 to 8 hours |
| 4 | Free again | `scaling`, `quiet`, twice `first-braking`, `inertia` | nothing | an hour and a half |
| 5 | [B: the steel disc](04-build-the-rig.md#step-9-the-steel-disc-setup-b) | twice `first-braking`, `inertia`, `speed` | `--setup disc` | an hour and a half |
| 6 | [C: the brake](04-build-the-rig.md#step-11-the-brake-setup-c-an-extra), an extra | `brake` | `--setup brake --brake 5` | two hours |

**Every command works the same way.** It says which board answers and **which motor it believes to have on the rig**. It
asks whether the rig stands right, waits for START and OUTPUT, says what will move, and begins only after you typed
`yes`. Then it feels whether the rig really stands as you said. At the end it prints the result, **and how far off that
may be.** The recording goes into `bench_data/rig/`, what belongs to the motor into `calibration/rig.yaml`. If a result
cannot be right, the program says why and keeps nothing. `y` always means that all is well.

**What went wrong once is not forgotten.** A motor that did not let go, a clamp that did not burn, two results that
contradict each other: that is written into `calibration/rig.yaml`, and it stays there. The next run of the same command
asks `What have you changed since then?` Write it down in a few words, for example `new plug on the CAN cable`. A good
run after that closes the matter. Only Enter means that you have changed nothing. Then nothing is closed, however good
the run is: **what goes wrong only sometimes is worse than what always does.** If you do not find the reason,
[send us](../../CONTRIBUTING.md#send-in-measurements) the folders of all these runs.

> [!CAUTION]
> **Another motor on the rig needs `setup-drive` before anything else** ([chapter 8](08-set-up-the-drives.md), part A).
> No motor tells its serial number, so only you can see that it is another one. With the entry of the old motor the
> board would allow the new one its full torque, although nobody has seen yet that it lets go.

Begin with this in every new terminal:

```bash
source ~/trike/bin/activate
export TRIKE_ROBOT=rig
```

### Practice first

Everything but `load-cell` works on the virtual board, without a rig. Do it there once before you do it with a motor.

1. Build the virtual board as in [part A of chapter 7](07-flash-the-teensy.md#part-a-try-it-without-a-teensy). Start
   it in a terminal of its own. Add the words from the table for the setup that you want, and `--dut x6` for an X6.

   ```bash
   firmware/start_virtual_board.sh --profile bench --missing 2
   ```

2. Work in a second terminal, under another name than that of your rig:

   ```bash
   source ~/trike/bin/activate
   export TRIKE_ROBOT=practice
   python -m trike_bench setup-drive
   ```

3. The virtual board presses START by itself. What else a hand would do, you type into its terminal:

   | You type | It means |
   | --- | --- |
   | `stop`, later `release` | the red button |
   | `supply off`, later `supply on` | OUTPUT |
   | `hand dut 90`, then `hand dut off` | You turn the face plate to 90 degrees, then let go. `status` tells where it stands |
   | `status`, before and after a turn | You look which way the plate went, for `direction`: a larger angle is against the clock |
   | `finger 3`, later `finger off` | You hold the end of thermistor 3 between two fingers, as `hold` asks you to |
   | `set rod_out 0.00125` | The upper rod end is one full turn farther out, for the second `hold`. For the third one `set rod_out -0.00125` |

4. `hold` takes just as long as in life, unless both know that they may hurry: add `--heat-speed 60` to the start of the
   board, and to `hold` as well. For `gear` with the other hole start the board with `--arm-length 0.160` (X4) or
   `--arm-length 0.110` (X6). The virtual steel disc is the one of the drawing: 3.77 kg, 320 mm, 8.4 mm and 6 mm.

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
with 5, 10 and 19 rpm to both sides. **Listen.** Then it asks: `Did it turn evenly to its end each time, without
scraping, clicking or knocking?`

| It says at the end | What it means |
| --- | --- |
| `1. It tells its angle while it gets orders` | Right with less than 1 of 100 answers missing, and between 0.95 and 1.05 times as far as its speed says. Without this the board would steer it blind |
| `2. It comes to rest when it is told to let go` | Right within 2 seconds, both times. The program sees that it stands. It cannot see whether it is limp or holds its place. **So no hand goes past the clear sheet before the voltmeter is dark.** Whether it is really limp, your hand feels on the leg, in [part B of chapter 13](13-zero-and-test-the-leg.md#which-way-does-each-joint-turn) |
| `3. It switched itself off when the board fell silent` | Right with 3 times out of 3. That is what stops the motor when the computer, the Teensy or a cable fails |
| The six speeds | Right when each is what was asked for, give or take a tenth |
| The amperes of the six speeds | Near 0.1 A for an X4, near 0.8 A for an X6. That is what its friction should need (calculated from the maker's back-drive torque). Up to three times as much is no reason to worry (our choice) |

**If it says `The motor may be fine`,** the last line names what to look at: a plug, a screw that rubs, a sound that
you heard. Put that right and take the test again. Until it is good, no other command moves this motor.

**If it says `STOP HERE`,** believe it: this motor has shown that it does not obey. OUTPUT off. Send us the folder of
the run, and ask the maker about what failed: 0x92 is the question for the angle, 0x80 the order to let go, 0xB3 the
time of silence after which the motor switches itself off. No other command moves this motor before you have changed
something, written it down and seen a good run. A second try that goes well by itself does not count.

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
(X6), or by a multiple of that. Then the program says `IT DOES NOT KNOW HOW FAR IT WAS TURNED WHILE IT HAD NO POWER`.
That is no fault of this motor, and you can go on with it. But a leg with it needs its pins and `zero` again after every
time that it moved without power. [Tell us](../../CONTRIBUTING.md#send-in-measurements): nobody knows it yet of these
motors.

## Part 2: The load cell

Everything in setup A rests on it. Do this once, before the rod ends go to their places on the rig. No motor and no 48
V are needed, only the box with its Teensy.

1. **Take only a scale that has passed the check with the steel disc:**
   [step 9 of chapter 4](04-build-the-rig.md#step-9-the-steel-disc-setup-b), point 1. Every torque of this rig is as
   wrong as this scale. Weigh out three weights of about 5, 10 and 20 kg, each with the string that carries it. Water
   canisters are fine. Weigh them piece by piece if your scale does not carry them. 10 g in 5 kg are 0.2 %.
2. Screw both rod ends into the load cell as in
   [step 10](04-build-the-rig.md#step-10-the-lever-arm-and-the-load-cell-setup-a), connect its cable, and start:

   ```bash
   python -m trike_bench load-cell
   ```

3. Do what it says: the load cell lies on its side, then hangs from that hook or bar by one rod end, then carries each
   weight, one at a time, a hand's width above the floor. Never more than 20 kg. Keep your feet away from below. **Hang
   it on the cord, so low that its cable lies loose beside the box.** A cable that pulls changes the number.

   Right when `The weights lie within ... % of a straight line` shows 0.3 or less. If not, something touched the weight
   or the hook gave way. Do it again.

The factor may differ from the data sheet by up to 5 %. Your weights count. **Without this part every torque may be 5 %
off,** and the programs say so with every result.

This one cannot be practiced on the virtual board.

**Later, whenever the load cell goes back to the rig,** read its zero again first. It lies on its side for that, and
the program needs a few seconds:

```bash
python -m trike_bench load-cell --zero
```

If the zero has moved by more than the weight of half a kilogram since the day of the weights, somebody has pulled too
hard at the load cell. Then calibrate it with the weights again.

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

- Each time it asks first **in which hole the load line hangs. Look, do not guess.** Enter takes your last answer.
- The first one uses 3 N·m (X4) or 6 N·m (X6). It begins with a gentle push. That shows whether you answered right in
  `direction` and whether the load cell feels the push the right way round.
- `scaling` finds out what stiffness and damping mean to this motor. Its manual can be read in two ways, which differ
  by a factor of 2 for the stiffness and of 10 for the damping.
- The second `torque-constant` first presses once with 3 or 6 N·m to find the friction of the gear. Then it goes up to
  21 N·m (X4) or 37.8 N·m (X6). It is the one that counts.

| Result | Expected | If not |
| --- | --- | --- |
| Torque for each ampere, times the maker's figure | near 1.0, or near 0.71 if the motor counts peak amperes | Anything else: is it the right hole, and did you do part 2? |
| Friction in the gear | 0.1 to 0.5 N·m for an X4, 0.6 to 2 N·m for an X6 (estimated) | More: the rod ends or the arm rub somewhere |
| `scaling` | It names one reading and a common factor between 0.8 and 1.2 | It keeps nothing and says what it saw. Do what it says, then take it once more |

**The usual mistake:** the load line hangs in the other hole. Nothing looks wrong. An X4 in the 160 mm hole then shows a
factor of 0.69, just like a motor that counts peak amperes, and an X6 in the 110 mm hole one of 1.45. The program tells
you when a number fits the other hole. **Only an X6 that counts peak amperes looks like a good one there** (factor
1.03). Then `scaling` refuses, because all its torques seem 1.45 times too large. So when a test keeps nothing, look at
the arm first.

It may say `Not decided here`. The rest follows in part 4.

### How much does the gear give?

```bash
python -m trike_bench gear
```

This is the first half. It needs the other hole of the arm as well, and [that comes last](#the-other-hole-of-the-arm)
in this setup, after `delay` and the three `hold`.

### How long until the torque arrives?

```bash
python -m trike_bench delay
```

**Close every other program first.** A busy computer is slow, and then its clock and that of the board may contradict
each other. If the program says so, do it again.

The torque jumps 200 times, by 6 N·m with an X4 and by about 11 N·m with an X6. The table shows how long the way takes
from this program to the torque at the load cell. The swing of the arm is taken off already. What stays is rather too
long than too short, by 1 ms at most, because gear and arm need a moment that nobody can tell from the motor's own.

**99 of 100 jumps must arrive within 10 ms.** The walk of the robot is judged with that number. The program says
whether that is `met`, `NOT MET` or `too close to call`. If yours is slower, the robot can still walk, but it has to
learn it with your number. Say so when you send your results.

### How much torque does it hold for good?

The most important test, and the longest one. The motor presses on the locked arm, with 10 N·m (X4) or 15 N·m (X6) at
first. When its own sensor shows 78 °C, the program takes torque away, so that it stays that warm. The plate and the air
around get warmer as well, so the torque goes on falling, more and more slowly. The program works out where that ends:
**how much the motor would hold for good if it were 71 °C warmer than the room.**

```bash
python -m trike_bench hold
```

1. Thermistor 1 sits on the motor, 2 on its plate, 3 hangs in the air beside the rig, not above it and not in the sun.
   They also watch the motor's own thermometer, because the board goes by that one when it protects the motor. So the
   program does not begin before all three give a number.

   **They all look alike, and with 2 and 3 swapped the answer is 12 to 19 % too good** (simulated). So before the first
   run with a motor you hold the end of number 3 between two fingers, until the program says which one gets warm. While
   the motor presses, housing, plate and air have to be warm in this order. If they are not, or if the air climbs by
   more than 4 °C, the run ends and does not count.
2. **The air has to stand still.** Every fan, heater and air conditioner off, window and door closed, and nothing around
   the motor but the tape of thermistor 1. Moving air cools the motor, and the answer gets up to 8 % too good
   (simulated). No number shows that afterward.
3. Read the amperes on the supply when the program asks, before it begins. **Write them down whenever you look later.**
   At the end it asks for the last ones, because the motor is limp by then. So it learns how many watts became heat.
4. **Stay near it.** It takes 30 to 90 minutes. Every five minutes a line tells how warm the motor is, and between which
   torques the answer lies by now. It ends by itself, either because the answer is clear enough or after 90 minutes. It
   says which.
5. **Do it in three positions,** because a motor that stands still heats its windings unevenly: `built`, `out` and `in`.
   First as built. Then with the upper rod end one full turn farther out than as built. Then one full turn farther in
   than as built, and that is **two full turns in** from where it was the second time. To turn it:
   - **wait until motor and plate both show less than 45 °C** (the first two temperatures in the line of `watch.py`).
     That can take an hour. Switch OUTPUT off for it. The thermistors go on working without the 48 V;
   - red button, voltmeter dark, OUTPUT off, sheet out;
   - take the upper M8 × 40 out and swing the load line to the right;
   - **hold the load cell at its upper block** while you loosen the upper thin nut. It is made for pull, not for twist,
     and nobody sees from outside that it has been twisted. Turn the rod end by full turns, and tighten the nut again,
     still with your hand on the upper block;
   - swing the line back, put screw, washers and locknut in as before, and the sheet.

   The program feels at its first gentle push whether the arm stands somewhere else than before. If nobody has turned
   the rod end, it says so and does not begin.

Right when each run ends with `With 71 K it holds ... N·m for good in this position`, and with two numbers between
which it lies. **The friction in the gear would hide a part of the load,** 0.1 to 0.5 N·m in an X4 and up to 2 N·m in an
X6. So the program presses once more at the end, up and down, and takes the friction out.

After the third run it says which torque counts, the weakest of the three, and which row of this table fits. The numbers
say what the X4 has to hold:

<!-- made by cad/rig/build.py: answers -->

| The robot gets | 18.5 kg, light rotor | 18.5 kg, heavy rotor | 20 kg, light rotor |
| --- | --- | --- | --- |
| X4 on all six joints, as planned | 7.9 N·m or more | 8.7 N·m or more | 8.7 N·m or more |
| X4 on all six, but the robot rests in between | 7.2 to 7.9 N·m | 7.9 to 8.7 N·m | 7.9 to 8.7 N·m |
| X6 on the two hind knees | 5.8 to 7.2 N·m | 6.2 to 7.9 N·m | 6.2 to 7.9 N·m |
| X6 on the two hind hips as well, or a robot that only crawls | less | less | less |

<!-- end: answers -->

- **Go by the last column for now.** The robot is planned to weigh 18.5 kg. With the electric parts chosen so far it
  comes to about 20 kg (calculated), and its body is not drawn yet. The program gives its answer for both weights.
- **Light or heavy rotor?** That comes out in part 5. Until then the program tells you both. For 20 kg only the light
  one has been worked out.
- [Where these numbers come from](../../cad/rig/README.md#what-the-answers-decide), and those for other weights.

| It says | It means |
| --- | --- |
| `So: X4 on all six joints, as planned` | An X4 that holds about 8 N·m or more, even at the lower end of its error. The maker promises 8.5 N·m |
| `TOO CLOSE TO CALL` | A limit of the table lies inside the error. **That is an answer:** plan with the more careful one of the two that it names, or with the larger motor, until the first leg on its stand has shown more. To press longer does not help. If you have left out part 2, do it now and take the three runs again: that makes the error much smaller |
| `It ended because the time was over` | The same, seen earlier: after 90 minutes a limit still lay inside the error |
| `This result is not good enough to be used` | It says why. Most often something slipped or touched. Look at the six screws of the arm and at both rod ends, let everything cool, and take this position again |

**Compare the result as it is.** This rig cools a motor better than the leg will, and a leg loses some torque on its way
to the foot. Both are in the table already.

**What this test cannot see** makes the answer too good, not too bad: above all a thermometer inside the motor that
follows only a part of its copper, then moving air, then a thermistor 3 that the motor warms a little. So the lower end of
the answer already goes down by 3 % (X4) or 4 % (X6). That is a guess from virtual motors that had a little of all of it at
once, not a promise.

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

The program notices when the load line still hangs in the first hole, and refuses.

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

Right when `scaling` no longer says `Not decided here`, and when `quiet` ends with `Written into ...`.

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
press the red button each time: then the clamp has to work without the supply. **You press it 14 times with an X4 and 15
times with an X6.** After each press: OUTPUT off, button back, START, OUTPUT on.

| It says | It means |
| --- | --- |
| `The clamp has not been needed yet` | Go on. A bare motor gives back too little to prove anything |
| `Without the supply the bus rose by ... V at most` | Go on. Between 0 and 3 V are fine |
| `THE CLAMP DOES NOT BURN THE ENERGY`: the bus rose by more than 3 V | The program stops. **No faster motion, no disc, no leg** until the clamp is repaired. See [the first braking](../../electrical/rig/README.md#the-first-braking) |
| `THE POWER DOES NOT GO AWAY` | You pressed the red button, and two seconds later the motor still had power. **No red button can stop this motor now.** OUTPUT off, then the strip. Then [If the power does not go](05-wire-the-rig.md#if-the-power-does-not-go). No program moves a motor before you have written down what you repaired |

**A dead clamp stays dead for the program,** whatever an older test said and whatever motor is on the rig, until you
have written down what you repaired and `first-braking` has gone well. With the disc it needs **both rows,** without the
red button and with it: a clamp may work only as long as the supply is on. Do both again after every change at the clamp
or its wires. Later tests with a fast motor begin with some gentle stops of their own and watch the voltage.

### How heavy does the rotor feel? First half

```bash
python -m trike_bench inertia
```

The motor swings its bare face plate to and fro. It cannot say yet how heavy the rotor is, only how fast it speeds up.
The answer comes with the disc.

## Part 5: Setup B, the steel disc

![Setup B: the steel disc on the face plate](images/rig/setup-b.png)

Mount the disc after [step 9 of chapter 4](04-build-the-rig.md#step-9-the-steel-disc-setup-b). Before that, weigh it
without its ring, and measure how wide and how thick it is. An error of 1 % in the weight is an error of 1 % in the
result.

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
| `inertia` | It asks for weight, width, hole and thickness of the disc. Some gentle stops, then the disc swings to and fro, up to 60 rpm | The torque that follows from the disc differs by 5 % or less from the one by `torque-constant` |
| `speed` | Some gentle stops, then up to 81 rpm (X4) or 106 rpm (X6), then braking harder and harder | The speeds are as asked for. The voltage stays below 4 V more than at rest |

`inertia` and `speed` refuse to begin until both rows of `first-braking` were good with the disc and with this motor.

**What the inertia decides.** The maker's own figure for the X4 can be read in two ways, a factor of ten apart: 0.011
or 0.106 kg·m² at the output. The program says `LIGHT` or `HEAVY`, and that is the column of
[the table](../../cad/rig/README.md#what-the-answers-decide) in which your result of `hold` belongs. A heavy rotor
costs torque in every step, and it hits its own gear harder when the foot stumbles.

**The disc also checks `torque-constant`,** and it knows nothing of the load cell. If the two are more than 5 % apart,
one of them is wrong, and nothing is kept. **The usual mistake:** a factor near 0.69 or 1.45 means that the load line
hung in the other hole. Then build setup A once more, look at the hole, and take `torque-constant`, `scaling`,
`torque-constant` and `hold` again.

**A wrong scale fools both,** because it weighed the disc and the weights for the load cell. So the program first compares
the disc's weight with its thickness. More than 2 % apart, and it goes no further: take another scale, then `load-cell`
and the four runs of setup A again. If one of them says `THIS CONTRADICTS WHAT IS KNOWN`, take it once more and write
down that it was the scale.

## Part 6: Setup C, the brake (an extra)

![Setup C: the disc rubs on a cork ring and hangs on the load cell](images/rig/setup-c.png)

Everything so far measured torque at rest or speed without load. A walking robot needs both at once. The brake shows
how much torque is left while the motor turns, and how warm it gets. Cork wears, fades and grabs, so take the numbers
as a check, not as a decision.

```bash
python -m trike_bench brake
```

Begin with a loose spring. The motor turns with 5, 10, 20 and 30 rpm to both sides. To press harder: red button, dark
voltmeter, OUTPUT off, then a quarter turn at the nut. Stop when it smells burnt.

The gear takes its friction before the cork gets anything, and at a small torque that is a large part. So the program
adds what `torque-constant` has found. Right when torque at the cork and friction together are **0.90 to 1.10 times what
the amperes promise** (our choice). A gear rubs more when it turns faster, so at 30 rpm the program also accepts a
little less than 0.90, and says how much. If it is still less, look whether disc or ring rub somewhere else than on the
cork.

## What the numbers decide

```bash
python -m trike_bench report
```

This writes everything that you found into `bench_data/rig/report.md`, with a list of what is still missing.

| Number | From | What it decides |
| --- | --- | --- |
| Comes to rest when it is told to let go, and when nobody talks to it | `first-motion` | Whether anybody goes on with this motor at all |
| **Torque for good** | `hold` | Which motors the robot gets. The program names the row of [the table](../../cad/rig/README.md#what-the-answers-decide): X4 at every joint, or X6 at the hind knees, or more |
| **Weight of the rotor** | `inertia` | Which column of that table counts. How hard a stumble hits the gear. The simulated robot has to learn to walk with it |
| **Slow and quiet** | `quiet` | Whether the robot can breathe, bow and lean without jerks and noise. If one kind of motor cannot, that counts against it at the joints that make gestures |
| Delay | `delay` | Whether the walk that was tried in simulation is possible as it is |
| What the gear gives, and its play | `gear` | How hard the gear is hit when a foot stumbles. Together with the last test of [chapter 13](13-zero-and-test-the-leg.md) it decides whether the X4 is strong enough for a leg at all |
| Torque per ampere, meaning of the commands | `torque-constant`, `scaling` | No choice. But without them the board gives no motor its full torque |
| Voltage while braking | `first-braking`, `speed` | Whether one clamp is enough for one motor. Twelve motors that brake at once need a test of their own |

**How far to trust these numbers?** The page of the rig says
[how exact the programs are](../../cad/rig/README.md#how-exact-the-programs-are). Every result names its own error, and
the verdict takes the end of it that asks for more. All of that has been tried with virtual motors only.

**Before you order more motors,** let the robot walk once more in simulation with your numbers. Until then the table is
only the best guess that we have.

**[Send us what you found](../../CONTRIBUTING.md#send-in-measurements),** also when it looks wrong. Yours may be the
first measured numbers of this motor. This copies everything into the folder
[`measurements/`](../../measurements/README.md) and says how to send it:

```bash
python -m trike_bench share
```

An old recording can be worked out again at any time, for example after somebody has improved a program. No motor is
needed. Put in the folder that you want. `--keep` writes the new result into `calibration/rig.yaml` as well:

```bash
python -m trike_bench analyze bench_data/rig/2027-01-15_141210_hold --keep
```

## If it does not work

| You see | Do this |
| --- | --- |
| `Nobody has seen yet whether motor ... lets go when it is told to` | `first-motion` is missing, or it has said `STOP HERE` |
| `This is not the motor that you believe to have on the rig` | Look at the label of the motor. Then `setup-drive`, part A of [chapter 8](08-set-up-the-drives.md) |
| `This went wrong before: ... What have you changed since then?` | It names the run. Write down what you repaired or changed. If you have changed nothing, press Enter and send us the folders of both runs |
| `THIS CONTRADICTS WHAT IS KNOWN` | Two runs of the same test differ by more than both allow for themselves. The old number stays. Look for what was different: the hole of the load line, a screw, the disc, another motor. Then take the test again and write down what it was |
| `You said: ... But the motor feels ...` or `... does not turn with ...` | The rig does not stand as you answered. Nothing was measured. Look at the face plate, then start again |
| `THE POWER DOES NOT GO AWAY` | OUTPUT off, then the strip, hands away. Then [If the power does not go](05-wire-the-rig.md#if-the-power-does-not-go) |
| `The last first braking with the disc ... was not good` | The clamp was dead, or the row was not finished. Repair it if it was the clamp. Then take the row that it names, with `--button` if it says so |
| `The board has stopped: a sensor stopped answering, a motor stopped telling its angle, or its angle and its speed do not fit together` | The plug of the motor or of the load cell. If it happens in the first run of a motor and both plugs are in, we may read its speed in a wrong scale. Do nothing else with it and send us the folder of the run |
| `The board still holds this motor to 20 rpm` | It names what is missing, and when the last try was not accepted and why. The order in setup A is `torque-constant`, `scaling`, `torque-constant` |
| `... because it does not know the name that it tells` | No fault of the motor. Its name has to go into the program of the board first. Until then the board holds it to 3 N·m. Send us what `python -m trike_bench find` shows |
| `This result is not good enough to be used` | It says why. Nothing was kept. Put right what it names, then take the test again. An older good result still counts, but not after `STOP HERE` |
| `The motor had no power for a moment ...` | Somebody pressed the button, or OUTPUT was off for a moment. The board forgets a motor on the rig when it loses power. Start the command again, it tells the board everything once more |
| `THE MOTOR'S OWN THERMOMETER SEEMS WRONG` | The metal around the motor got warmer than the motor says that it is itself. The board protects a motor by this thermometer alone, so one that is wrong lets it burn. If both of our thermistors speak against it, **do not let this motor press again,** and show the seller the numbers. If only one does, look at its two leads first, and what it touches |
| `Thermistor ... gives no number` or `... cannot be right` | OUTPUT off. One of its two leads is loose or broken, or it does not sit where it should. The program names the terminals |
| `Number 2 gets warm, and you hold number 3` or `one has come off, or two have changed places` | OUTPUT off. The leads of two thermistors sit in each other's terminals, or one does not touch what it should. [Step 13 of chapter 5](05-wire-the-rig.md#step-13-load-cell-and-thermistors) says which belongs where |
| `Then the scale is wrong` | The steel disc weighs more or less than steel of its size can. Take another scale, then [part 2](#part-2-the-load-cell) again |
| `The arm went down where it should go up` | An answer in `direction` was wrong. Do it again |
| `The load cell feels the push the other way round` | Its two signal wires are swapped, green and white at XM 7 and 8. Swap them with the 48 V off. The motor is fine. But if the program says that nobody knows yet which way the motor turns, leave the wires alone and take `direction` first |
| `So the load line hangs in the ... mm hole, not in the ... mm hole` | Look at the arm. When the program asks for the hole, answer what you see |
| `The reading does not change with the weight` | The cable of the load cell, all four wires at XM 5 to 8 |
| `With nothing pressing, the load cell reads ... N` | Something pulls at the load cell, or pulled too hard once. Look at its cable, then take the zero again: `load-cell --zero` |
| `The clocks of the board and of the computer contradict each other` | The virtual board does this when the computer makes it wait, and a few short pauses are enough. Close other programs, then `delay` again. If it stays like that, go on: no other command needs `delay`, and a real board has a clock of its own |
| `the load cell felt ... times what the amperes promise` | The load line hangs in the other hole, or the arm touches something, or part 2 is missing |
| `The recording cannot be written` | The disk of the computer is full. Make room, then start the command again |
| `So nobody has turned the rod end` | Exactly that. Let motor and plate cool below 45 °C, then turn it as in [How much torque does it hold for good?](#how-much-torque-does-it-hold-for-good) |
| `the torque that follows from the disc is ... times the one by torque-constant` | A number of the disc is wrong, or the load line hung in the other hole. See [part 5](#part-5-setup-b-the-steel-disc) |
| `calibration/rig.yaml, motor ..., line ...` or `... cannot be right` | Somebody has changed this file by hand, and a number does not fit. It names the line. Put it right there, or take the test again |
| `This computer believes that today is ...` | Its clock is wrong. Set it, because the newest result counts |
| The motor clicks, and its angle at rest has moved by a degree or two | The face plate has slipped. [Chapter 4](04-build-the-rig.md#step-5-spacers-and-face-plate), step 5, with new screws |
| `The board has stopped: a drive does not answer` | The CAN cable or the plug of the motor. After that the usual order: OUTPUT off, red button back, START, OUTPUT on |

## Check before you go on

For the motor that is on the rig:

- [ ] `first-motion` has said its three sentences without `STOP HERE`. The sound is recorded.
- [ ] `direction`: five answers that agree. `remember`: the pencil line met again.
- [ ] `python -m trike_bench report` lists nothing under "Not done yet" but `stops`, and `brake` if you left setup C
  out.
- [ ] `hold` has all three positions, and it has named a row of the table, or two that it cannot tell apart.
- [ ] The first braking with the disc has said `The clamp works` and, with the red button, `the clamp also works alone`.
- [ ] The torque that follows from the disc in `inertia` is within 5 % of the one by `torque-constant`.

Next: is there another motor? Then go on with it, as the next section says. When both have been through, come
[the gates](README.md#the-gates). Order nothing for the leg before that.

## Later: the next motor

1. **The motor on the rig gets its number for the leg:**
   [part B of chapter 8](08-set-up-the-drives.md#later-part-b-the-number-of-its-place-in-the-leg). That is the last
   thing before it leaves the rig.
2. [Put the X6 on the rig](04-build-the-rig.md#put-the-x6-on-the-rig).
3. Do part G of [chapter 5](05-wire-the-rig.md#part-g-the-first-motor) with it, all eight points, then
   [part A of chapter 8](08-set-up-the-drives.md#part-a-name-and-number).
4. Come back to [part 1](#part-1-the-first-run) of this chapter. Only part 2 is done for good: the load cell keeps its
   factor.

When both motors have been through:

- [ ] You know which row of the table your motors are in, and `quiet` has an answer for each kind of motor.
- [ ] Each motor has the number of its joint, and the number is written on it.

## Later: what the supply does at its limit

**Only if you go on to build the whole robot.** The same supply feeds it over a cable then, and a hard stumble asks for
more than the supply can give, for some milliseconds. A supply that then gives what it can is right. One that switches
itself off is not. This takes ten minutes the next time that setup A stands, with either motor:

1. Red button, OUTPUT off. Set the current limit of the supply to **1 A**. Voltage and protection stay as they are.
2. Start `python -m trike_bench torque-constant`, with START and OUTPUT as always.
3. From about 16 N·m on the motor wants more than 1 A (calculated). The lamp CC comes on, the voltage falls, the motor
   lets go, and the program ends with `The board has stopped: there are no 48 V`. **Here that is what should happen.**
   Your numbers stay as they are. A virtual X4 did so at 18 N·m, a virtual X6 at 19 N·m.
4. Look at the supply before you touch it:

| The supply | What it means |
| --- | --- |
| shows 48 V again by itself | It holds its limit. It can feed the robot |
| stays dark, or shows an error, until you switch it on again | Write it down. The robot then needs its battery earlier, or another supply |

- [ ] What the supply did stands in your notes, with the amperes from part G of
  [chapter 5](05-wire-the-rig.md#part-g-the-first-motor), point 6.
- [ ] The current limit is back at **10 A**.
