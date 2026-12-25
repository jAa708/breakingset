// The instrument: one chart that never leaves the screen. Two canvases, one for the light of ten thousand years and one for
// everything with an edge: scales, months, single years, names. It only draws; what it shows is decided in main.js.

import { Cloud, paint } from './raster.js'
import { MONTHS, about, calm, count, date, lower, monthBands, money, narrow, plural, days, short, unitNote, credit, tidy } from './format.js'
import { ofHundred } from './dials.js'

export const COLOURS = { well: [10, 36, 40], ink: [244, 236, 218], danger: [255, 98, 66], back: [63, 216, 207] }
const LAST = 364, FIRST = 200
const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`
const { well, ink, danger, back } = COLOURS

/** 1, 1.5, 2, 3, 4, 5, 6, 8 and their tens: tops of scale that divide well. */
export function roundTop(v) {
  const ten = 10 ** Math.floor(Math.log10(Math.max(1, v)))
  return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].find(k => k * ten >= v) * ten
}

export class Scope {
  constructor(host, cloudCanvas, inkCanvas) {
    Object.assign(this, { host, cloudCanvas, inkCanvas })
    this.cx = cloudCanvas.getContext('2d')
    this.ix = inkCanvas.getContext('2d')
    this.top = 60000
    this.mode = 'company'
    this.average = null          // the year with no blow
    this.years = null            // RandomYears, once they are all in
    this.parts = []              // the slices, kept so that a new size can draw them again
    this.cloud = null            // the light of the company as it is
    this.shown = null            // the light on screen: the company as it is, or with a plan
    this.before = null
    this.mix = 1
    this.empty = false           // a company is being written: no line, no figure of another one
    this.wipe = 1                // how far a new plan has been lived again across the chart, 0..1
    this.head = 1                // how far the year has been lived, 0..1
    this.falls = new Int32Array(365)
    this.wide = null             // the scale and the light of the years where the plans fit, when they do not in this one
    this.plan = null
    this.planFalls = null
    this.set = null              // the breaking set, or a single year, that is being played
    this.play = 1
    this.hover = null
    this.clouds = new Map()      // light of each plan already drawn: only the years that change, at once
    this.lives = new Map()       // the ten thousand years living with each plan, as the core sent them: another size of the chart draws them again
    this.wholes = new Map()      // and their light
    this.layout()
  }

  // ---- geometry ------------------------------------------------------------------------------------------

  layout() {
    const box = this.host.getBoundingClientRect(), w = Math.round(box.width), h = Math.round(box.height)
    if (w < 200 || h < 150) return false                     // hidden, or on its way to its size: nothing can be drawn there
    const small = narrow() && w < 600, low = h < 300, dpr = Math.min(2, devicePixelRatio || 1)
    const old = this.g
    const g = this.g = {
      w, h, small, dpr,
      x0: small ? 46 : 64, x1: w - (small ? 52 : 126),
      y0: small ? 24 : 40, zero: h - (small ? (low ? 58 : 78) : low ? 84 : 118),
      under: small ? (low ? 30 : 46) : low ? 42 : 70
    }
    g.W = g.x1 - g.x0; g.H = g.zero - g.y0; g.flat = { zero: g.zero, H: g.H, under: g.under }
    const sharp = Math.min(1.5, dpr)
    g.cw = Math.round(g.W * sharp); g.ch = Math.round(g.H * sharp)
    if (old && old.w === w && old.h === h && old.dpr === dpr) return false
    this.inkCanvas.width = w * dpr; this.inkCanvas.height = h * dpr
    const c = this.cloudCanvas
    c.width = g.cw; c.height = g.ch
    Object.assign(c.style, { left: g.x0 + 'px', top: g.y0 + 'px', width: g.W + 'px', height: g.H + 'px' })
    this.image = this.cx.createImageData(g.cw, g.ch)
    this.redrawCloud()
    return true
  }
  x(day) { return this.g.x0 + day / LAST * this.g.W }
  y(v) { return this.g.zero - Math.max(0, Math.min(1.03, v / this.scale)) * this.g.H }
  dayAt(clientX) {
    const day = Math.round((clientX - this.host.getBoundingClientRect().left - this.g.x0) / this.g.W * LAST)
    return day >= 0 && day <= LAST ? day : null
  }

  // ---- what it holds ---------------------------------------------------------------------------------------

  setAverage(average) {
    this.average = average
    if (!this.years && !this.parts.length) this.top = roundTop(Math.max(...average.money) * 1.35 || 1000)
  }
  /** Forgets the years. The scale is fixed again with the first slice. */
  begin(exact = true) {
    this.exact = exact
    this.plans = null; this.years = null; this.parts = []; this.cloud = this.shown = this.before = null
    this.plan = this.planFalls = null; this.clouds.clear(); this.wholes.clear(); this.lives.clear(); this.wide = null
    this.falls = new Int32Array(365); this.mix = 1
  }
  add(slice, points, step, total) {
    if (!this.parts.length) this.fixTop(slice, points)
    this.parts.push({ money: slice.money, ran_out: slice.ran_out, count: slice.count, points, step })
    if (!this.cloud) this.cloud = this.shown = new Cloud(this.g.cw, this.g.ch, this.top)
    this.cloud.add(slice.money, slice.ran_out, slice.count, points, step)
    for (const day of slice.ran_out) if (day >= 0) this.falls[day]++
    this.lived = this.cloud.lines
    this.total = total
  }
  /** The scale shows well what matters: the years that end. The very good ones leave through the top. */
  fixTop({ money: values, count }, points) {
    // always the same first years, however many come in the slice: the same company has the same picture, run or corrected. Only while a hand drags a number does the scale wait for a large change
    const highest = [], n = Math.min(count, FIRST)
    for (let y = 0; y < n; y++) {
      let most = 0
      for (let i = y * points; i < (y + 1) * points; i++) if (values[i] > most) most = values[i]
      highest.push(most)
    }
    highest.sort((a, b) => a - b)
    const opening = this.average ? this.average.money[0] : values[0]
    const wanted = roundTop(Math.max(opening * 1.6, highest.length > 5 ? highest[Math.floor(highest.length * .9)] : opening * 2.2))
    if (this.exact || wanted > this.top || wanted < this.top * .62) this.top = wanted
  }
  /** Years that go over the top of the scale: they are cut there, and it is said how many. */
  get above() {
    if (!this.years) return 0
    if (this.counted?.years === this.years && this.counted.top === this.top) return this.counted.n
    const { money: m, n: all } = this.years, points = m.length / all; let n = 0
    for (let y = 0; y < all; y++) for (let i = y * points; i < (y + 1) * points; i++) if (m[i] > this.top * 1.03) { n++; break }
    this.counted = { years: this.years, top: this.top, n }
    return n
  }
  finish(years) { this.years = years; this.parts = [{ money: years.money, ran_out: years.ran_out, count: years.n, points: years.money.length / years.n, step: 4 }] }

  redrawCloud() {
    this.clouds.clear(); this.wholes.clear(); this.wide = null
    if (!this.parts.length) { this.cloud = this.shown = null; return }
    this.cloud = new Cloud(this.g.cw, this.g.ch, this.top)
    for (const p of this.parts) this.cloud.add(p.money, p.ran_out, p.count, p.points, p.step)
    this.before = null; this.mix = 1; this.shown = this.cloud
    if (this.plans) this.scalePlans(this.plans)
  }
  /** A plan can put more money on the first day than the scale holds. Step 4, and a year lived with a plan, have a scale where they fit:
   *  it is the same for every plan, so it changes with the step and never with the slider. */
  scalePlans(plans) {
    this.plans = plans
    const open = Math.max(0, ...plans.map(p => { const first = []; for (let k = 0; k < p.changed.length; k += 7) first.push(p.changed_money[k * this.parts[0].points]); return first.sort((a, b) => a - b)[first.length >> 1] ?? 0 })), top = roundTop(open * 1.04)
    if (top <= this.top) { this.wide = null; return }
    const cloud = new Cloud(this.g.cw, this.g.ch, top)
    for (const p of this.parts) cloud.add(p.money, p.ran_out, p.count, p.points, p.step)
    this.wide = { top, cloud }
  }
  get scale() { return this.wide && (this.mode === 'protect' || this.set?.plan) ? this.wide.top : this.top }
  get base() { return this.wide?.cloud ?? this.cloud }
  /** What has to be on the screen in this step: the light of the plan belongs to step 4. */
  arrange() {
    // a hole has the scale of the money above it: the zero line goes up until its whole depth fits. `room`: the deepest that somebody can reach by moving the days, so that nothing jumps
    const { g } = this, { flat } = g, hole = Math.max(this.set?.hole?.deepest ?? 0, this.set?.room ?? 0), deep = hole && !g.small ? Math.min(.75, hole / this.scale * 1.12) : 0, all = flat.H + flat.under
    g.H = Math.min(flat.H, all / (1 + deep)); g.under = all - g.H; g.zero = g.y0 + g.H
    this.cloudCanvas.style.height = g.H + 'px'
    const want = this.mode === 'protect' ? (this.plan ? this.lightOf(this.plan) : this.base) : this.set?.plan ? this.base : this.cloud
    if (!this.cloud || want === this.shown) return
    cancelAnimationFrame(this.fading); this.wipe = 1; this.sweeping = null; this.shown = want; this.before = null; this.mix = 1
  }
  lightOf(plan) {
    if (!plan || !plan.changed.length) return this.base
    if (this.wholeOf(plan)) return this.wholes.get(plan)
    let light = this.clouds.get(plan)
    if (!light) {
      light = this.base.withPlan({ money: this.years.money, ran_out: this.years.ran_out, points: this.parts[0].points, step: this.parts[0].step }, plan)
      this.clouds.set(plan, light)
      if (this.clouds.size > 14) this.clouds.delete(this.clouds.keys().next().value)
    }
    return light
  }
  /** An empty light for the years with a plan; `addWhole` pours them in as they arrive and `showWhole` puts them on the screen. */
  whole() { const c = new Cloud(this.g.cw, this.g.ch, this.base.top); c.back = new Float32Array(c.W * c.H); return c }
  wholeOf(plan) {
    if (this.wholes.has(plan) || !this.lives.has(plan)) return this.wholes.get(plan)
    const light = this.whole()
    for (const slice of this.lives.get(plan)) this.addWhole(light, slice)
    this.wholes.set(plan, light)
    return light
  }
  addWhole(cloud, slice) { cloud.addWith(slice, this.years.ran_out, this.parts[0].points, this.parts[0].step) }
  showWhole(plan, cloud, slices) {
    this.wholes.set(plan, cloud); this.lives.set(plan, slices)
    if (plan !== this.plan) return
    if (this.wipe < 1) { this.shown = cloud; return }
    this.before = this.shown; this.shown = cloud
    this.fade()
  }
  /** Another plan: the years that come back appear softly. */
  setPlan(plan, sweep = false) {
    if (plan === this.plan) return
    this.wipe = 1; this.sweeping = null
    const next = this.lightOf(plan)
    this.before = this.shown; this.shown = next; this.plan = plan && plan.items.length ? plan : null
    this.planFalls = null; this.near = null
    if (this.plan) {
      this.planFalls = this.falls.slice()
      plan.changed.forEach((y, k) => {
        const was = this.years.ran_out[y], now = plan.changed_ran_out[k]
        if (was >= 0) this.planFalls[was]--
        if (now >= 0) this.planFalls[now]++
      })
    }
    if (sweep && !calm.matches) this.wipe = 0; else this.fade()
  }
  /** The year is lived again with the plan, from left to right: what was red on the way comes back. `tell` on every frame. */
  sweep(ms, tell) {
    const mine = this.sweeping = {}, t0 = performance.now()
    return new Promise(end => {
      const step = now => {
        if (this.sweeping !== mine) { end(false); return }
        this.wipe = Math.min(1, Math.max(0, (now - t0) / ms)); this.draw(); tell()
        this.wipe < 1 ? requestAnimationFrame(step) : end(true)
      }
      requestAnimationFrame(step)
    })
  }
  /** The days on which the years run out, as the chart shows them: with the plan up to where it has been lived again. */
  get ends() {
    if (!this.planFalls || this.mode !== 'protect') return this.falls
    if (this.wipe >= 1) return this.planFalls
    const edge = Math.floor(this.wipe * LAST)
    return this.falls.map((n, day) => (day <= edge ? this.planFalls[day] : n))
  }
  /** Of the years drawn, how many get through now that the plan has come up to here. A plan can move a year from one month to another, and the figure would waver: it only goes towards where it will end. */
  standing() {
    const out = all => all.reduce((a, n) => a + n, 0), ends = this.ends
    if (this.wipe >= 1 || !this.planFalls || ends === this.falls) return this.lived - out(ends)
    const from = out(this.falls), to = out(this.planFalls), now = Math.min(Math.max(from, to), Math.max(Math.min(from, to), out(ends)))
    this.near = this.near == null ? now : to <= from ? Math.min(this.near, now) : Math.max(this.near, now)
    return this.lived - this.near
  }
  fade() {
    cancelAnimationFrame(this.fading)
    if (calm.matches) { this.mix = 1; this.draw(); return }
    this.mix = .45
    this.draw()
    const step = () => {
      this.mix = Math.min(1, this.mix + .12); this.paintCloud()
      if (this.mix < 1) this.fading = requestAnimationFrame(step)
    }
    this.fading = requestAnimationFrame(step)
  }

  // ---- numbers read from the drawing -------------------------------------------------------------------------

  /** Years that have run out by this day, of those drawn so far. */
  gone(day) { let n = 0; for (let t = 0; t <= day; t++) n += this.falls[t]; return n }

  /** Of 100 years, how many have not run out by this day. */
  stillGoing(day, falls = this.falls) {
    let gone = 0
    for (let t = 0; t <= day; t++) gone += falls[t]
    return 100 * (1 - gone / Math.max(1, this.lived))
  }

  // ---- drawing -----------------------------------------------------------------------------------------------

  draw() {
    this.arrange()
    this.cloudCanvas.style.opacity = this.mode === 'proof' ? 0 : this.mode === 'blows' || this.set ? .16 : 1
    this.paintCloud()
    this.drawInk()
  }
  paintCloud(x0 = 0, x1 = this.g.cw) {
    if (!this.shown) { this.cx.clearRect(0, 0, this.g.cw, this.g.ch); return }
    if (this.wipe < 1 && this.before) {
      const edge = Math.floor(this.wipe * this.g.cw)
      paint(this.image, this.shown, this.shown, 1, 0, edge, 1, COLOURS); paint(this.image, this.before, this.before, 1, edge, this.g.cw, 1, COLOURS)
      this.cx.putImageData(this.image, 0, 0); return
    }
    paint(this.image, this.shown, this.before ?? this.shown, this.mix, x0, x1, this.head, COLOURS)
    this.cx.putImageData(this.image, 0, 0, x0, 0, x1 - x0, this.g.ch)
  }

  text(s, x, y, { font = 'B612', size = 12, bold = false, colour = css(ink, .82), align = 'left' } = {}) {
    const c = this.ix
    c.font = `${bold ? 700 : 400} ${size}px ${font}, sans-serif`
    c.fillStyle = colour; c.textAlign = align; c.textBaseline = 'alphabetic'
    c.fillText(s, x, y)
    return c.measureText(s).width
  }
  line(x0, y0, x1, y1, colour, width = 1, dash = []) {
    const c = this.ix
    c.beginPath(); c.setLineDash(dash); c.moveTo(x0, y0); c.lineTo(x1, y1)
    c.strokeStyle = colour; c.lineWidth = width; c.stroke(); c.setLineDash([])
  }
  /** A name with its own ground, so that it never fights with a line. */
  label(s, x, y, { colour = css(ink), size = 12.5, align = 'left', gap = 6 } = {}) {
    const c = this.ix, { x0, x1 } = this.g
    c.font = `700 ${size}px B612, sans-serif`
    const w = c.measureText(s).width
    let left = align === 'right' ? x - w - gap : align === 'center' ? x - w / 2 : x + gap
    left = Math.max(x0 + 4, Math.min(x1 - w - 4, left))
    c.fillStyle = css(well, .88); c.fillRect(left - 5, y - size - 1, w + 10, size + 7)
    this.text(s, left, y, { bold: true, size, colour })
    return { left: left - 5, right: left + w + 5 }
  }
  trace(values, end, colour, width, dash = [], start = 0) {
    const c = this.ix, { x0, y0, W, H } = this.g
    c.save(); c.beginPath(); c.rect(x0 - 4, y0, W + 8, H + 4); c.clip()
    c.beginPath(); c.lineJoin = 'round'; c.setLineDash(dash)
    for (let t = start; t <= end; t++) t > start ? c.lineTo(this.x(t), this.y(values[t])) : c.moveTo(this.x(t), this.y(values[t]))
    c.strokeStyle = colour; c.lineWidth = width; c.stroke(); c.restore(); c.setLineDash([])
  }
  dot(x, y, colour, r = 5.5) {
    const c = this.ix
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = colour; c.fill()
  }

  drawInk() {
    const c = this.ix, { w, h, dpr } = this.g
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h)
    if (this.mode === 'proof') return
    this.drawScales()
    if (this.set) this.drawSet()
    else if (this.shown) {
      this.drawFalls()
      if (this.head < 1 || this.wipe < 1) {
        const x = this.g.x0 + Math.min(this.head, this.wipe) * this.g.W
        this.line(x, this.g.y0 - 6, x, this.g.zero + this.g.under, css(ink, .85), 1.2)
      }
    } else if (this.average) this.drawAverage()
    if (!this.set && !this.empty) this.drawGauge()
    if (this.empty) { const { x0, x1, y0, zero, small } = this.g; this.text('Your twelve months will be drawn here', (x0 + x1) / 2, (y0 + zero) / 2, { align: 'center', size: small ? 13 : 15.5, colour: css(ink, .62) }) }
    if (!this.set && this.shown && this.head >= 1) this.drawLegend()
    if (this.hover !== null) this.drawHover()
    if (this.waiting != null) {
      const { x0, x1, y0, zero, small } = this.g, x = (x0 + x1) / 2, y = (y0 + zero) / 2, half = small ? 120 : 200
      this.text(small ? 'Bringing the sales of real businesses' : 'Bringing the sales that real businesses lived, to build the years with them', x, y - 14, { align: 'center', size: small ? 12.5 : 15.5 })
      c.fillStyle = css(ink, .16); c.fillRect(x - half, y, half * 2, 5); c.fillStyle = css(ink, .85); c.fillRect(x - half, y, half * 2 * this.waiting, 5)
      this.text('1 MB, only the first time', x, y + 27, { align: 'center', size: small ? 12 : 13.5, colour: css(ink, .7) })
    }
  }

  drawScales() {
    const { x0, x1, y0, zero, under, small } = this.g
    this.text((small ? `Cash and unused ${credit()}, less the bills waiting` : `Money it can still use: cash and unused ${credit()}, less the bills waiting to be paid`) + (this.empty ? '' : unitNote()), small ? 10 : x0, small ? 15 : 24, { size: small ? 11 : 12.5 })
    const lead = this.scale / 10 ** Math.floor(Math.log10(this.scale)), parts = lead === 1 || lead === 5 ? 5 : lead === 1.5 || lead === 3 || lead === 6 ? 3 : 4
    for (let k = 0; k <= parts * 4; k++) {
      const v = this.scale * k / parts / 4, y = Math.round(this.y(v)) + .5, big = k % 4 === 0
      this.line(x0 - (big ? 9 : 5), y, x0 - 1, y, css(ink, big ? .7 : .35))
      if (big && k) this.line(x0, y, x1, y, css(ink, .13))
      if (big && !this.empty) this.text(k ? short(v) : short(0), x0 - (small ? 10 : 14), y + 4, { align: 'right', size: small ? 10.5 : 12 })
    }
    const bar = zero + under + (small ? 4 : 10), thick = small ? 4 : 6
    monthBands().forEach(({ month, from, to }, i) => {
      const a = this.x(from), b = to > LAST ? x1 : this.x(to)
      this.ix.fillStyle = css(ink, month % 2 ? .22 : .75); this.ix.fillRect(a, bar, b - a, thick)
      if (i) this.line(Math.round(a) + .5, y0, Math.round(a) + .5, bar, css(ink, .07))
      if (b - a < (small ? 10 : 26)) return
      const hot = this.worstMonth === month && !this.set && this.head >= 1 && this.shown
      this.text(small ? MONTHS[month][0] : MONTHS[month].slice(0, 3), (a + b) / 2, bar + thick + (small ? 13 : 17), { align: 'center', size: small ? 11 : 12, bold: hot, colour: hot ? css(danger) : css(ink, .82) })
    })
    // the same scale goes on under zero when there is a hole
    if (this.set?.hole && !small) {
      let step = this.scale / parts
      while (this.y0(step) > zero + under - 24 && this.y0(step) - zero > 30) step /= 2
      for (let k = 1; this.y0(step * k) < zero + under - 8; k++) { const y = Math.round(this.y0(step * k)) + .5; this.line(x0 - 9, y, x0 - 1, y, css(danger, .8)); this.line(x0, y, x1, y, css(danger, .16)); this.text('−' + short(step * k), x0 - 14, y + 4, { align: 'right', colour: css(danger) }) }
    }
    this.line(x0 - 9, zero + .5, x1, zero + .5, css(ink, .9), 1.2)
  }
  /** A hole so small for the scale of the chart that its words go under it, in two rows. */
  shallow(hole) { return this.y0(hole.deepest) - this.g.zero < (this.g.small ? 7 : 16) }
  /** Where an amount that is missing falls, under the zero line. */
  y0(v) { return this.g.zero + v / this.scale * this.g.H }

  drawAverage() {
    const { zero, x0, small } = this.g, a = this.average, end = a.ran_out ?? LAST, upto = Math.floor(this.play * end)
    this.trace(a.money, upto, a.ran_out === null ? css(ink) : css(danger), 2.2)
    if (this.play < 1) return
    if (a.ran_out !== null) {
      this.dot(this.x(end), zero, css(danger))
      this.label('If nothing changes: ' + date(end), this.x(end), zero + (small ? 18 : 24), { colour: css(danger), align: end > 200 ? 'right' : 'left' })
      return
    }
    const t = small ? 95 : 70
    let high = 0
    for (let k = t - 40; k <= t + 40; k++) high = Math.max(high, a.money[k])
    this.label('One normal year', this.x(t), this.y(high) - (small ? 10 : 15), { align: 'center', size: small ? 12 : 13.5 })
    // what will happen here when the button is pressed
    const calm_ = Math.min(...a.money.slice(150, 330)), room = this.y(calm_) + 34
    if (!small && zero - room > 110) { const middle = (room + zero) / 2; this.ix.fillStyle = css(well); this.ix.fillRect(this.x(182) - 236, middle - 26, 472, 52); this.text('10,000 more lines will be drawn here:', this.x(182), (room + zero) / 2 - 6, { align: 'center', size: 15.5, colour: css(ink, .62) }); this.text('the same company, with other sales and other bad luck in each one', this.x(182), (room + zero) / 2 + 17, { align: 'center', size: 13.5, colour: css(ink, .62) }) }
    this.text(small ? 'Ten days at zero without paying: it runs out of cash' : 'At zero it cannot pay. Ten days in a row like that: it runs out of cash', x0 + 6, zero + (small ? 15 : 19), { size: small ? 11 : 12.5 })
  }

  drawFalls() {
    const { x0, zero, under, small, W } = this.g, c = this.ix, until = Math.floor(this.head * LAST), width = Math.max(1.6, W / 365 * 1.9)
    const top = Math.max(1, ...this.falls), unit = under / top
    const now = this.ends
    if (now !== this.falls) {
      c.fillStyle = css(danger, .28)
      for (let t = 0; t < 365; t++) if (this.falls[t]) c.fillRect(this.x(t) - width / 2, zero + 1, width, this.falls[t] * unit)
    }
    c.fillStyle = css(danger)
    for (let t = 0; t <= until; t++) if (now[t]) c.fillRect(this.x(t) - width / 2, zero + 1, width, Math.max(1, now[t] * unit))
    if (this.head < 1) return
    const total = this.falls.reduce((a, n) => a + n, 0)
    if (total === 0) return
    if (small) { this.label(now !== this.falls ? 'Years that run out, day by day, now and before' : 'Years that run out, day by day', x0, zero + under - 2, { colour: css(danger), size: 11 }); return }
    const title = now !== this.falls ? 'Years that run out, day by day. Faded: before' : 'Years that run out, day by day'
    c.font = '700 12.5px B612, sans-serif'
    const reach = Math.min(LAST, Math.ceil((c.measureText(title).width + 14) / W * LAST))
    this.label(title, x0, zero + under - 1, { colour: css(danger) })
    const day = this.falls.indexOf(top)
    if (now === this.falls && top > this.lived / 400) {
      const words = `${date(day)}: ${count(top)} of ${count(this.lived)}`, right = this.x(day) + 200 < this.g.x1
      if (day > reach + 6) this.label(words, this.x(day) + (right ? 3 : -3), zero + under - 1, { align: right ? 'left' : 'right' })
    }
  }

  drawGauge() {
    const { x1, y0, zero, small, H, w } = this.g, c = this.ix
    if (small && !this.shown) return                         // an empty tube says nothing on a phone
    const gx = x1 + (small ? 10 : 24), gw = small ? 8 : 12, y = v => zero - v / 100 * H
    const was = !this.shown ? null : this.stillGoing(this.head < 1 ? Math.floor(this.head * LAST) : LAST)
    const now = was !== null && this.head >= 1 ? 100 * this.standing() / Math.max(1, this.lived) : was, reading = now
    for (let i = 0; i <= 100; i += small ? 5 : 2) {
      const big = i % 20 === 0, at = Math.round(y(i)) + .5
      this.line(gx + gw + 3, at, gx + gw + (big ? 11 : 7), at, css(ink, big ? .75 : .35))
      if (big && (!small || i % 100 === 0) && (reading === null || Math.abs(at - y(reading)) > (small ? 18 : 20))) this.text(String(i), gx + gw + (small ? 13 : 16), at + 4, { size: small ? 10.5 : 12 })
    }
    c.strokeStyle = css(ink, .45); c.lineWidth = 1; c.strokeRect(gx + .5, y0 + .5, gw - 1, H)
    if (small) ['of 100', 'years'].forEach((s, i) => this.text(s, w - 4, zero + 15 + i * 13, { align: 'right', size: 10.5 }))
    else ['Of 100 years,', 'not out', 'of cash'].forEach((s, i) => this.text(s, w - 12, zero + 20 + i * 17, { align: 'right', size: 12.5 }))
    if (!this.shown) return
    c.fillStyle = css(ink, now > was ? .55 : 1); c.fillRect(gx, y(Math.min(was, now)), gw, zero - y(Math.min(was, now)))
    if (now > was) { c.fillStyle = css(back); c.fillRect(gx, y(now), gw, y(was) - y(now)) }
    c.fillStyle = css(danger, .85); c.fillRect(gx, y0, gw, Math.max(0, y(now) - y0 - 1.5))
    const colour = now > was ? css(back) : css(ink), at = y(now)
    c.fillStyle = colour; c.beginPath(); c.moveTo(gx + gw + 2, at); c.lineTo(gx + gw + 13, at - 6); c.lineTo(gx + gw + 13, at + 6); c.fill()
    this.text(String(this.head >= 1 && this.wipe >= 1 && this.said != null ? (this.mode === 'protect' || !this.planFalls ? this.said : ofHundred(now, 100)) : ofHundred(now, 100)), gx + gw + (small ? 15 : 18), at + (small ? 7 : 10), { font: 'Dial', bold: true, size: small ? 20 : 30, colour })
  }

  /** One year with its blows: the breaking set with what each blow does alone, or a single year of the ten thousand. */
  drawSet() {
    const { y0, zero, small, x1 } = this.g, s = this.set, day = Math.floor(this.play * LAST), done = this.play >= 1
    // green is only for a year in which everything is paid and something is left. One that misses payments, or ends with the credit used up, has the colour of what it is
    const safe = s.ran_out === null, good = !s.outcome || s.outcome === 'gets-through', colour = s.hole?.bridge || (safe && good) ? css(back) : safe ? css(ink) : css(danger), size = small ? 11 : 13
    const styles = [[2, 4], [9, 5], [16, 4, 2, 4]]
    s.only.forEach((o, i) => this.trace(o.money, day, css(ink, .92), 1.6, styles[i]))
    if (s.hole) this.drawHole(s, day)
    const end = Math.min(day, safe ? LAST : s.ran_out), again = s.hole?.recovers ?? null
    this.trace(s.money, end, colour, 3.2)
    // it goes on after the hole, in another colour: what comes back is not what ended
    if (again !== null && day > again) this.trace(s.money, day, css(ink), 3.2, [], again)
    // on a phone the buttons lie over the chart: a name that would fall under them goes below
    const x_ = b => this.x(b.day) + this.ix.measureText(b.label).width + 12; this.ix.font = `700 ${size}px B612, sans-serif`
    const down = small && s.blows.some(b => this.x(b.day) < x1 && x_(b) > x1 - 88) ? (s.fill ? 88 : 48) : 0
    let row = 0, free = -1
    this.under = down ? y0 + 9 + down + (s.blows.length - 1) * 19 + 17 : 0      // and the names of the other lines begin after them
    for (const b of s.blows) {
      if (day < b.day) continue
      const x = this.x(b.day)
      const align = x > x1 - 150 ? 'right' : 'left'; this.ix.font = `700 ${size}px B612, sans-serif`
      if ((align === 'right' ? x - this.ix.measureText(b.label).width - 11 : x) < free) row++; else row = 0      // one that is written towards the left can also reach the one before
      const y = y0 + 9 + down + row * (small ? 19 : 23)
      this.line(x, row ? y - 6 : y0 - 4, x, zero, css(ink, .7))
      free = Math.max(free, this.label(b.label, x, y, { size, align }).right)
    }
    const x = this.x(end), y = !safe && day >= s.ran_out ? zero : Math.max(y0, this.y(s.money[end]))      // a year that goes over the scale keeps its dot at its edge
    if (!small) this.drawMarks(s, day)
    this.dot(x, y, colour)
    if (!safe && day >= s.ran_out && !s.hole?.bridge) {
      const words = (s.rule ? (small ? 'Ten days: ' : 'Ten days in a row without money: ') : small ? 'Out of cash: ' : 'Runs out of cash, ') + date(s.ran_out), size_ = small ? 11 : s.rule ? 12.5 : 14
      this.ix.font = `700 ${size_}px B612, sans-serif`
      const fits = x + this.ix.measureText(words).width + 14 < x1
      // written towards the left, it starts where the line has come down no lower than the words: they do not cover its last stretch
      let from = x
      if (s.hole && !fits) { let d = end; const top = zero - (small ? 8 : 12) - size_ - 8; while (d > 0 && this.y(s.money[d]) > top) d--; if (x - this.x(d) < (small ? 40 : 120)) from = this.x(d) }
      this.label(words, from, s.hole && !(fits && this.shallow(s.hole)) ? zero - (small ? 8 : 12) : zero + (small ? 20 : 26), { colour, size: size_, align: s.hole ? (fits ? 'left' : 'right') : x > (this.g.x0 + x1) / 2 ? 'right' : 'left', gap: 10 })
    }
    if (safe && done && s.note) this.label(s.note, s.outcome === 'delays' ? x1 - 6 : this.x(s.lowest_day), this.y(s.money[s.lowest_day]) + (small ? 22 : 28), { colour: good ? colour : css(danger), size, align: s.outcome === 'delays' ? 'right' : 'center' })
    if (done && s.only.length) this.drawNames(s, styles)
  }
  /** What is missing, under the zero line and on the same scale. One shape: the worst day of each month, joined. The days without cash, one by one, are the
   *  strip along the zero line: between two paydays there can be money for a while. */
  drawHole({ hole }, day) {
    if (day < hole.from) return
    const { zero, under, small, x0, x1 } = this.g, c = this.ix, over = hole.recovers === null, { missing } = hole, floor = zero + under - 2, deep = v => Math.min(floor, this.y0(v)), end = Math.min(day, LAST)
    const colour = hole.bridge ? back : danger, runs = []
    for (let t = hole.from; t <= LAST; t++) {
      if (!(missing[t] > 0)) continue
      const run = { from: t, day: t, worst: 0 }
      for (; t <= LAST && missing[t] > 0; t++) if (missing[t] > run.worst) { run.worst = missing[t]; run.day = t }
      run.to = t - 1; runs.push(run)
    }
    if (!runs.length) return
    const last = runs.at(-1), edge = [[hole.from, 0], [runs[0].day, runs[0].worst], ...runs.slice(1).map(r => [r.day, r.worst]), ...(over ? [[LAST, Math.max(last.worst * .999, missing[LAST])], [LAST, 0]] : [[last.to + 1, 0]])]
    c.save(); c.beginPath(); c.rect(x0, zero, this.x(end) - x0, under + 12); c.clip()
    c.beginPath(); edge.forEach(([d, v], i) => (i ? c.lineTo(this.x(d), deep(v)) : c.moveTo(this.x(d), deep(v)))); c.closePath()
    c.fillStyle = css(colour, over ? .55 : .38); c.fill(); c.strokeStyle = css(colour); c.lineWidth = 1.6; c.lineJoin = 'round'; c.stroke()
    c.fillStyle = css(colour); for (const r of runs) c.fillRect(this.x(r.from), zero, Math.max(1.5, this.x(r.to + 1) - this.x(r.from)), small ? 3 : 5)
    c.restore()
    if (end < hole.deepest_day) return
    const x = this.x(hole.deepest_day), words = hole.bridge ? `${about(hole.bridge.amount)}, ${small ? '' : 'from '}${tidy(hole.bridge.from_date)} to ${tidy(hole.bridge.to_date)}` : small ? `${about(hole.deepest)} missing` : over ? `${about(hole.deepest)} missing, and it does not recover` : `${about(hole.deepest)} missing at worst. From ${tidy(hole.from_date)} to ${tidy(hole.recovers_date)}, ${days(hole.days)} under zero`
    c.font = `700 ${small ? 11 : 13}px B612, sans-serif`
    const wide = c.measureText(words).width, right = x + wide + 24 > x1
    if (this.shallow(hole) && this.x(hole.from) + wide + 10 < x1) { this.text(words, this.x(hole.from) + 10, zero + (small ? 35 : 48), { size: small ? 11 : 13, bold: true }); return }
    if (!small) {
      // beside the shape, at the height of its deepest point: to the left of the way down or, if there is no room, to the right of the way up
      const y = Math.min(floor - 8, deep(hole.deepest)), at = d => { const i = edge.findIndex(([e]) => e >= d); if (i <= 0) return i ? 0 : edge[0][1]; const [a, v] = edge[i - 1], [b, w] = edge[i]; return b > a ? v + (w - v) * (d - a) / (b - a) : w }, clear = d => deep(at(d)) < y - 19
      let before = hole.deepest_day, after = hole.deepest_day
      while (before > hole.from && !clear(before)) before--
      while (after < last.to + 1 && !clear(after)) after++
      const names = zero + 27 + Math.max(0, (this.set.marks?.length ?? 0) - 1) * 20, left = this.x(before) - 12
      if (clear(before) && left - wide > (y - 14 > names ? x0 + 6 : this.x(hole.from) + 8)) { this.text(words, left, y, { align: 'right', size: 13, bold: true }); return }
      if (!over && clear(after) && this.x(after) + 12 + wide < x1) { this.text(words, this.x(after) + 12, y, { size: 13, bold: true }); return }
    }
    let low = Math.min(floor - 6, deep(hole.deepest) - (right ? 10 : -4))
    if (small && this.shallow(hole)) low = Math.max(low, zero + 35)      // the day on which cash runs out is written just under the line
    const start = right ? x - wide - 12 : x + 12, below = zero + 27 + Math.max(0, (this.set.marks?.length ?? 0) - 1) * 20, own = this.x(hole.from) + 10
    // the names of the days end where the hole starts: there the words go inside the shape, shorter if they have to
    if (!small && start < own && low - 14 < below) {
      const less = `${about(hole.deepest)} missing`, room = x1 - own - 8, fit = wide < room ? words : c.measureText(less).width < room ? less : ''
      if (fit) { this.label(fit, own, low, { size: 13, gap: 0 }); return }
      this.label(words, x, Math.min(floor - 6, below + 16), { size: 13, align: 'right', gap: 12 }); return
    }
    this.label(words, x, low, { size: small ? 11 : 13, align: right ? 'right' : 'left', gap: 12 })
  }
  /** Three colours, three words. */
  drawLegend() {
    const { x1, y0, small } = this.g, plan = this.mode === 'protect' && this.planFalls
    const words = (plan ? [[this.wholes.has(this.plan) ? 'gets through either way' : 'got through without it', 'either way', ink], ['saved by the plan', 'saved', back], ['still runs out', 'runs out', danger]] : [['a year that gets through', 'gets through', ink], ['its last weeks, when it runs out', 'runs out', danger]]).map(([long, brief, c]) => [small ? brief : long, css(c)])
    const c = this.ix, size = small ? 10.5 : 12, gap = small ? 9 : 16
    c.font = `400 ${size}px B612, sans-serif`
    let x = x1 - 8 - words.reduce((a, [w]) => a + c.measureText(w).width + 14 + gap, -gap), y = y0 + (small ? 9 : 12)
    c.fillStyle = css(well, .8); c.fillRect(x - 6, y - size - 2, x1 - 2 - x, size + 9)
    if (!plan && this.mode === 'result' && this.above) { const said = `${count(this.above)} ${small ? 'go higher' : this.above === 1 ? 'year goes higher than this' : 'years go higher than this'}`; this.label(said, this.g.x0 + 6, y, { size, gap: 0 }) }
    for (const [word, colour] of words) { this.line(x, y - 4, x + 9, y - 4, colour, 3); this.text(word, x + 14, y, { size, colour: css(ink, .9) }); x += c.measureText(word).width + 14 + gap }
  }
  /** On the way down: when costs are cut, when the credit starts to be used and when it ends. */
  drawMarks(s, day) {
    if (s.hole) { this.drawMarksBelow(s, day); return }
    const { x0, x1, y0, zero } = this.g, c = this.ix, taken = [], lines = [s.money, ...s.only.map(o => o.money)]
    for (const m of s.marks ?? []) {
      if (day < m.day || (s.ran_out !== null && m.day >= s.ran_out)) continue
      const x = this.x(m.day), y = this.y(s.money[m.day])
      c.font = '400 12px B612, sans-serif'
      const w = c.measureText(m.text).width, places = [[x + 10, y - 14], [x - w - 10, y + 26], [x - w - 10, y - 14], [x + 10, y - 34], [x - w - 10, y + 4], [x + 10, y - 54], [x - w - 10, y - 34], [x + 10, y - 80]]
      const free = ([a, b]) => a > x0 + 4 && a + w < x1 - 4 && b > y0 + 52 && b < zero - 6 && !taken.some(t => a < t[2] && a + w > t[0] && b - 13 < t[3] && b + 5 > t[1])
      const crossed = ([a, b]) => { let n = 0; for (let t = 0; t < 365; t += 3) if (this.x(t) > a - 4 && this.x(t) < a + w + 4) for (const l of lines) { const at = this.y(l[t]); if (at > b - 14 && at < b + 6) n++ } return n }
      const spot = places.filter(free).map(p => [crossed(p), p]).sort((p, q) => p[0] - q[0])[0]?.[1]
      this.dot(x, y, css(ink), 3)
      if (!spot) continue
      taken.push([spot[0] - 4, spot[1] - 13, spot[0] + w + 4, spot[1] + 5])
      if (Math.abs(spot[1] - y) > 24) this.line(x, y - 4, spot[0] > x ? spot[0] - 2 : spot[0] + w + 2, spot[1] + 2, css(ink, .5))
      c.fillStyle = css(well, .8); c.fillRect(spot[0] - 4, spot[1] - 12, w + 8, 17)
      this.text(m.text, spot[0], spot[1], { size: 12 })
    }
  }
  /** With a hole the place to the left of it, under the zero line, is always free: there go the names, one under the other, each one at the foot of its own thread. */
  drawMarksBelow(s, day) {
    const { x0, zero, under } = this.g, c = this.ix, rows = Math.floor((under - 6) / 20)
    const marks = (s.marks ?? []).filter(m => day >= m.day && m.day < s.ran_out && this.x(m.day) < this.x(s.hole.from) + 2).sort((a, b) => a.day - b.day).slice(-rows)
    marks.forEach((m, i) => {
      c.font = m.first ? '700 13.5px B612, sans-serif' : '400 12.5px B612, sans-serif'
      const x = this.x(m.day), y = zero + 21 + i * 20, w = c.measureText(m.text).width, left = Math.max(x0 + 6, x - w - 7)
      this.line(x, this.y(s.money[m.day]), x, y - 4, css(ink, .55)); this.dot(x, this.y(s.money[m.day]), css(ink), 3.5)
      c.fillStyle = css(well, .9); c.fillRect(left - 3, y - 12, w + 6, 17)
      if (left + w < x) this.line(left + w + 3, y - 4, x, y - 4, css(ink, .55))
      this.text(m.text, left, y, { size: m.first ? 13.5 : 12.5, bold: m.first, colour: m.first ? css(danger) : undefined })
    })
  }
  /** At the end of each line, what it is. The names push each other apart and never leave the chart. */
  drawNames(s, styles) {
    const { x1, y0, zero, small, w } = this.g
    if (small) {                                             // on a phone the names lie on the lines, at their end
      const ends = s.only.map(o => ({ at: this.y(o.money[LAST]) - 6, name: 'only ' + lower(o.names.slice(1).join(' ')) })).sort((a, b) => a.at - b.at)
      ends.forEach((e, i) => { e.at = Math.max(y0 + 60, i ? Math.max(e.at, ends[i - 1].at + 17) : e.at) })
      let roof = s.ran_out === null ? Infinity : zero - 26       // the day on which cash runs out is written over the line
      let top = this.under ?? 0
      for (const e of ends) { e.at = Math.max(e.at, top); top = top && e.at + 17 }
      for (const e of ends.toReversed()) { e.at = Math.min(e.at, roof); roof = e.at - 17; this.label(e.name, x1, e.at, { size: 10.5, align: 'right' }) }
      return
    }
    const names = s.only.map((o, i) => ({ y: this.y(o.money[LAST]), lines: o.names, dash: styles[i], colour: css(ink) }))
    if (s.ran_out === null) names.push({ y: this.y(s.money[LAST]), lines: s.names, dash: [], colour: !s.outcome || s.outcome === 'gets-through' ? css(back) : css(ink) })
    names.sort((a, b) => a.y - b.y)
    const tall = n => n.lines.length * 16 + 12
    names.forEach((n, i) => { n.at = Math.max(y0 + 14, n.y - 4, i ? names[i - 1].at + tall(names[i - 1]) : 0) })
    let floor = zero + 40
    for (const n of names.toReversed()) { n.at = Math.min(n.at, floor - tall(n) + 12); floor = n.at - 2 }
    for (const n of names) {
      this.line(x1 + 2, Math.max(y0, n.y), x1 + 10, n.at - 4, n.colour, 1.2)
      this.line(x1 + 10, n.at - 4, x1 + 38, n.at - 4, n.colour, n.dash.length ? 1.6 : 3, n.dash)
      n.lines.forEach((line, k) => this.text(line, x1 + (k ? 12 : 44), n.at + k * 16, { size: 12, bold: k === 0, colour: n.colour }))
    }
    this.ix.clearRect(w, 0, 1, 1)
  }

  drawHover() {
    const { y0, zero, under, x0, x1 } = this.g, day = this.hover, x = this.x(day), align = x > (x0 + x1) / 2 ? 'right' : 'left'
    if (this.set) {
      if (this.play < 1) return
      const { hole, ran_out } = this.set, short = (ran_out !== null || hole) && day >= (hole?.from ?? ran_out) && !(hole?.recovers != null && day >= hole.recovers)
      this.line(x, y0, x, zero, css(ink, .8))
      if (!short) this.dot(x, this.y(this.set.money[day]), css(ink), 3.5)
      this.label(`${date(day)}: ${short ? 'without cash' : money(this.set.money[day]) + ' left'}`, x, zero - 12, { align })
    } else if (this.shown && this.head >= 1) {
      const falls = this.planFalls && this.mode === 'protect' ? this.planFalls : this.falls
      this.line(x, y0, x, zero + under, css(ink, .8))
      this.label(`${date(day)}: ${ofHundred(this.stillGoing(day, falls), 100)} of 100 not out of cash`, x, y0 + 38, { align })
    } else if (this.average && !this.shown) {
      const end = this.average.ran_out ?? LAST
      this.line(x, y0, x, zero, css(ink, .8))
      this.dot(x, this.y(this.average.money[Math.min(day, end)]), css(ink), 3.5)
      this.label(`${date(day)}: ${day <= end ? money(this.average.money[day]) + ' left' : 'out of cash'}`, x, y0 + 14, { align })
    }
  }

  /** The same thing in words, for who cannot see it. */
  describe() {
    if (this.set) return this.set.text
    if (this.shown && this.head >= 1) return `${count(this.lived)} simulated years. ${this.said ?? ofHundred(this.stillGoing(LAST), 100)} of 100 get through the whole year${this.planFalls && this.mode === 'protect' ? ' with the plan' : ''}.`
    if (this.average) return this.average.text + ` Money left at the start: ${money(this.average.money[0])}.`
    return plural(0, 'year')
  }
}
