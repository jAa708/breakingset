// Ten thousand lines are too many for a vector drawing. Here each year adds its ink to a grid of pixels and the grid is
// then turned into light: many quiet years make ivory, the last weeks of a year that runs out turn to the danger colour,
// a year that comes back with a protection is turquoise.

/** Adds one line to `grid`. `values` are the points of one year (point i = day i * step). The ink goes from `from` to `to`, in days. */
function addLine(grid, W, H, top, values, at, points, step, from, to, ink, fade) {
  const perPixel = 364 / (W - 1), scale = (H - 1) / top
  const x0 = Math.max(0, Math.ceil(from / perPixel)), x1 = Math.min(W - 1, Math.floor(to / perPixel))
  let before = -1
  for (let x = x0; x <= x1; x++) {
    const p = x * perPixel / step, i = Math.min(points - 1, p | 0), j = Math.min(points - 1, i + 1)
    const value = values[at + i] + (values[at + j] - values[at + i]) * (p - i)
    let y = (H - 1) - value * scale
    if (y < 0) { before = -1; continue }                    // richer than the scale: it leaves through the top
    if (y > H - 1) y = H - 1
    const w = fade ? ink * fade((x * perPixel - from)) : ink
    if (before < 0) before = y
    const high = Math.min(y, before), low = Math.max(y, before), long = low - high
    if (long < 1) {
      const middle = (high + low) / 2, f = middle - (middle | 0), r = (middle | 0) * W + x
      grid[r] += w * (1 - f)
      if (r + W < grid.length) grid[r + W] += w * f
    } else {
      // a line marks about the same whether it runs flat or falls: each pixel takes the part of the fall that crosses it
      const each = w * Math.max(0.16, Math.min(1, 1.5 / long))
      for (let q = high | 0; q < low; q++) grid[q * W + x] += each * (Math.min(q + 1, low) - Math.max(q, high))
    }
    before = y
  }
}

const TURN = 80                                              // a year that runs out turns colour over its last 80 days
const rise = days => t => Math.min(1, t / days)
const fall = (days) => t => Math.max(0, 1 - t / days)

export class Cloud {
  constructor(W, H, top) {
    this.W = W; this.H = H; this.top = top
    this.live = new Float32Array(W * H)
    this.last = new Float32Array(W * H)
    this.back = null                                         // only with a plan
    this.lines = 0; this.ended = 0; this.returned = 0        // years drawn, and how many run out or come back
    this.inks = []                                           // ink of each year, in order
    this.seen = new Map()
  }

  /** Years without blows that live the same stretch of sales are the same line. Drawn n times over it would hide the others,
   *  so each repetition adds less light: n equal lines shine like the square root of n. The counts and the figures use every year. */
  inkOf(money, at, points) {
    const key = `${money[at + (points >> 3)]},${money[at + (points >> 1)]},${money[at + points - 1]}`, n = (this.seen.get(key) ?? 0) + 1
    this.seen.set(key, n)
    return Math.sqrt(n) - Math.sqrt(n - 1)
  }

  year(money, at, points, step, ranOut, ink) {
    const { W, H, top } = this
    if (ranOut < 0) { addLine(this.live, W, H, top, money, at, points, step, 0, 364, ink); return }
    const turn = Math.max(0, ranOut - TURN)
    if (turn > 0) addLine(this.live, W, H, top, money, at, points, step, 0, turn, ink)
    addLine(this.live, W, H, top, money, at, points, step, turn, ranOut, ink, fall(TURN * .55))
    addLine(this.last, W, H, top, money, at, points, step, turn, ranOut, ink, rise(TURN * .55))
  }
  add(money, ranOut, count, points, step) {
    for (let y = 0; y < count; y++) {
      const ink = this.inkOf(money, y * points, points)
      this.inks.push(ink)
      this.year(money, y * points, points, step, ranOut[y], ink)
    }
    this.lines += count
    for (let y = 0; y < count; y++) if (ranOut[y] >= 0) this.ended++
  }

