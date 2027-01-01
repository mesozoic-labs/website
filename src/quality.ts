// As sharp as the device can draw it smoothly.

/** Above this sharpness the view has to be smooth. Below it 26 pictures a second are enough. */
const SHARP = 1.3,
  LEAST = 0.6;

export class Quality {
  /** How many points are drawn for each point of the page. */
  ratio: number;
  /** Without the mirror image in the puddles. */
  plain = false;
  /** The sharpest view on this screen, and how long one picture took before anything was left out. */
  private readonly full: number;
  private before = 0;
  /** Something else than the graphics chip sets the pace. Many phones and laptops draw only 30 pictures a second, to spare their battery. */
  private paced = false;
  private times: number[] = [];
  private sum = 0;
  constructor(screen: number) {
    this.full = this.ratio = Math.min(screen || 1, 2);
  }

  /** Takes the seconds from one picture to the next. Says whether it goes on with less, or with everything again. */
  watch(seconds: number) {
    this.sum += seconds;
    if (this.times.push(seconds) < 5 || this.sum < 0.8) return false;
    // One picture in five may take longer, for short halts don’t count.
    const each = this.times.sort((a, b) => a - b)[Math.ceil(this.times.length * 0.8) - 1],
      {ratio, plain, full} = this;
    this.times = [];
    this.sum = 0;
    const enough = each < 1 / (!this.paced && (ratio > SHARP || full <= SHARP) ? 42 : 26);
    if (ratio === full && !plain) {
      if (enough) return false;
      this.before = each;
    } else if (enough || ratio <= LEAST) {
      if (this.paced || each < 0.9 * this.before) return false;
      this.paced = true;
      this.ratio = full;
      this.plain = false; // Leaving something out has not helped.
      return true;
    }
    if (ratio <= SHARP && !plain) return (this.plain = true);
    this.ratio = Math.max(LEAST, ratio * Math.min(0.85, Math.max(0.6, Math.sqrt(1 / 42 / each)))); // The time goes with the number of points.
    return true;
  }
}
