// As sharp as the device can draw it smoothly.

/** Above this sharpness the view has to be smooth. Below it 26 pictures a second are enough, for some phones never draw more than 30, to spare their battery. */
const SHARP = 1.3, LEAST = .6;

export class Quality {
  /** How many points are drawn for each point of the page. */
  ratio: number;
  /** Without the mirror image in the puddles. */
  plain = false;
  private times: number[] = [];
  private sum = 0;
  constructor(screen: number) { this.ratio = Math.min(screen || 1, 2); }

  /** Takes the seconds from one picture to the next. Says whether it goes on with less. */
  watch(seconds: number) {
    this.sum += seconds;
    if (this.times.push(seconds) < 5 || this.sum < 1.5) return false;
    // The one in the middle, so that one or two halts don’t count.
    const each = this.times.sort((a, b) => a - b)[this.times.length >> 1], sharp = this.ratio > SHARP;
    this.times = []; this.sum = 0;
    if (each < 1 / (sharp ? 42 : 26)) return false;
    if (!sharp && !this.plain) return this.plain = true;
    if (this.ratio <= LEAST) return false;
    this.ratio = Math.max(LEAST, this.ratio * Math.min(.85, Math.max(.6, Math.sqrt(1 / 42 / each)))); // The time goes with the number of points.
    return true;
  }
}