  /** Years as they are lived with a plan, all of them. `was` = the day each one ran out without it: the ones that are saved have their own colour from the weeks in which they used to end. */
  addWith({ money, ran_out, count, from }, was, points, step) {
    const { W, H, top } = this
    for (let k = 0; k < count; k++) {
      const at = k * points, before = was[from + k], now = ran_out[k], ink = this.inkOf(money, at, points)
      if (before < 0 || now >= 0) { this.year(money, at, points, step, now, ink); if (now >= 0) this.ended++; continue }
      const turn = Math.max(0, before - TURN)
      if (turn) addLine(this.live, W, H, top, money, at, points, step, 0, turn, ink)
      addLine(this.live, W, H, top, money, at, points, step, turn, before, ink, fall(TURN * .5))
      addLine(this.back, W, H, top, money, at, points, step, turn, 364, 1, rise(TURN * .7))
      this.returned++
    }
    this.lines += count
  }
  /** The same ten thousand years with a plan: only the years whose end changes are drawn again. A year that comes back keeps its
   *  line up to the weeks in which it used to end, and goes on from there in its own colour. */
  withPlan(years, plan) {
    const next = new Cloud(this.W, this.H, this.top), { W, H, top } = this, { points, step } = years
    next.live.set(this.live); next.last.set(this.last); next.lines = this.lines; next.ended = Math.max(1, this.ended - plan.back + plan.lost); next.returned = plan.back
    next.back = new Float32Array(W * H)
    for (let k = 0; k < plan.changed.length; k++) {
      const y = plan.changed[k], was = years.ran_out[y], now = plan.changed_ran_out[k], ink = this.inks[y], money = plan.changed_money, at = k * points
      next.year(years.money, y * points, points, step, was, -ink)
      if (now >= 0) { next.year(money, at, points, step, now, ink); continue }
      const turn = Math.max(0, was - TURN)
      addLine(next.live, W, H, top, years.money, y * points, points, step, 0, turn, ink)
      addLine(next.live, W, H, top, years.money, y * points, points, step, turn, was, ink, fall(TURN * .5))
      addLine(next.back, W, H, top, money, at, points, step, turn, 364, 1, rise(TURN * .7))
    }
    return next
  }
}

/** How much light a pixel gives for the ink it holds. */
function lights(reference, power, most) {
  const table = new Uint16Array(4096)
  for (let i = 0; i < 4096; i++) table[i] = Math.round(256 * most * Math.min(1, (i / 8 / reference) ** power))
  return table
}

/** The fewer the years of a colour, the more each one shines: a company that seldom runs out must not look as if it never did. */
const few = (n, many) => Math.max(.1, Math.min(1, n / many))

/** Paints columns x0..x1 of the cloud on `image`. `mix` < 1 blends from the cloud before, so that a new plan arrives softly. */
export function paint(image, cloud, before, mix, x0, x1, head, colours) {
  const { W, H } = cloud, px = new Uint32Array(image.data.buffer)
  const share = Math.max(.05, cloud.lines / 10000), dense = W / 850 / share
  const quiet = cloud.back !== null
  const live = lights(62 / dense, .55, quiet ? .42 : .9), last = lights(7.5 / dense * few(cloud.ended, 2700), .6, 1), back = lights(9 / dense * few(cloud.returned, 1250), .6, 1)
  const [wr, wg, wb] = colours.well, [ir, ig, ib] = colours.ink, [dr, dg, db] = colours.danger, [br, bg, bb] = colours.back
  const old = mix < 1 ? before : null, keep = 1 - mix, cut = Math.floor(head * W)
  const at = (table, v) => table[v <= 0 ? 0 : v >= 511 ? 4095 : v * 8 | 0]
  for (let y = 0; y < H; y++) {
    for (let x = x0, i = y * W + x0; x < x1; x++, i++) {
      if (x > cut) { px[i] = 0; continue }
      let l = cloud.live[i], d = cloud.last[i], s = quiet ? cloud.back[i] : 0
      if (old) { l = l * mix + old.live[i] * keep; d = d * mix + old.last[i] * keep; s = s * mix + (old.back ? old.back[i] : 0) * keep }
      if (l + d + s < .08) { px[i] = 0; continue }
      let tl = at(live, l)
      const td = at(last, d), ts = at(back, s)
      if (head < 1 && cut - x < 14) tl = Math.min(256, tl + (14 - cut + x) * 9)
      let r = wr + ((ir - wr) * tl >> 8), g = wg + ((ig - wg) * tl >> 8), b = wb + ((ib - wb) * tl >> 8)
      r += (dr - r) * td >> 8; g += (dg - g) * td >> 8; b += (db - b) * td >> 8
      r += (br - r) * ts >> 8; g += (bg - g) * ts >> 8; b += (bb - b) * ts >> 8
      px[i] = 0xff000000 | b << 16 | g << 8 | r
    }
  }
}
