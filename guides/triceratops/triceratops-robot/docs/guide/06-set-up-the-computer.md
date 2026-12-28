# 6. Set up the computer

**You need:** a PC or laptop with Ubuntu 24.04, and internet. No motor, no board, and nothing from the chapters before.

**Status, December 2026:** everything here has run on Ubuntu 24.04 with the virtual board. Nobody has connected a real
Teensy or a Jetson to it yet.

**What you will have at the end:** a computer with all tools for the motor rig and the leg. You will have tried them on
motors that exist only inside the computer.

**This page is for three different days.** Now, for the motor rig: parts A and B, half an hour. When you build the leg:
parts C and D, one more hour. When the robot gets a computer of its own: part E. The last three stand behind the check,
under headings that begin with "Later". All times are estimated. **Cost:** nothing, if you have a computer.

## Which computer?

| Computer | Motor rig, chapters 8 and 9 | One leg, chapters 12 and 13 | Robot |
| --- | --- | --- | --- |
| **PC or laptop with Ubuntu 24.04** | parts A and B | parts A to D | for building and trying |
| **Windows or macOS** | the measuring tools, see [Windows and macOS](#windows-and-macos). Not tested | the measuring tools. No 3D view, no motions | no |
| **Jetson Orin Nano Super** | not needed | not needed | rides in the robot, see [part E](#later-part-e-the-jetson) |

Four processor cores and 8 GB of memory are enough (estimated). The computer stands beside the rig and stays connected
by a USB cable during every test. If it goes to sleep or crashes, the board cuts the power of the motors two seconds
later.

## Part A: The measuring tools

1. Open a terminal and install what is needed. `teensy-loader-cli` also contains the rule that lets you use the
   Teensy's USB port.

   ```bash
   sudo apt update
   sudo apt install git python3-venv build-essential cmake teensy-loader-cli
   ```

2. Get this repository. It is about 200 MB to download and takes about 500 MB on your disk.

   ```bash
   git clone https://github.com/mesozoic-labs/triceratops-robot.git
   cd triceratops-robot
   ```

3. Install the measuring tools into a Python environment of their own.

   ```bash
   python3 -m venv ~/trike
   source ~/trike/bin/activate
   pip install -e ros2_ws/src/trike_bench
   ```

4. Ask for the list of tools.

   ```bash
   python -m trike_bench --help
   ```

   Right when a list appears that begins with `watch`, `find` and `setup-drive`.

5. **A measurement can take two hours. Tell the computer not to fall asleep** while it is plugged in:

   ```bash
   gsettings set org.gnome.settings-daemon.plugins.power sleep-inactive-ac-type nothing
   ```

**In every new terminal:** `cd` into the repository, then `source ~/trike/bin/activate`. The line then begins with
`(trike)`.

## Part B: Practice on the virtual rig

The virtual board is the real program of the Teensy with simulated motors. Here you can press every button and break
everything.

1. Start a virtual motor rig. The first start takes about a minute.

   ```bash
   firmware/start_virtual_board.sh --profile bench --missing 2
   ```

   Right when it says `port /tmp/trike_board` and then waits. `--missing 2` leaves the place of a second motor empty,
   as on the real rig.

2. Open a second terminal, go into the repository, activate `~/trike`, and search for motors. The second line gives
   your exercise a name, so that it stays apart from your real motors.

   ```bash
   source ~/trike/bin/activate
   export TRIKE_ROBOT=practice
   python -m trike_bench find
   ```

   Right when it finds one motor:

   ```text
   VIRTUAL board at /tmp/trike_board
   The board gives its permit. Press START and let it go. Then switch OUTPUT of the 48 V supply on.
   Bus 0, CAN number  1 (dut): X4-P36-36-E-L, 25 °C, 48.0 V
   1 motor found. Two motors with the same number answer at the same time and may look like one or like none.
   ```

   **Look at the first line every time.** At a real rig it says `Teensy at ...`: then real motors move. If the virtual
   board runs while a Teensy is plugged in, the tools ask which one you mean.

   The virtual rig presses START and switches the supply on by itself. At the real rig the program waits for you here.

3. Tell the tools which motor this is. Give it any serial number, and answer `y` to the question about its label.

   ```bash
   python -m trike_bench setup-drive
   ```

4. Let the motor turn. Read what the program says before you type `yes`. At the end it asks whether the motor has turned
   evenly. A virtual one always does: `y`.

   ```bash
   python -m trike_bench first-motion
   ```

   Right when it lists six speeds, each close to what was asked for, and then says three things about the motor and not
   `STOP HERE`. [Chapter 9](09-test-the-motors.md#does-it-obey) explains them.

5. **Do it once more, and press the red button in the middle.** For that, open a third terminal and have this line
   ready. Send it while the motor turns.

   ```bash
   echo stop > /tmp/trike_board.control
   ```

   Right when the program ends at once and its last line says `somebody pressed the red button, or the stop circuit
   opened`. Turn the button back with `echo release > /tmp/trike_board.control`.

6. Start `first-motion` once more and press Ctrl-C while the motor turns. Right when the program ends and the first
   terminal shows `CONTACTOR 0`: however a program ends, the power goes off.
7. Look at what it has written. Each run has its own folder in `bench_data/practice/`, with a `result.yaml` that you
   can read. A run that was cut off, such as the last one, has none.
   [`bench_data/README.md`](../../bench_data/README.md) explains the files.
8. Throw the exercise away. Type `quit` in the first terminal, and in the second:

   ```bash
   rm -r bench_data/practice calibration/practice.yaml
   unset TRIKE_ROBOT
   ```

## Windows and macOS

The measuring tools are plain Python and should run on both. **We have not tested it.** ROS 2 and the 3D view are only
planned for Ubuntu.

**macOS**

1. Install [Homebrew](https://brew.sh), then `brew install git cmake python`.
2. Do steps 2 to 4 of part A, and part B.

**Windows 10 or 11**

1. Install [Python](https://www.python.org/downloads/) and [Git](https://git-scm.com/downloads/win).
2. In a PowerShell window:

   ```powershell
   git clone https://github.com/mesozoic-labs/triceratops-robot.git
   cd triceratops-robot
   py -m venv $HOME\trike
   & $HOME\trike\Scripts\Activate.ps1
   pip install -e ros2_ws\src\trike_bench
   python -m trike_bench --help
   ```

   If Windows forbids the fourth line, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once.

3. These tools find a Teensy at its COM port by themselves. The virtual board does not run in Windows. For part B use
   an Ubuntu inside Windows: `wsl --install -d Ubuntu-24.04`, then parts A and B in it.

## If it does not work

| You see | Do this |
| --- | --- |
| `No module named trike_bench` | The terminal does not know the environment: `source ~/trike/bin/activate` |
| `There is no board` | The virtual board does not run, or the Teensy's cable is out |
| `There is more than one board` | End the virtual board with `quit`, or unplug the other Teensy, or add one of the two `--port` texts that it shows |
| `Another program uses ...` | Only one program can have the board. End `watch`, the ROS launch, or whatever else talks to it |
| `This computer does not let you use ...` | Pull the USB cable out and plug it in again: the rule from step 1 of part A works only for a Teensy plugged in later. If it stays, or if you work over the network: `sudo usermod -aG dialout $USER`, then log out and in again |
| `Whose calibration? Add --robot NAME` | Give your rig a name: `--robot rig`. As soon as there is exactly one file in `calibration/`, you can leave it out |
| `This program was held up for ... seconds` | The computer was asleep or too busy, and the board has cut the power. Close other programs and start again |
| `This board was flashed from another version` | The folder on this computer is newer or older than the program in the Teensy. Repeat parts B to D of [chapter 7](07-flash-the-teensy.md) |
| `colcon build` misses `catkin_pkg` or `ament_package` | `~/trike` is active in this terminal. Open a new one. Then delete `ros2_ws/build`, `ros2_ws/install` and `ros2_ws/log`, and build again |
| `robot/robot.yaml has changed. First run ...` | Somebody changed the definition of the robot. In a terminal with `~/trike` active: `python robot/generate.py`. Then build again, and [flash the Teensy](07-flash-the-teensy.md) again |
| `colcon build --symlink-install` fails | Leave `--symlink-install` out. New versions of Python's setuptools do not work with it |
| The 3D window stays empty or is very slow | Start with `rviz:=false`. Everything else works without the window |

Still stuck? [Open an issue](https://github.com/mesozoic-labs/triceratops-robot/issues/new/choose) and paste what the
terminal said.

## Check before you go on

- [ ] `python -m trike_bench find` has found one virtual motor.
- [ ] The virtual motor has turned, and a virtual press of the red button has stopped it.
- [ ] The computer does not fall asleep while it is plugged in.

Next: [chapter 7](07-flash-the-teensy.md) puts the program into the Teensy.

## Later: Part C. ROS 2

**For the day on which you build the leg.** ROS 2 is the software that moves the robot as a whole and shows it in 3D.
The leg uses it from chapter 13 on. The version is **Jazzy**. It belongs to Ubuntu 24.04.

The commands follow the [ROS 2 documentation](https://docs.ros.org/en/jazzy/Installation/Ubuntu-Install-Debs.html), as
of December 2026. Look there if one of them fails. **We have not run steps 2 to 4 ourselves:** our test computer could
not reach the server of the ROS packages. We built and tested everything with ROS 2 Jazzy on Ubuntu 24.04 too, but from
other packages (RoboStack).

1. **Open a new terminal, and do not activate `~/trike` in it.** ROS 2 needs the Python of the system. Never use both
   in one terminal.
2. Add the source of the ROS packages.

   ```bash
   sudo apt install software-properties-common curl
   sudo add-apt-repository universe
   from=https://github.com/ros-infrastructure/ros-apt-source/releases
   newest=$(curl -fsSL -o /dev/null -w '%{url_effective}' $from/latest | awk -F/ '{print $NF}')
   curl -fL -o /tmp/ros2-apt-source.deb $from/download/$newest/ros2-apt-source_$newest.noble_all.deb
   sudo dpkg -i /tmp/ros2-apt-source.deb
   ```

3. Install ROS 2 and its tools. This loads some gigabytes.

   ```bash
   sudo apt update && sudo apt upgrade
   sudo apt install ros-jazzy-desktop ros-dev-tools
   ```

4. Let every new terminal know ROS 2, and prepare the program that finds missing packages.

   ```bash
   echo "source /opt/ros/jazzy/setup.bash" >> ~/.bashrc
   source ~/.bashrc
   sudo rosdep init
   rosdep update
   ```

   `rosdep init` may say that its file exists already. That is fine.

   Right when `printenv ROS_DISTRO` answers `jazzy`, in this terminal and in every new one.

## Later: Part D. See the leg move

1. In the repository, build our packages. This takes a few minutes the first time.

   ```bash
   cd ros2_ws
   rosdep install --from-paths src --ignore-src -y
   colcon build
   source install/setup.bash
   ```

   Right when it ends with `Summary: 5 packages finished`.

2. Start the leg on the virtual board. **Never do this on a computer to which a real leg is connected.** While the real
   leg's launch runs, a second one is refused with `This launch already runs`. **What you type after that moves the
   real leg.** So look at this terminal before you go on.

   ```bash
   ros2 launch trike_bringup robot.launch.py profile:=leg virtual:=true
   ```

   A window opens and shows a hind leg on its stand. It hangs limp.

3. In a second terminal, switch the motors on. Wait for the answer, which takes six seconds, then let the leg stand up.

   ```bash
   cd triceratops-robot/ros2_ws && source install/setup.bash
   ros2 service call /trike/arm std_srvs/srv/Trigger
   ros2 run trike_motion move stand
   ```

   Right when the service answers `success=True` and `The virtual drives work`, and the leg moves in the window until it
   looks like this. **If the answer says `The REAL drives work`, stop:** press the red button of that leg.

   ![RViz shows the left hind leg on its stand, slightly bent, with the foot over the plate](images/computer/leg.png)

4. Draw circles with the foot. Press the stop button in the middle of it, from a third terminal:

   ```bash
   ros2 run trike_motion move circle
   ```

   ```bash
   echo stop > /tmp/trike_board.control
   ```

   Right when the leg lets go and drops at once, as the real one will. In the window it stops a moment too early,
   because a motor without power tells no angle.

5. Nothing starts again by itself. Try to switch the motors on: the answer is `success=False` and says why. Then turn
   the button back, clear the fault, and switch on again. The virtual board presses START for you.

   ```bash
   ros2 service call /trike/arm std_srvs/srv/Trigger
   echo release > /tmp/trike_board.control
   ros2 service call /trike/clear std_srvs/srv/Trigger
   ros2 service call /trike/arm std_srvs/srv/Trigger
   ```

6. Let the leg sit down, then end the first terminal with Ctrl-C. For ten seconds after this nobody can switch the
   motors on.

   ```bash
   ros2 service call /trike/sit std_srvs/srv/Trigger
   ```

   **On a real leg that does not make it safe to touch.** There a red button, OUTPUT off and a dark BUS LIVE lamp come
   first, as [chapter 13](13-zero-and-test-the-leg.md#safety) says.

With `profile:=robot` you see the whole robot, with head and tail. Its twelve motors switch on and off in the same way.
Motions for four legs do not exist yet.

**After every `git pull`:** run `colcon build` again. If `robot/robot.yaml`, `robot/link.yaml` or `firmware/` has
changed, flash the Teensy again too ([chapter 7](07-flash-the-teensy.md)). Computer and Teensy compare their versions
and refuse to work together if they differ.

**This has to have worked before [chapter 13](13-zero-and-test-the-leg.md):**

- [ ] `colcon build` ends with `5 packages finished`.
- [ ] The virtual leg has stood up, and has dropped when you pressed the stop button.
- [ ] `/trike/arm` refused until you had cleared the fault.

## Later: Part E. The Jetson

**Do not buy or set up a Jetson for the rig or the first leg.** Any PC does the work there. In the robot a Jetson Orin
Nano Super takes the place of the PC. ROS 2 Jazzy needs Ubuntu 24.04, and on a Jetson the version of Ubuntu comes with
NVIDIA's package, the JetPack.

What a web search showed in December 2026. **We could not open NVIDIA's own pages from our computer and have not tried
any of this.** Read them on the day you begin.

| Question | Answer | Where to look |
| --- | --- | --- |
| Which JetPack? | 7.2.x. It brings Ubuntu 24.04 to the Orin modules, the Orin Nano among them. The newest one found was 7.2.2 with Jetson Linux 39.2.2. JetPack 6 has Ubuntu 22.04 and does not fit | [Downloads](https://developer.nvidia.com/embedded/jetpack/downloads), [release notes](https://docs.nvidia.com/jetson/archives/r39.2.2/ReleaseNotes/Jetson_Linux_Release_Notes_r39.2.2.pdf) |
| How does it get onto the Jetson? | There is no image for a microSD card any more. You write one file, an ISO, onto a USB stick, and the Jetson installs itself from that onto its card or SSD | [Quick start](https://docs.nvidia.com/jetson/orin-nano-devkit/user-guide/latest/quick_start.html), [other ways](https://docs.nvidia.com/jetson/orin-nano-devkit/user-guide/latest/setup_bsp.html) |
| What goes wrong? | A Jetson with old firmware of its own cannot start the stick. It first needs the firmware of JetPack 6. Users report failed installs | [Forum](https://forums.developer.nvidia.com/t/jetpack-7-2-2-zero-copy-express-data-path-available-with-jetson-linux-39-2-2/389638) |

After that, parts A, C and D are the same on the Jetson. Two differences:

- Start with `rviz:=false`, because the 3D view needs a screen.
- You will work over the network, not at its own keyboard and screen. The rule for the USB port then does not help. Add
  yourself to the group that may use it, and log in again: `sudo usermod -aG dialout $USER`

Only programs on the Jetson itself reach the motors. `network:=true` at the launch lets another computer in, for example
your PC with the 3D view. Then everybody in the network with the same number can move the motors, so choose one that
nobody else uses, from 1 to 101. Type it in each terminal on both computers, before anything else. Without it the launch
refuses.

```bash
export ROS_DOMAIN_ID=42
```
