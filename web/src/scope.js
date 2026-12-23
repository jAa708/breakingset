// The instrument: one chart that never leaves the screen. Two canvases, one for the light of ten thousand years and one for
// everything with an edge: scales, months, single years, names. It only draws; what it shows is decided in main.js.

import { Cloud, paint } from './raster.js'
import { MONTHS, about, calm, count, date, lower, monthBands, money, narrow, plural, short, unitNote } from './format.js'
import { ofHundred } from './dials.js'

export const COLOURS = { well: [10, 36, 40], ink: [244, 236, 218], danger: [255, 98, 66], back: [63, 216, 207] }
const LAST = 364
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
    if (!w || !h) return false
    const small = narrow() && w < 600, low = h < 300, dpr = Math.min(2, devicePixelRatio || 1)
    const old = this.g
    const g = this.g = {
      w, h, small, dpr,
      x0: small ? 46 : 64, x1: w - (small ? 52 : 126),
      y0: small ? 24 : 40, zero: h - (small ? (low ? 58 : 78) : low ? 84 : 118),
      under: small ? (low ? 30 : 46) : low ? 42 : 70
    }
    g.W = g.x1 - g.x0; g.H = g.zero - g.y0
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
  begin() {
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
  fixTop({ money: values, ran_out, count: n }, points) {
    const highest = []
    for (let y = 0; y < n; y++) {
      if (ran_out[y] < 0 && n > 200) continue
      let most = 0
      for (let i = y * points; i < (y + 1) * points; i++) if (values[i] > most) most = values[i]
      highest.push(most)
    }
    highest.sort((a, b) => a - b)
    const opening = this.average ? this.average.money[0] : values[0]
    const wanted = Math.max(opening * 1.6, highest.length > 5 ? highest[Math.floor(highest.length * .84)] * 1.12 : opening * 2.2)
    if (wanted > this.top || wanted < this.top * .62) this.top = roundTop(wanted)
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
    this.planFalls = null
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
    if (!this.set) this.drawGauge()
    if (!this.set && this.shown && this.head >= 1) this.drawLegend()
    if (this.hover !== null) this.drawHover()
  }

  drawScales() {
    const { x0, x1, y0, zero, under, small } = this.g
    this.text((small ? 'Cash and credit left, less the bills building up' : 'Money left: cash and unused credit, less the bills of the month as they build up') + unitNote(), small ? 10 : x0, small ? 15 : 24, { size: small ? 11 : 12.5 })
    const lead = this.scale / 10 ** Math.floor(Math.log10(this.scale)), parts = lead === 1 || lead === 5 ? 5 : lead === 1.5 || lead === 3 || lead === 6 ? 3 : 4
    for (let k = 0; k <= parts * 4; k++) {
      const v = this.scale * k / parts / 4, y = Math.round(this.y(v)) + .5, big = k % 4 === 0
      this.line(x0 - (big ? 9 : 5), y, x0 - 1, y, css(ink, big ? .7 : .35))
      if (big && k) this.line(x0, y, x1, y, css(ink, .13))
      if (big) this.text(k ? short(v) : short(0), x0 - (small ? 10 : 14), y + 4, { align: 'right', size: small ? 10.5 : 12 })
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
    this.line(x0 - 9, zero + .5, x1, zero + .5, css(ink, .9), 1.2)
  }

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
    const now = was !== null && this.head >= 1 ? this.stillGoing(LAST, this.ends) : was, reading = now
    for (let i = 0; i <= 100; i += small ? 5 : 2) {
      const big = i % 20 === 0, at = Math.round(y(i)) + .5
      this.line(gx + gw + 3, at, gx + gw + (big ? 11 : 7), at, css(ink, big ? .75 : .35))
      if (big && (!small || i % 100 === 0) && (reading === null || Math.abs(at - y(reading)) > (small ? 18 : 20))) this.text(String(i), gx + gw + (small ? 13 : 16), at + 4, { size: small ? 10.5 : 12 })
    }
    c.strokeStyle = css(ink, .45); c.lineWidth = 1; c.strokeRect(gx + .5, y0 + .5, gw - 1, H)
    if (small) ['of 100', 'years'].forEach((s, i) => this.text(s, w - 4, zero + 15 + i * 13, { align: 'right', size: 10.5 }))
    else ['Of 100 years,', 'still paying', 'its bills'].forEach((s, i) => this.text(s, w - 12, zero + 20 + i * 17, { align: 'right', size: 12.5 }))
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
    const safe = s.ran_out === null, colour = safe || s.hole?.bridge ? css(back) : css(danger), size = small ? 11 : 13
    const styles = [[2, 4], [9, 5], [16, 4, 2, 4]]
    s.only.forEach((o, i) => this.trace(o.money, day, css(ink, .92), 1.6, styles[i]))
    if (s.hole) this.drawHole(s, day)
    const end = Math.min(day, safe ? LAST : s.ran_out), again = s.hole?.recovers ?? null
    this.trace(s.money, end, colour, 3.2)
    // it goes on after the hole, in another colour: what comes back is not what ended
    if (again !== null && day > again) this.trace(s.money, day, css(ink), 3.2, [], again)
    let row = 0, free = -1
    for (const b of s.blows) {
      if (day < b.day) continue
      const x = this.x(b.day)
      if (x < free) row++; else row = 0
      const y = y0 + 9 + row * (small ? 19 : 23)
      this.line(x, row ? y - 6 : y0 - 4, x, zero, css(ink, .7))
      free = Math.max(free, this.label(b.label, x, y, { size, align: x > x1 - 150 ? 'right' : 'left' }).right)
    }
    const x = this.x(end), y = !safe && day >= s.ran_out ? zero : this.y(s.money[end])
    if (!small) this.drawMarks(s, day)
    this.dot(x, y, colour)
    if (!safe && day >= s.ran_out && !s.hole?.bridge) this.label((small ? 'Out of cash: ' : 'Runs out of cash, ') + date(s.ran_out), x, s.hole ? zero - (small ? 8 : 10) : zero + (small ? 20 : 26), { colour, size: small ? 11 : 14, align: x > (this.g.x0 + x1) / 2 ? 'right' : 'left' })
    if (safe && done && s.note) this.label(s.note, this.x(s.lowest_day), this.y(s.money[s.lowest_day]) + (small ? 22 : 28), { colour, size, align: 'center' })
    if (done && s.only.length) this.drawNames(s, styles)
  }
  /** What is missing, under the zero line and on the same scale: how deep on each day, how long, and whether it ends. */
  drawHole({ hole }, day) {
    if (day < hole.from) return
    const { zero, under, small, H, x1 } = this.g, c = this.ix, over = hole.recovers === null, room = under + (small ? 0 : 6), { missing } = hole
    const deep = t => Math.min(room, Math.max(3, missing[t] / this.scale * H))
    const paint_ = hole.bridge ? back : danger
    c.fillStyle = css(paint_, hole.bridge ? .45 : over ? .62 : .34); c.strokeStyle = css(paint_); c.lineWidth = 1.2
    for (let t = hole.from; t <= day && t <= LAST; t++) {
      if (!(missing[t] > 0)) continue
      const from = t
      while (t < Math.min(day, LAST) && missing[t + 1] > 0) t++
      c.beginPath(); c.moveTo(this.x(from), zero)
      for (let d = from; d <= t; d++) c.lineTo(this.x(d), zero + deep(d))
      c.lineTo(this.x(t), zero); c.fill(); c.stroke()
    }
    if (day < hole.deepest_day) return
    const right = this.x(hole.deepest_day) > (this.g.x0 + x1) / 2, words = hole.bridge ? `${about(hole.bridge.amount)}, ${small ? '' : 'from '}${hole.bridge.from_date} to ${hole.bridge.to_date}` : small ? `${about(hole.deepest)} missing` : `${about(hole.deepest)} missing${over ? ', and it does not recover' : `: ${plural(hole.days, 'day')} short, then it recovers`}`
    this.label(words, this.x(hole.deepest_day), zero + room - (small ? 3 : 8), { size: small ? 11 : 12.5, align: right ? 'right' : 'left', gap: 10 })
  }
  /** Three colours, three words. */
  drawLegend() {
    const { x1, y0, small } = this.g, plan = this.mode === 'protect' && this.planFalls
    const words = (plan ? [[this.wholes.has(this.plan) ? 'gets through either way' : 'got through without it', 'either way', ink], ['saved by the plan', 'saved', back], ['still runs out', 'runs out', danger]] : [['a year that gets through', 'gets through', ink], ['its last weeks, when it runs out', 'runs out', danger]]).map(([long, brief, c]) => [small ? brief : long, css(c)])
    const c = this.ix, size = small ? 10.5 : 12, gap = small ? 9 : 16
    c.font = `400 ${size}px B612, sans-serif`
    let x = x1 - 8 - words.reduce((a, [w]) => a + c.measureText(w).width + 14 + gap, -gap), y = y0 + (small ? 9 : 12)
    c.fillStyle = css(well, .8); c.fillRect(x - 6, y - size - 2, x1 - 2 - x, size + 9)
    for (const [word, colour] of words) { this.line(x, y - 4, x + 9, y - 4, colour, 3); this.text(word, x + 14, y, { size, colour: css(ink, .9) }); x += c.measureText(word).width + 14 + gap }
  }
  /** On the way down: when costs are cut, when the credit starts to be used and when it ends. */
  drawMarks(s, day) {
    const { x0, x1, y0, zero } = this.g, c = this.ix, end = this.x(s.ran_out ?? 0), taken = s.hole && !s.hole.bridge ? [end > (x0 + x1) / 2 ? [end - 190, zero - 28, end, zero] : [end, zero - 28, end + 190, zero]] : [], lines = [s.money, ...s.only.map(o => o.money)]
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
  /** At the end of each line, what it is. The names push each other apart and never leave the chart. */
  drawNames(s, styles) {
    const { x1, y0, zero, small, w } = this.g
    if (small) {                                             // on a phone the names lie on the lines, at their end
      const ends = s.only.map(o => ({ at: this.y(o.money[LAST]) - 6, name: 'only ' + lower(o.names.slice(1).join(' ')) })).sort((a, b) => a.at - b.at)
      ends.forEach((e, i) => { e.at = Math.max(y0 + 60, i ? Math.max(e.at, ends[i - 1].at + 17) : e.at); this.label(e.name, x1, e.at, { size: 10.5, align: 'right' }) })
      return
    }
    const names = s.only.map((o, i) => ({ y: this.y(o.money[LAST]), lines: o.names, dash: styles[i], colour: css(ink) }))
    if (s.ran_out === null) names.push({ y: this.y(s.money[LAST]), lines: s.names, dash: [], colour: css(back) })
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
      const { hole, ran_out } = this.set, short = ran_out !== null && day >= (hole?.from ?? ran_out) && !(hole?.recovers != null && day >= hole.recovers)
      this.line(x, y0, x, zero, css(ink, .8))
      if (!short) this.dot(x, this.y(this.set.money[day]), css(ink), 3.5)
      this.label(`${date(day)}: ${short ? 'without cash' : money(this.set.money[day]) + ' left'}`, x, zero - 12, { align })
    } else if (this.shown && this.head >= 1) {
      const falls = this.planFalls && this.mode === 'protect' ? this.planFalls : this.falls
      this.line(x, y0, x, zero + under, css(ink, .8))
      this.label(`${date(day)}: ${ofHundred(this.stillGoing(day, falls), 100)} of 100 still paying`, x, y0 + 38, { align })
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
