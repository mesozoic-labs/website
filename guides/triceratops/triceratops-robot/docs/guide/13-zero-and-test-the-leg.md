# 13. Zero and test the leg

**You need:** the leg on its stand from [chapter 11](11-build-the-leg.md), wired and checked as in
[chapter 12](12-wire-the-leg.md), with three motors that have been on the rig ([chapter 9](09-test-the-motors.md)).

**Status, December 2026:** no leg has been built. The programs have been tried on the virtual board only. What a real
leg should show is calculated or simulated. Nobody has measured it.

**What you will have at the end:** a hind leg that knows its zero, stops when somebody presses a button, moves slowly
and quietly, carries what it will carry in the robot, and has run against a bar. The last test tells whether its motors
are strong enough, **before you order the other seven X4 of the robot.**

**Time:** two days, more if something has to be repaired (estimated). For two hours of that you sit beside the leg
while it gets warm. **Cost:** nothing new for parts A to G. Part H may break one X4
([$269 by the maker's list](../../parts/rig.md#motors)) and needs a dial gauge (about $18, in
[the stand's list](../../cad/stand/README.md#prices)).

| You need | Where it comes from |
| --- | --- |
| The leg on its stand, in setup A, with the clear sheet in | [Chapter 11](11-build-the-leg.md) and [the stand](../../cad/stand/BUILD.md) |
| Its box and cables, all checks passed | [Chapter 12](12-wire-the-leg.md) |
| Its three motors, measured on the rig, each with the number of its place | [Chapter 8](08-set-up-the-drives.md), and [chapter 9](09-test-the-motors.md), at least parts 1 to 4 |
| A computer on which the virtual leg has moved | [Chapter 6](06-set-up-the-computer.md), parts A, C and D |
| A second adult | in the room as long as a motor has power |
| Three zero pins, a steel disc, a kitchen scale, a candle | The pins belong to the leg, the disc to the rig, the scale and the candle to your kitchen |
| Safety glasses for everybody in the room, a dial gauge with a magnetic foot | for part H |

## Safety

**This leg can break a hand.** Its foot can swing with 3 m/s and more and press with 630 N. Close to a joint it
squeezes with up to 1,200 N, the weight of 120 kg (calculated).

- **While the 48 V supply is on, nobody is inside the yellow tape.** START is reached from outside.
- **Two adults.** One sits at the computer, a red button in reach. The other one knows both red buttons. Nobody leaves
  the room while the motors have power. No children, no visitors, no audience.
- **Before you go in,** all three: a red button is pressed, OUTPUT is off, BUS LIVE on the box is dark. The leg drops
  when the power goes, and a limp leg still pinches. `/trike/sit` or the end of a program alone is not enough: the
  board can be told to start again. **Nobody turns the button back before everybody is out.** A program that needs a
  hand at the leg says so, waits until the contactor is open, and takes the board's permit away meanwhile. So START
  does nothing until the program goes on.
- **Four times this page asks for a hand at the leg while it has power:** in `direction`, `zero` and `watch`, where the
  motors are limp, and in `stumble` while you measure the play, where the board holds them to 3 N·m and 20 rpm. That
  still pinches. One person does what the program says, with fingers outside the joints. The other one keeps a hand on
  a red button. Everybody is outside the tape again before you go on.
- **However a measuring program or ROS ends, the leg sits down softly and the board opens the contactor:** at once
  after Ctrl-C, a closed window or a pulled cable, two seconds later if the computer crashes. Switch OUTPUT off all the
  same.
- **Every session begins with the four tests "before each session"** in
  [the stop circuit's list](../../electrical/stop_circuit.md#tests-to-repeat).
- [The stand's page](../../cad/stand/README.md#nobody-in-the-yellow-zone) says how wide the zone is, where everything
  stands, and what else can go wrong.

**Press a red button and stop for the day** if you smell something burnt, if a motor clicks, scrapes or whistles in a
new way, if a screw has come loose, or if anything happens that this page does not explain.

## The order

It matters: each part rests on the one before.

| Part | Setup of the stand | What | Time (estimated) |
| --- | --- | --- | --- |
| [A](#part-a-prepare) | A, the leg hangs free | Are all motors there? | half an hour |
| [B](#part-b-which-way-and-where-is-zero) | A | Which way does each joint turn, and where is its zero? | an hour |
| [C](#part-c-the-stop-buttons) | A | The first motion, and both stop buttons | an hour |
| [D](#part-d-slow-motions-and-gestures) | A | Slow motions and gestures | two hours |
| [E](#part-e-load-through-the-foot) | A, then B, the foot on the plate | How hard does the foot press? | an hour and a half |
| [F](#part-f-heat) | B | How warm do the motors get? | two to three hours |
| [G](#part-g-stand-squat-and-sit) | C, the hip slides | Stand, squat, sit, and a power cut | two hours |
| [H](#part-h-the-stumble-test) | D, a bar in the way | What does the gear survive? The last test | three hours |

[This is how you change the setup](../../cad/stand/BUILD.md#changing-the-setup).

**The programs of parts A to C and E to H** run without ROS, as on the rig. In a new terminal:

```bash
source ~/trike/bin/activate
export TRIKE_ROBOT=leg
```

The leg gets a file of its own, `calibration/leg.yaml`. What the rig has found out about a motor comes along by itself:
the programs look for it in the other files of `calibration/`.

**Part D and half of part G** need ROS. Only one program at a time can talk to the board: end one before you start the
next.

## Part A: Prepare

1. Look at the leg. The three zero pins are out, no cable is pinched, the clear sheet is in its slots, both clamps hold
   the stand, no tool lies on the board.
2. Do the four tests "before each session".
3. Look for the motors. The program says when to switch the output of the 48 V supply on and when to press START.

   ```bash
   python -m trike_bench find --profile leg
   ```

   Right when it finds three motors: 7 `rl_roll`, 8 `rl_pitch` and 9 `rl_flexion`. If one is missing, look at its plug,
   then at [part G of chapter 12](12-wire-the-leg.md#part-g-first-power-with-drives).

At the end of every program the power is off again. **On the leg OUTPUT comes first, then START.** On the rig it was
the other way round.

## Part B: Which way, and where is zero?

### Which way does each joint turn?

The motors stay limp in this test. You move the joints by hand.

> [!CAUTION]
> **Each joint has to follow a gentle pull. When you let go, it stays or sinks back by its own weight. If one pushes
> back harder the farther you pull, or springs back to its old place, its motor does not let go although it was told
> to.** Press the red button, OUTPUT off. This motor goes back to the rig, and nobody touches the leg with the power on
> before you know why. Only the ankle springs back by itself: it has a spring and no motor.

![The three joints of the leg, and which way is plus](images/drives/leg-plus.svg)

1. Start:

   ```bash
   python -m trike_bench direction --profile leg
   ```

2. It waits for a red button. OUTPUT off, BUS LIVE dark. Then it asks for each joint whether its motor is the one with
   that serial number. Read the label, do not guess.
3. When it says so, everybody comes out. Turn the button back, OUTPUT on, START. The motors have power now and stay
   limp. **The second person has a hand on a red button.** Move one joint after the other as the program says, by about
   a hand's breadth, and hold it until the numbers appear:
   - `rl_roll`: swing the whole leg toward the clear sheet.
   - `rl_pitch`: pull the knee toward the toe side.
   - `rl_flexion`: bend the knee more.

   Right when all three lines at the end say `as on the rig`.

**If one line does not,** no motor may work before you know why. Did you move the joint the other way? Do it again.
Does another joint answer? Then two CAN numbers are swapped, or two plugs.

### Zero

Zero is the pose of the pale leg in the picture. Three steel pins of 6 mm hold it. Each goes through the plates on both
sides of its joint:

- Roll: from behind, through the hole beside the roll drive into the yoke.
- Pitch: from outside, through both plates of the upper link into the plate that carries the pitch drive.
- Knee: from outside, through the outer plate below the knee into the lower leg.

1. Start:

   ```bash
   python -m trike_bench zero --profile leg
   ```

2. It waits for a red button. OUTPUT off, BUS LIVE dark. Put the three pins in. Each must go in without force. Move the
   joint a little until it does. The program asks for each of them.
3. Everybody comes out. Turn the button back, OUTPUT on, START. The motors stay limp. Take hold of the foot and shake
   the leg for eight seconds. That takes the play out of the pins. They allow about 0.1° (calculated). If a joint moves
   by more than 0.7°, the program ends there: a pin is not through both plates.
4. **`TAKE ALL 3 PINS OUT`.** The board does not know that they are there. So the program waits for a red button once
   more. OUTPUT off, BUS LIVE dark, then out with them. Lay them side by side where both of you can see them. Then turn
   the button back, OUTPUT on, START.
5. **Now show the program where the rubber stops are.** They sit at angles that the drawing knows, so they tell whether
   the zero is right. The motors are limp. Move one joint after the other slowly by hand, to both of its ends. Press a
   little there and stay for two seconds:
   - `rl_roll`: swing the whole leg sideways.
   - `rl_pitch`: swing the upper leg forward and back.
   - `rl_flexion`: bend the knee and stretch it.

   Right when the program says `both ends felt` for each joint and then where it has written the zero. It says by how
   many degrees a zero is wrong, and then it keeps nothing. It notices 2° and more. Smaller errors only the shaking
   shows.
6. Look at the leg on the screen:

   ```bash
   python -m trike_bench watch --profile leg
   ```

   This program moves nothing and shows the angle of each joint once a second. Swing the limp leg by its foot, the
   second person at the button. Right when the numbers grow in the way of the red arrows. End it with Ctrl-C.

The pins are off by 0.05° as a rule and 0.15° at worst (calculated). At the foot that is about 1 mm at most.

**Do both again** after a motor, a link or a mount has been changed. **After the board has been flashed** it may have
forgotten everything. Then this sends it the leg's file:

```bash
python -m trike_bench load --profile leg
```

## Part C: The stop buttons

Now motors work for the first time. The leg sways by a few degrees where it hangs. When somebody presses a red button,
the stop relay takes the 48 V away from all three motors at once, whatever the board does. The leg goes limp and drops.
[Chapter 12](12-wire-the-leg.md#at-once-not-after-a-delay) says why it does not wait.

1. All pins are out, everybody is outside the tape.
2. Start, and press the button at the computer each time the program asks for it. The first press comes while the motors
   are still limp, so it tries the stop relay alone. Then the leg moves, and you press twenty times: wait a little
   before it, now longer, now shorter. After each press turn the button back and press START.

   ```bash
   python -m trike_bench stops --profile leg --button "red button at the computer"
   ```

   Right when it ends with `20 of 20 presses of the red button at the computer are right. Passed.` The power goes off
   after 0.1 s at most. The program also looks whether the 48 V are really gone, and whether every joint had moved
   before the press. If a joint stands still, a pin is still in. When the bus voltage rises by more than 3 V, it ends:
   then the clamp does not work.
3. The same with the other one:

   ```bash
   python -m trike_bench stops --profile leg --button "red button on the heel side"
   ```

**`TOO LATE` or `NOT PASSED` ends the day.** No motor moves again before you know why. If the power went off after more
than a second, the stop relay still waits: its switch t belongs on 0 s. Compare its switches with
[step A6 of chapter 12](12-wire-the-leg.md#a6-prepare-the-modules) and repeat its
[part E4](12-wire-the-leg.md#e4-every-stop).

**`THE CONTACTOR DOES NOT OPEN`:** switch OUTPUT off at once. Nobody goes to the leg before BUS LIVE is dark.

**A contactor that stuck once and a clamp that failed once stay written** in `calibration/leg.yaml`. Then no program
gives a motor power before `stops` has gone well again, and it asks first what you have changed. Something that fails
only sometimes is worse than something that is broken.

## Part D: Slow motions and gestures

![Setup A: the leg hangs free over the plate](images/stand/setup-a.png)

1. End all other programs, also the virtual leg of chapter 6. Start ROS in a new terminal, from the folder of the
   repository:

   ```bash
   cd ros2_ws && source install/setup.bash
   ros2 launch trike_bringup robot.launch.py profile:=leg
   ```

   One of its first lines says `Teensy at` and the port. If it says `VIRTUAL board`, you started the practice of
   chapter 6. A window opens and shows the leg.
2. OUTPUT on, START. The leg in the window hangs as the real one does. **If it does not, stop:** the zero is wrong.
3. **Nobody is inside the tape, and no other program runs that can move the leg.** In a second terminal, switch the
   motors on:

   ```bash
   cd ros2_ws && source install/setup.bash
   ros2 service call /trike/arm std_srvs/srv/Trigger
   ```

   For the first five seconds every joint holds, whatever anybody sends. Then comes the answer: every joint holds until
   a program moves it. If a program did send something, the motors go off again, and the answer names what to end.
   **Ctrl-C takes nothing back here.** To stop it, press the red button or call `/trike/sit`.
4. Let the leg go to zero. It takes three seconds.

   ```bash
   ros2 run trike_motion move stand
   ```

   Right when it stands like the leg in the window, with its sole level, and `Done. The leg holds.` appears. Ctrl-C
   ends a motion at any time, and the program says when the leg holds. If it says `THE LEG MAY STILL MOVE`, press a red
   button.
5. One joint after the other by 10°. The three numbers are roll, pitch and flexion in degrees:

   ```bash
   ros2 run trike_motion move to 10 0 0
   ros2 run trike_motion move to 0 10 0
   ros2 run trike_motion move to 0 0 10
   ros2 run trike_motion move stand
   ```

   Right when each one goes the way of the red arrow in part B.
6. Now to the end of each joint, one after the other. Somebody watches the cables from outside the tape. No cable may
   pull, rub or get between two plates. Nothing may touch the stand.

   ```bash
   ros2 run trike_motion move to 21 0 0
   ros2 run trike_motion move to -10 0 0
   ros2 run trike_motion move to 0 35 0
   ros2 run trike_motion move to 0 -35 0
   ros2 run trike_motion move to 0 0 33
   ros2 run trike_motion move to 0 0 -44
   ros2 run trike_motion move stand
   ```

7. Swing one joint, then all, and listen from one meter outside the tape:

   ```bash
   ros2 run trike_motion move sine roll
   ros2 run trike_motion move sine pitch
   ros2 run trike_motion move sine flexion
   ros2 run trike_motion move circle
   ```

   Right when it runs evenly, without jerks and clicks. `ros2 run trike_motion move circle --help` shows how to make it
   larger, slower or longer.
8. **Let it show something.** This robot is meant to have a character, and one leg can already show a little of it. It
   gives its paw and takes it back:

   ```bash
   ros2 run trike_motion move to 0 -34 -22 --seconds 3
   ros2 run trike_motion move stand
   ```

   ![The leg gives its paw](images/stand/paw.png)

   Nobody takes the paw while the motors have power. Try other poses and other times. How it looks and sounds counts as
   much as whether it arrives: write down what looks alive, what looks like a machine, and what you hear. The robot's
   gestures will be made of that.
9. At the end let the leg sit down, then end the first terminal with Ctrl-C and switch OUTPUT off.

   ```bash
   ros2 service call /trike/sit std_srvs/srv/Trigger
   ```

   For ten seconds after this nobody can switch the motors on. An older `/trike/arm` from another terminal may come even
   later if the computer is very busy. **Only the red button has the last word.**

**After a stop** nothing starts again by itself. Turn the button back, then:

```bash
ros2 service call /trike/clear std_srvs/srv/Trigger
```

Now press START, which does nothing before the fault is cleared, and switch the motors on again:

```bash
ros2 service call /trike/arm std_srvs/srv/Trigger
```

If it answers `success=False`, its message says what is missing. This asks for the same without switching anything on:

```bash
ros2 service call /trike/why std_srvs/srv/Trigger
```

## Part E: Load through the foot

### What does the plate feel?

The load cell feels only part of what presses on the plate, because the strip on the guard posts carries the rest. A
known weight tells how much. **Do this in setup A,** while the leg hangs free. The motors stay without power. Only the
board needs its 24 V, so the power strip stays on.

1. Weigh the steel disc of the rig on the kitchen scale. A heavier weight is better if it is flat enough to go under
   the foot.
2. Start. The program waits for a red button. OUTPUT off, BUS LIVE dark.

   ```bash
   python -m trike_bench foot-plate
   ```

3. When it asks for the weight, slide the disc under the foot until its middle hole lies on the cross, and type what
   the scale said. Then take it away again.

   Right when the load cell feels about 70 % of it (calculated: 68 %).

Do it again whenever somebody has moved the plate, its strip or the load cell.

### How hard does the foot press?

![Setup B: the foot presses on the plate](images/stand/setup-b.png)

1. Change the stand [to setup B](../../cad/stand/BUILD.md#changing-the-setup). The four screws of the carriage are
   tight.
2. Start:

   ```bash
   python -m trike_bench press
   ```

   It waits for a red button. OUTPUT off, BUS LIVE dark. Then measure with the tape how high the middle of the hip pitch
   axis is above the foot plate. It should be 320 mm. The program compares your tape with the angles of the leg.
3. Everybody comes out. Turn the button back, OUTPUT on, START, and type `yes`. The leg lifts its foot, puts it down and
   presses with 20 to 91 N, at three places. 41 N are the share of a hind foot while the robot of 18.5 kg stands, 91 N
   while it trots (calculated).

   Right when it says that the force fits within 15 %, and that the plate lies where the tape says.

**If it does not fit,** the last lines say what to look at. The forces of all motors are off in the same way: calibrate
the plate once more. One motor is off: look whether its joint rubs, then at its result from the rig. The knee rubs: red
button, OUTPUT off, BUS LIVE dark, then bend it by hand and feel where it sticks. The plate lies somewhere else than the
tape says: measure once more, then take the zero again with all three pins in.

**With the hip 380 mm above the plate** the leg can press with 190 N instead of 120 N (calculated), but its sole is
tilted so far that nobody can compare the motors with the plate. So the program does not pass a leg there.

**What this test does not find** (simulated):

- A zero that is off by less than 5° (roll: 10°). Two wrong zeros can also hide each other, such as 5° at the knee and
  10° at the roll. `zero` finds each of them at the rubber stops, from about 2.5° on.
- A roll motor that gives up to a third less than it says. It works with a lever of only 6 cm here, and the friction in
  its gear holds the difference.
- A hip pitch motor that gives up to a quarter more than it says.
- A hip joint that rubs. The program notices only a knee that does.
- A motor whose torque per ampere is wrong. While the leg moves, board and motors talk in N·m, so only the rig sees
  that.

## Part F: Heat

On the rig a thick plate cooled the motor. In the leg there is less metal around it. This test shows how much torque
that costs, and which motor the hind knees need.

1. Setup B, as before. Thermistors 1 to 3 sit on the plates of the roll, pitch and flexion drive, and number 4 hangs in
   the air beside the leg ([step 21 of chapter 12](12-wire-the-leg.md#step-21-load-cell-and-thermistors)). No fan blows
   on the leg.
2. Start. As before, the program waits for a red button and asks how high the hip is. The first time it also asks you
   to hold the end of thermistor 4 between two fingers, because all four look alike. Then everybody goes outside the
   tape. Somebody stays in the room the whole time.

   ```bash
   python -m trike_bench warm
   ```

   The foot presses on the plate, with 83 N at first when the hip is 320 mm above it. The motor of the knee works
   hardest. When it shows 78 °C, the program takes away just so much force that it stays that warm. From that it learns
   how much this motor holds for good. It writes a line every five minutes, and ends by itself after half an hour to two
   hours.
3. Read what it says about the motor of the knee:

   | It says | What that means |
   | --- | --- |
   | `RIGHT: at least 91 %` | The leg cools it as well as calculated: 93 or 94 % of what it held on the rig, 91 % at worst ([table](../../cad/leg/README.md#heat)) |
   | `TOO CLOSE TO CALL: 91 %` | The usual answer. Both tests together can be 5 to 9 % off (simulated), and that is more than lies between 94 and 91 % |
   | `TOO LITTLE: less than 91 %` | The leg cools it worse. Is a screw between motor and plate loose? Does something cover the plates? Then once more |

4. **The last lines decide which motor the hind knees get.** They read [the table that chooses the
   motors](../../cad/rig/README.md#what-the-answers-decide) with what the knee held in this leg. Where `hold` on the rig
   said something else, these lines count. As there, they answer for a robot of 18.5 kg and for one of 20 kg. Go by the
   second one as long as the drawn parts weigh more than the 18.5 kg that are planned.
5. OUTPUT off. **Nobody touches a motor or a plate for an hour.** They can have 85 °C, and a plate is cooler than its
   motor. Then look before you go in. Start this, OUTPUT on, START:

   ```bash
   python -m trike_bench watch --profile leg
   ```

   It moves nothing. When all motors and thermistors show less than 45 °C, end it with Ctrl-C, press a red button and
   switch OUTPUT off.

**What this test does not find:** a thermometer inside the motor that shows only a part of the warmth. If it shows a
tenth too little, the numbers of rig and leg are both about 4 % too high (simulated). The comparison stays right, but
the motor looks stronger than it is.

## Part G: Stand, squat and sit

![Setup C: the leg stands up and sits down](images/stand/setup-c.png)

Now the hip is free to slide up and down, and the leg carries itself and the carriage: 3.5 kg, a little less than a hind
foot of the standing robot carries.

1. Change the stand [to setup C](../../cad/stand/BUILD.md#changing-the-setup). Rub candle wax into the inner slots of
   the posts. The four screws of the carriage are loose by a quarter turn, so that it slides by hand without a jerk.
2. Lift the carriage a little, put the foot on the cross with its toes to the toe side, and let the carriage down until
   the leg carries it. The knee points to the toe side. The rubber stop of the knee holds the weight, and the carriage
   hangs about 16 mm above the wooden stop.
3. Start ROS as in part D, with OUTPUT and START. Then:

   ```bash
   ros2 service call /trike/arm std_srvs/srv/Trigger
   ros2 run trike_motion move stand
   ros2 run trike_motion move squat --times 10
   ros2 run trike_motion move sit
   ros2 run trike_motion move stand
   ros2 service call /trike/sit std_srvs/srv/Trigger
   ```

   Right when the carriage goes up by about 9 cm without a jerk, the foot stays on its cross, and the leg sinks softly
   at the end, until its knee lies on its rubber stop.
4. **Power gone.** `arm` and `move stand` once more. Then switch off the power strip, on which both supplies hang. The
   leg drops on the rubber stop of its knee: this is what happens to the robot when its battery fails, and to this leg
   when somebody presses a red button. Do it three times. The Teensy loses its power too. So in between, switch the
   strip on, end ROS with Ctrl-C and start it again.

   Right when nothing has come loose, no plate is bent, and the knee's rubber stop has no crack.
5. **With more weight, if everything held.** Red button, OUTPUT off, BUS LIVE dark. Screw the steel disc on the carriage
   ([step 9](../../cad/stand/BUILD.md#step-9-the-extra-weight)). Now it is 7.4 kg, and while the leg stands up, the foot
   presses with nearly the 91 N of a trot. Repeat step 3 with `--times 5`. **Then take the disc off again,** in the same
   order. Nobody cuts the power on purpose while it is on: almost twice as much energy would go into the stop of the
   knee as in the robot (calculated).
6. **The stop of the whole robot, ten times.** A limp robot falls. So in the robot the stop relay will wait until the
   board has let it sit down. This leg shows once that relay and board can do that, **without the steel disc:**

   - End ROS with Ctrl-C. OUTPUT off, BUS LIVE dark, power strip off. Set the switch t of the stop relay to 0.3 s, as in
     [step E5 of chapter 12](12-wire-the-leg.md#e5-the-delay-once). Close the box.
   - Strip on. Then:

     ```bash
     python -m trike_bench stops --profile leg --standing --sit-down --times 10
     ```

     The first press comes with limp motors again. Now the power goes off after 1.2 to 1.8 s. Then the leg stands up
     before each press. Right when all ten are right: the joints were at rest 0.2 s and more before the power went.
     They have to brake a falling weight. If some are not right, look at the carriage first. When it rubs with about
     15 N, a third of its weight, the hip sinks late, and a good leg fails (simulated).
   - The program ends when the bus voltage rises by more than 3 V. Then the clamp does not work, and no fast motion
     follows before it does. If you had no steel disc for
     [the first braking with this box](12-wire-the-leg.md#f3-the-first-braking-with-this-box), this is the first look
     at it.
   - OUTPUT off, BUS LIVE dark, strip off. **Set t back to 0 s,** otherwise the motors go on for a second and a half
     with a hand between them. Then do rows 1 to 4 of
     [part E4 of chapter 12](12-wire-the-leg.md#e4-every-stop): the contactors click at once.
7. Has anything slipped? Back in setup A, put the pins in and take the zero once more, as in part B. The program tells
   how far each zero has moved. Right when it is less than 0.2°. More means that a motor or a link has turned in its
   screws.

## Part H: The stumble test

**The last test of the leg, because it may break a motor.** When the foot of a walking robot hits a doorstep, the rotor
wants to go on turning and winds up its gear. That is the weakest place of the leg, and nobody publishes what it
survives. So one leg finds out before seven more motors are ordered.

![Setup D: the foot runs against a bar](images/stand/setup-d.png)

### What the program does

It swings the foot against the bar twice at each speed: 0.1, 0.25, 0.5, 0.75 and 1.0 m/s. A foot of the simulated robot
walks with 0.9 m/s as a rule. Before the first hit and after every hit you measure the play of knee and hip pitch. The
leg stands for that, and the board holds its motors to 3 N·m and 20 rpm. **It stands up only after your `yes`, and it
warns you before it goes limp again.** While it does either, nobody touches it.

**The test ends** at the first of these:

- a joint has 0.10° more play than before the very first hit of its motor. That is our own choice: 40 % of what the
  maker allows a new X4 to have. `calibration/leg.yaml` keeps that first number, so it also counts when you go on
  another day.
- the leg sounds or feels different than before.
- a motor reports an error, or anything else stops the board in a hit.
- the bar stands more than 3 mm elsewhere than before the first hit. After every hit the foot goes to it once more,
  slowly. Then the bar or the stand has moved, or a joint has: a crank on its shaft, a link in its screws, a tooth of a
  gear. No gauge shows that. Take the zero again, as in part B. The next `stumble` compares it with the old one and says
  whether it was a joint. If so, that is what the leg did not take. Put it right, and take the zero once more.
- the bus voltage rises by more than 3 V. Then the clamp does not work.

What the leg did not take stays the answer. If you start the test again, it asks what has been done since. Only new
gears or another motor begin anew, and only for the motor that got them. Both need a new zero first.

### Do it

1. Change the stand [to setup D](../../cad/stand/BUILD.md#step-8-the-bar): foot plate, strip and load cell off, bar on,
   hip lower. Every screw of the carriage and of the bar is tight.
2. Take the boot off the knee: the gauge has to reach what is under it. Lay the steel disc on the board, on the heel
   side, and set the magnetic foot of the dial gauge on it. The clear sheet stays in.
3. Start. For the lower bar add `--bar 30`.

   ```bash
   python -m trike_bench stumble
   ```

   It waits for a red button. OUTPUT off, BUS LIVE dark. Then measure two lengths with the tape: from the middle of the
   hip pitch axis down to the upper edge of the bar, and how far the near side of the bar is in front of that axis. The
   program says what they should be.
4. Everybody puts on safety glasses and stands behind the clear sheet. Turn the button back, OUTPUT on, START.
5. The leg feels for the bar, slowly, and lets go. Then it asks for your `yes`, stands up and stays 50 mm behind the
   bar. Now measure the play. The program tells you when and where.

   ![Where the dial gauge stands](images/stand/step-08b.png)

   - Place 1, for the hip pitch: the gauge lies level, its tip on the rear edge of the **thigh's** outer plate, 17 mm
     above the pin of the knee. There this edge stands upright. Push the thigh beside that pin with one finger, first
     toward the bar, then away from it.
   - Place 2, for the knee: the gauge comes from above, its tip on the straight edge of the **lower leg**, 40 mm from
     the pin of the ankle, its stem square to that edge. Now the finger goes to the front of the **foot**: first lift
     it straight up, then press it straight down.
   - Mark both places with a pencil, so that the gauge comes back to them after each hit.
   - **Push as hard as you lift a bag of 1 kg.** To get the feeling, press on the kitchen scale until it shows 1 kg.
     The leg gives way a little and comes back within a second or two. When the gauge stands still, read it, **and press
     Enter while you still push,** or let the person at the computer do it. Then let go and type the number. The motors
     feel your finger, and the program says when it was too hard, too soft or slanting.

   Before the first hit it asks for everything twice, and once more as long as two readings are more than 0.05° apart.
   If that does not end, the foot of the gauge stands badly. After a hit one reading is enough, unless it comes close to
   the end of the test or shows less play than at first.
6. **Take gauge and fingers away** when the program asks for it, and press Enter. The leg goes limp. Go behind the sheet
   and type `yes` for the next hit.
7. **After each hit the program waits for a red button.** OUTPUT off, BUS LIVE dark, then feel the leg. Say whether it
   sounded and felt the same. Then everybody comes out, the button goes back, OUTPUT on, START, and you measure again.
   Take your time: ten hits need about two and a half hours (estimated).

   Right when it ends with `The leg took 10 hits up to 1 m/s on a bar of 45 mm.` Damage is an answer too.

**`These motors measure their angle behind their gears`:** then no gauge can show the play, because the motors take it
away. Your ears, your hands and the motors' own errors decide. The rig's test `gear` finds out the same.

**`THAT IS THE END OF THE TEST`:** red button, OUTPUT off, BUS LIVE dark. Leave the leg as it is. Take pictures. Find
out which joint it is, open that motor only when the maker or somebody with experience says how, and write down what
you see.

### What the result means

| Result | What it means | What to do |
| --- | --- | --- |
| Damage, at whatever speed | The robot would break its gears when it stumbles | Do not order the other X4. Change something first: a softer sole, a rod that gives, a larger motor |
| All is well up to 1.0 m/s | The gear took up to one and a half times what its maker allows. A stumble of the whole robot is harder: a body pushes behind the foot | Go on with `--speeds 1.25 1.5`, if you are ready to lose a motor |
| All is well up to 1.5 m/s | That is about what the knee feels when the robot stumbles (simulated) | The X4 stays in the plan |

The test does not show everything. A foot that comes down **on** the bar with the robot's weight, and the hip of a
front leg, are hit harder still (simulated).
[The stand's page](../../cad/stand/README.md#what-the-stumble-test-shows-and-what-not) has the numbers.

## What the results decide

| Result | From | What it decides |
| --- | --- | --- |
| What the gear survives | `stumble` | Whether the other seven X4 are ordered, or what has to change before |
| Torque for good in the leg | `warm`, with `hold` of the rig | Which motor the hind knees get |
| Stops in time | `stops`, at once in the air, with the delay while it stands | Whether this stop circuit may go into a robot. Until every press passes: no |
| Force at the foot | `press` | Nothing, if it fits. If not, something in this leg is wrong |
| Looks alive, sounds quiet | part D | Which gestures the robot can have, and how fast |
| The drop without power | part G | Whether the rubber stop of the knee is strong enough |

**Send us what you found,** also if something broke. That helps the next builder most. One command gathers the values
and the recordings of your leg: [how to send them in](../../CONTRIBUTING.md#send-in-measurements). Add a picture of the
leg and, for part H, the serial number of the motor. A film of the leg helps too.

## Put the name on it

Your leg already carries this line on the guard in front of its crank and rod. Leave it there. If you show the leg,
sell it or give it away, or write about it, please put the line there too:

> Triceratops robot by Michael Kudlaty, Mesozoic Labs
> <https://github.com/mesozoic-labs/triceratops-robot>

You may build, change and sell everything here. [The license page](../../LICENSE.md#how-to-give-credit) says what goes
with it.

## If it does not work

| You see | Do this |
| --- | --- |
| `No power after three minutes` | On the leg OUTPUT comes first, then START. Is a red button still pressed? |
| `No answer from rl_pitch (CAN ID 8)` | Its plug, the CAN wires, or it has another number: `python -m trike_bench find --profile leg` |
| `A new motor needs chapter 8 first` | No file in `calibration/` knows this serial number. A typing mistake? Is the rig's file in the same folder? |
| `The board and ... do not agree about rl_pitch` | The board was flashed, or it belongs to another leg: `python -m trike_bench load --profile leg` |
| `The board holds rl_pitch to 3 N·m and 20 rpm` | Something about this motor is still missing. The message names it. It is measured on the rig, in parts 1, 3 and 4 of [chapter 9](09-test-the-motors.md) |
| `its zero is wrong by 28°` | Its pin was not in, or not through both plates. All pins in again, then `zero` once more |
| `its zero is wrong by 10°`, twice with all pins in | 10° is one turn of the rotor. This motor forgets its angle when it has no power. Do not use the leg, and tell us |
| `The contactor opened while the board was saving` | That happens about once in a hundred times. Press START when you need the motors |
| `This does not work: rl_roll would have to go to ...` | The leg cannot do this motion from where it is. `move stand` first |
| `a joint did not get where it should, although its motor pushed hard`. From ROS: `JOINT_BLOCKED` | For half a second the joint stood more than 9° away from its target and came no nearer. Is a zero pin still in? Is something between the links? Does the leg carry more than this page says? Were two motors changed over, so that each has the zero of the other? Then take the zero again, part B |
| `a motor stopped telling its angle, or its angle and its speed do not fit together`. From ROS: `SENSOR_LOST` | The plug and the CAN wires of the motor that the log names. If they are fine, do its first run on the rig again: [part 1 of chapter 9](09-test-the-motors.md#part-1-the-first-run) |
| `A MOTOR WAS TOLD TO LET GO AND DID NOT CONFIRM IT`. From ROS: `DRIVE_NOT_LIMP` | Supply off. This motor goes back to the rig and does its first run again. Do not use the leg before that has worked |
| `the motion did not end as planned` | A stop came, or something is in the way. Ask `/trike/why`, as at the end of part D |
| `a program still sends motions` | The motors are off again. Somewhere a program from before still runs, in another terminal perhaps. The message names all that can move the leg. End it, then call `/trike/arm` again |
| `THE LEG MAY STILL MOVE` | **Press a red button first.** `move` was to end a motion, and the leg controller did not answer. Then end ROS with Ctrl-C and start it again |
| `THE CONTACTOR DOES NOT OPEN` | OUTPUT off at once. Nobody goes to the leg before BUS LIVE is dark. Then look for the reason in [chapter 12](12-wire-the-leg.md#e4-every-stop) |
| `THE CLAMP DOES NOT BURN THE ENERGY` | OUTPUT off. No motor of this leg works again before [the first braking](12-wire-the-leg.md#f3-the-first-braking-with-this-box) is right |
| `NOBODY CAN COMPARE THE MOTORS WITH THE PLATE HERE` | `press` needs the hip 320 mm above the foot plate |
| `the load cell does not feel the weight` | Is its plug in the box, and does the plate lie on the load cell and on the strip? A virtual board has no weights, so there `foot-plate` always ends like this |
| `Thermistor ... gives no number` or `... cannot be right` | OUTPUT off. One of its two leads is loose or broken, or it does not sit where it should. The program names the terminals |
| `THE MOTOR'S OWN THERMOMETER SEEMS WRONG` | The plate got warmer than the motor on it says that it is itself. The board protects a motor by this thermometer alone, so one that is wrong lets it burn. After an hour, look at the thermistor on this plate first: its two leads, and what it touches. If nothing is wrong there, **do not let this motor press again,** and show the seller the numbers |
| `a motor got 82 °C hot, although the program had taken force away` | It got warm faster than the program could follow. After an hour, start once more with the smaller `--force` that the program names |
| `The foot found no bar` | Is the bar screwed on, and the hip at the height of setup D? The virtual leg has no bar, so there the test always ends here |
| `THE BAR SEEMS TO STAND ... THAN BEFORE THE FIRST HIT` | Red button, OUTPUT off, BUS LIVE dark. Look at the screws of the bar, the carriage and the stand, then at the crank and the links. Take the zero (part B) and start `stumble` again. It says whether it was a joint |
| `nobody has taken the zero of rl_pitch` | After that hit, or with new gears, the joint may stand elsewhere than its motor believes. Setup A, pins in, `zero`, then setup D again |
| `8 pairs of pushes in a row did not count` | Press on a kitchen scale until it shows 1 kg, and push the leg as hard as that, straight, until Enter has been pressed. If the gears rub so much that it does not work at all, go on without the gauge: `without` |
| `Nobody has answered for 10 minutes, so the leg goes limp` | Nothing is lost. Start `stumble` again: what the motors took so far stands in the calibration file |
| The leg trembles while it stands | Press a red button. Look for a loose screw between motor and plate, then write to us with the log |

Still stuck? [Open an issue](https://github.com/mesozoic-labs/triceratops-robot/issues/new/choose) and paste what the
terminal said.

## Check before you go on

- [ ] `direction`: three joints `as on the rig`.
- [ ] `zero`: the three pins are out, and their place is empty.
- [ ] `stops`: 20 of 20 for each red button, and 10 of 10 with `--standing --sit-down`.
- [ ] The switch t of the stop relay is back on 0 s, and the contactors click at once.
- [ ] Every joint has gone to both of its ends, and no cable has pulled.
- [ ] `press`: within 15 %.
- [ ] `warm`: not `TOO LITTLE`, and you have written down which motor its last lines name for the hind knees.
- [ ] Stand, squat and sit, without and with the steel disc. Three power cuts without it, nothing loose.
- [ ] The zero has not moved by more than 0.2°.
- [ ] `stumble`: the speed at which it ended is written down, or 1.0 m/s and no damage.
- [ ] `python -m trike_bench report`: nothing that you wanted is missing.
- [ ] OUTPUT is off, the power strip too.

**The guide ends here for now.** The body, the other three legs and the head are being designed. What this leg shows
goes into them.
