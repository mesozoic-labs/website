# 7. Flash the Teensy

**Status, December 2026:** this program has been tested on PCs and in an emulated chip. Nobody has put it on a real
Teensy yet.

To flash means to copy a program into the memory of a chip, where it stays without power.

**What you will have at the end:** a Teensy that runs the program of this repository and answers your computer. Before
that you will have seen the same program work with motors that exist only in your computer.

**Time:** one hour (estimated). **Cost:** nothing new.

| You need | ID | Good to know |
| --- | --- | --- |
| Teensy 4.1 | `TEENSY-4.1` | from the list of the motor rig |
| USB cable, A to Micro-B | `USB-A-MICROB` | It must carry data. Many cables that came with a charger do not. The one in the list is 0.3 m long. If that is too short, put `USB-A-EXTENSION` from the same list between it and the computer |
| Computer with Ubuntu 24.04 | | from [chapter 6](06-set-up-the-computer.md). Another system: see [other computers](#other-computers) |
| Internet | | 137 MB of packages for part A and 574 MB for part B, on a computer that has none of them yet |
| Room on the disk | | 0.5 GB for part A and 3.1 GB for part B |

## Safety

- **Pull the mains plug of the 48 V supply and leave it out for this whole chapter.** While a program is being copied,
  nothing watches the motors.
- **Flash a new Teensy on the table,** before it goes into its adapter or into the box. Nothing else can be damaged
  there.

## Part A: Try it without a Teensy

The virtual board is the same program with simulated motors. Later chapters use it as well: whatever moves a motor is
tried on the virtual board first.

1. Open a terminal in the folder of this repository. Install what the virtual board needs. Packages that are there
   already stay as they are. The first line fetches the list of packages. Without it a new Ubuntu finds none.

   ```bash
   sudo apt update
   sudo apt install build-essential cmake git python3
   ```

2. Start the virtual board. The first start takes about a minute, because it builds the program.

   ```bash
   firmware/start_virtual_board.sh --profile leg
   ```

   Right when the last lines look like this:

   ```text
   Virtual board, profile leg, seed 1. Everything about the drives is simulated.
     port      /tmp/trike_board
     commands  type them here (help lists them, quit ends), or: echo stop > /tmp/trike_board.control
       0.002 s  BOOT  POWER
   ```

3. Open a second terminal in the same folder. Ask the board how it is. Nothing moves.

   ```bash
   python3 firmware/check_board.py
   ```

   Right when the first line says `VIRTUAL board`, `Configuration` ends with `the same as here`, and `Control cycles`
   shows 495 to 505 per second. Every tool names its board in its first line: `VIRTUAL board` or `Teensy`.

4. Go back to the first terminal, type `quit` and press Enter.

## Part B: Build the program for the Teensy

1. Install the compiler for the Teensy, and the program that copies files into it.

   ```bash
   sudo apt install gcc-arm-none-eabi libnewlib-arm-none-eabi libstdc++-arm-none-eabi-newlib teensy-loader-cli
   ```

2. Go into the folder `firmware` and build. This takes about a minute the first time, because it fetches the Teensy's
   own libraries from GitHub.

   ```bash
   cd firmware
   cmake --workflow --preset teensy
   ```

   Right when you see these lines near the end. The sizes may differ a little.

   ```text
   Flash  92 KB of 7936 KB
   RAM1   code 70 KB, variables 33 KB, left for the stack 383 KB of 512 KB
   RAM2   12 KB of 512 KB
   ...
   100% tests passed, 0 tests failed out of 1
   ```

   `image (Skipped)` is right as well. It means that an extra test did not run, because it needs two more
   [Python packages](../../firmware/README.md#build-and-test).

The result is the file `firmware/build/teensy/trike.hex`.

**Without a compiler:** GitHub builds the same file after every change and keeps it for 90 days. You need a GitHub
account.

1. Open the list of the
   [successful runs of the branch `main`](https://github.com/mesozoic-labs/triceratops-robot/actions/workflows/robot.yml?query=branch%3Amain+event%3Apush+is%3Asuccess).
   Take no other run: only what is in `main` has been checked.
2. Open the newest one. Its page shows the version, seven characters such as `889e9b9`. Write them down.
3. Download `trike-hex` at the bottom of the page, and unpack it. If the file is called `trike-hex-not-from-main`, it is
   the wrong run.
4. Open it with the Teensy Loader, as described for [Windows](#other-computers).
5. In part D the line `Board` must show the same seven characters. **If it does not, another program guards your
   motors.** `Configuration` alone does not show that: it compares the settings, not the program.

## Part C: Copy it into the Teensy

![The Teensy from above: USB socket, processor, button, SD socket](images/flash/teensy.svg)

1. Look once more: the 48 V supply is unplugged from the wall.
2. Connect the Teensy on the table with the computer. A new Teensy blinks its small orange light slowly, one second on
   and one second off. That is the [maker's test program](https://www.pjrc.com/teensy/first_use.html). If it stays
   dark, try another cable and another USB socket.
3. Still in the folder `firmware`, start the copying:

   ```bash
   cmake --build --preset flash
   ```

   Right when it ends with these lines and waits. A line `Error opening USB device` before them is normal the first
   time.

   ```text
   Waiting for Teensy device...
    (hint: press the reset button)
   ```

4. **Press the button on the Teensy once and let go.** Do not hold it: after about 15 seconds the Teensy erases
   everything it knows, the calibration of a leg too (from the maker's forum, not tried).
5. Right when the terminal says this, and the orange light has stopped blinking:

   ```text
   Found HalfKay Bootloader
   Programming....
   Booting
   ```

The next time you should not need the button. The program that is on the Teensy now restarts by itself when it is asked
to.

## Part D: Check it

1. Wait three seconds. Go back into the folder of the repository with `cd ..` and ask the real board:

   ```bash
   python3 firmware/check_board.py
   ```

2. Compare. This is the answer of the emulated chip with nothing but the USB cable. Your numbers will be others.

   ```text
   Port             Teensy at /dev/ttyACM0
   Board            Teensy, firmware 889e9b9
   Configuration    0x12345678, the same as here
   Running for      5 s, started by POWER
   Control cycles   500 per second, the longest took 35 us
   State            SETUP
   Warnings         none
   Stop requested   yes
   Contactor        open, permit no
   Bus voltage      14.4 V
   ...
   ```

   | Line | Right |
   | --- | --- |
   | Port, Board | `Teensy`, then the version of the repository. `-dirty` behind it means that you have changed files |
   | Configuration | ends with `the same as here`. The number itself does not matter |
   | Control cycles | 495 to 505 per second. The longest, from its start signal to its end, took less than 1000 us |
   | State | `SETUP` |
   | Stop requested, Contactor | `yes`, and `open, permit no`. A wire that is not there counts as a stop |
   | All others | Any number or `none`. Without wires they mean nothing |

3. Pull the USB cable out, plug it in again and ask once more. The answer must be the same.
4. Pull the USB cable out. **A new rig or a new box is not ready for the Teensy yet.** First you measure there whether
   a wrong voltage waits at its pins, one that would destroy it: in
   [part E of chapter 5](05-wire-the-rig.md#part-e-24-v-and-the-teensy) for the rig, in
   [part E of chapter 12](12-wire-the-leg.md#part-e-first-power-without-drives) for the leg. A Teensy that has worked
   there before goes back to its place.

   Below the table the program names everything that is wrong, with the reason. Here nothing may stand there.

**From now on:**

- **After a new version of the repository** (`git pull`), repeat parts B, C and D.
- **After you have changed `robot/robot.yaml` or `robot/link.yaml` yourself,** the numbers first have to get into the
  program. Do this in the folder of the repository, then parts B, C and D. Without it the build stops and says so.

  ```bash
  sudo apt install python3-yaml
  python3 robot/generate.py
  ```

The board refuses to work with a computer that has another configuration. The zeros of a leg that are stored in its
Teensy should survive a new program (not tried). If they do not, the board refuses to arm and names the joints.

## What the lights mean

![Five pairs of lamps with their meaning](images/flash/lights.svg)

The box of the leg has these two lamps. The motor rig has none: there the line `State` of `check_board.py` says the
same.

- **Both lamps dark:** the Teensy has no power or no program. Lamps that are broken look the same. So before you reach
  into the leg, always switch the supply off, whatever the lamps show.
- **The small orange light on the Teensy** is no signal of this program. It sits on a wire to the amplifier of the load
  cell. It is dark, or glows faintly when a load cell is connected.

## If it does not work

| You see | Do this |
| --- | --- |
| `Unable to locate package` | `sudo apt update`, then the same command again |
| `robot/robot.yaml has changed`, and the build stops | See ["From now on"](#part-d-check-it) in part D |
| `Waiting for Teensy device...` stays after you pressed the button | The computer does not see the Teensy. Take another cable. Use a socket of the computer, not a hub. If the Teensy is in the rig, take it out and flash it on the table: we do not know yet whether copying works through the USB isolator |
| The same, and the Teensy is in the box of the leg | There it gets no power from USB: switch the 24 V adapter on. The 48 V supply stays unplugged. Then connect the computer straight to the Teensy, without the isolator |
| `Found device but unable to open`, or `check USB permissions` | Pull the USB cable out and plug it in again. The package `teensy-loader-cli` contains the rule that lets you use the Teensy, but it works only for a Teensy plugged in later |
| `There is no board` | Run `lsusb -d 16c0:`. A line with `16c0:0483`: the program runs, so wait a few seconds and ask again. `16c0:0478`: the Teensy waits for a program, repeat part C. No line: cable or power |
| `There is more than one board` | Name the port that you mean behind the command: `python3 firmware/check_board.py /dev/ttyACM0` |
| `cannot be opened: Permission denied` | Pull the USB cable out and plug it in again. If it stays: `sudo usermod -aG dialout $USER`, then log out and in again |
| `cannot be opened: Another program uses it` | Only one program at a time may talk to the board. Find the other one, for example `watch.py` or `trike_bench` in another terminal, and end it with Ctrl+C |
| `It is no serial port` | The name behind the command is wrong. Leave it away, then the program looks for the board itself |
| `No answer`, or bytes that the program does not know | Another device, or another program is on the Teensy. Then repeat part C |
| `NOT the same as here` | The Teensy has another version than the folder on your computer. Repeat parts B and C |
| `it should be 500` behind the control cycles | The board itself is late. It does not depend on how busy your computer is. Do not use it with a motor, and [tell us](https://github.com/mesozoic-labs/triceratops-robot/issues) |
| `State FAULT, because of ...` | The board has stopped for the reason that stands below the table. It stays so until a program of a later chapter clears it, or until it is without power for a moment |
| The build stops at a warning | Your compiler is newer than ours. See [the firmware's README](../../firmware/README.md#build-and-test) |
| Nothing at all works any more | Press the button and repeat part C. The part of the Teensy that takes new programs is a separate chip, so a bad program cannot lock you out |

Still stuck? [Open an issue](https://github.com/mesozoic-labs/triceratops-robot/issues) and paste what the terminal
said.

## Other computers

The robot needs Ubuntu later, for ROS 2. This chapter also works elsewhere, but **we have not tested it there.**

**macOS**

1. Install [Homebrew](https://brew.sh), then `brew install cmake teensy_loader_cli` and
   `brew install --cask gcc-arm-embedded`.
2. Follow parts A to D. The button is needed every time.

**Windows 10 or 11**

1. In a terminal: `wsl --install -d Ubuntu-24.04`. This gives you an Ubuntu inside Windows. Do parts A and B in it.
2. Copy the program to Windows, with your own user name: `cp build/teensy/trike.hex /mnt/c/Users/NAME/Desktop/`
3. Get the [Teensy Loader](https://www.pjrc.com/teensy/loader_win10.html) from the maker of the Teensy. The same page
   shows how to use it: open `trike.hex` with it, press the button on the Teensy, then let it program and reboot.
4. For part D you need Python and a copy of this repository in Windows as well: `py -m pip install pyserial`, then
   `py firmware\check_board.py`.

## Check before you go on

- [ ] The virtual board has answered (part A).
- [ ] `check_board.py` shows `Teensy` and `the same as here`. With a file from GitHub: the seven characters of its run.
- [ ] 495 to 505 control cycles per second, the longest shorter than 1000 us.
- [ ] State `SETUP`, stop requested `yes`, contactor `open, permit no`, with nothing but the USB cable connected.
- [ ] The same again after the cable has been out.

Next, one of these:

- **You are waiting for the parcels, or they have just come:** go on with [chapter 4](04-build-the-rig.md).
- **The rig stands and is wired:** go on with [part E of chapter 5](05-wire-the-rig.md#part-e-24-v-and-the-teensy), and finish that
  chapter. Then [chapter 8](08-set-up-the-drives.md) sets up the motor.
- **The box of the leg is new:** go on with
  [part E of chapter 12](12-wire-the-leg.md#part-e-first-power-without-drives).
- **You have flashed a Teensy that was in use:** go back to what you were doing.
