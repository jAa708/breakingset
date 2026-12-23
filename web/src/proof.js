// Step 5: how right is it. The good and the bad results, with the words of CLAIMS.md and the figures of evidence/failures/resultados.md.
import { $, el, rich } from './format.js'

const NS = 'http://www.w3.org/2000/svg'
const svg = (tag, props, text) => { const n = document.createElementNS(NS, tag); for (const k in props) n.setAttribute(k, props[k]); if (text !== undefined) n.textContent = text; return n }

/** Of the listed companies that needed this many blows to run out of cash, the share that went bankrupt within a year. */
const BY_BLOWS = [{ n: 'No blow', value: 4.5, note: '89 of 1,984' }, { n: 'One blow', value: 1.4, note: '14 of 1,010' }, { n: 'Two blows', value: .25, note: '1 of 393' }, { n: 'More than two', value: .14, note: '3 of 2,180' }]
const ORDER = [{ n: 'Months of cash', value: .71 }, { n: 'Altman score', value: .72 }, { n: 'This test', value: .78, us: true }, { n: 'A model trained on', more: 'past bankruptcies', value: .82 }]

export const PROOF_DIAL = { before: ['Checked', 'on'], n: 107, after: ['real', 'bankruptcies'], tone: '' }
export const PROOF_NOTE = () => [
  el('p', {}, 'Among 5,567 yearly accounts of listed companies in the United States. The engine saw only figures that were already public.'),
  el('p', {}, rich('**The more blows a company could take, the fewer went bankrupt.**'))]

export function drawProof() {
  const measure = (name, value, shown, us) => el('div', { class: 'measure', style: us ? { color: 'var(--ink)', fontWeight: '700' } : {} }, el('span', {}, name), el('i', { style: { '--w': value / 7 * 100 + '%' } }), el('b', {}, shown))
  $('p5').replaceChildren(
    el('h2', {}, 'Good news, bad news and what it cannot say'),
    el('p', { class: 'lead' }, 'The settings were fixed with the accounts of 2017 to 2021 and tested once on those of 2022 to 2024.'),
    el('h3', {}, 'Two programs, one answer'),
    el('p', { class: 'small' }, rich('Two programs written separately from the same text agree on **1,500 of 1,500** random companies.')),
    el('h3', {}, 'Sales that really happened', el('em', {}, 'years down more than 30%')),
    el('div', {}, measure('Real businesses', 6.2, '6.2%'), measure('The simulated years', 5.1, '5.1%'), measure('Repeating this year', 0, '0%')),
    el('p', { class: 'small', style: { marginTop: '4px' } }, 'Every simulated year is a stretch that a real business lived: 29,139 bars and restaurants, checked on businesses and years never seen.'),
    el('h3', {}, 'One it caught, one it missed'),
    el('p', { class: 'small' }, rich('**Tattooed Chef**, frozen food: on course to run out with no blow at all; bankrupt 52 days after its accounts were public.')),
    el('p', { class: 'small', style: { marginTop: '4px' } }, rich('**InVivo Therapeutics**, medical implants: it looked safe. Eight days later its decisive trial failed. No account could show it.')),
    el('h3', {}, 'What it cannot do'),
    el('ul', { class: 'limits' }, [
      'It does not predict bankruptcy. Of the companies already on course to run out of cash, 95.5% did not go bankrupt within a year.',
      'Two blows and more than two cannot be told apart: there are too few cases.',
      'It was not checked on small private companies: their accounts are not public.',
      'The random blows did not improve that ranking. They answer another question: what would happen if.',
      'Public accounts do not name the largest customer, so pairs of blows cannot be checked with them.'
    ].map(t => el('li', {}, t))))
}

/** The chart of this step, drawn to the size of the scope. */
export function drawProofChart() {
  const box = $('proof'), w = box.clientWidth - 56, h = box.clientHeight - 44
  if (w < 50 || h < 50) return
  const small = w < 560, s = svg('svg', { viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': 'Went bankrupt within a year: 4.5 percent of the companies that needed no blow to run out of cash, 1.4 percent of those that needed one, 0.25 percent with two, 0.14 percent with more than two. Ranking of failures, where 0.5 is a coin and 1 is perfect: months of cash 0.71, Altman score 0.72, this test 0.78, a model trained on past bankruptcies 0.82.' })
  const text = (x, y, t, o = {}) => s.append(svg('text', { x, y, fill: o.c ?? 'var(--ink2)', 'font-size': o.f ?? 12.5, 'font-family': o.d ? 'Dial' : 'B612', 'font-weight': o.b ? 700 : 400, 'text-anchor': o.a ?? 'start' }, t))
  const line = (x0, y0, x1, y1, c = 'var(--rule2)', k = 1) => s.append(svg('path', { d: `M${x0} ${y0}L${x1} ${y1}`, stroke: c, 'stroke-width': k }))

  // left: the bars
  const L = small ? w : w * .54, B = small ? h * .5 : h - 58, top = small ? 52 : 118, wide = L / 4
  text(0, 13, small ? 'Went bankrupt within a year, by blows needed' : 'Of the companies that needed this many blows', { b: 1, c: 'var(--ink)', f: small ? 12.5 : 14 })
  if (!small) { text(0, 33, 'to run out of cash,', { b: 1, c: 'var(--ink)', f: 14 }); text(0, 53, 'how many really went bankrupt within a year', { f: 14 }) }
  BY_BLOWS.forEach((b, i) => {
    const x = i * wide, tall = b.value / 4.5 * (B - top), bar = wide - (small ? 10 : 22), size = small ? 32 : Math.min(66, wide * .43)
    s.append(svg('rect', { x, y: B - tall, width: bar, height: tall, fill: i ? (i === 1 ? '#c04a34' : 'var(--danger-deep)') : 'var(--danger)' }))
    text(x, B - tall - 8, b.value + '%', { d: 1, b: 1, f: size, c: 'var(--ink)' })
    text(x, B + (small ? 16 : 22), b.n, { c: 'var(--ink)', b: 1, f: small ? 10.5 : 13 })
    if (b.note && !small) text(x, B + 40, b.note)
  })
  line(0, B + .5, L - (small ? 10 : 22), B + .5, 'var(--ink)', 1.2)

  // right: the ruler, from a coin to perfect
  const x0 = small ? 0 : w * .62, y0 = small ? h * .5 + 62 : 118, y1 = small ? h - 12 : h - 58
  text(x0, small ? y0 - 26 : 13, small ? 'Sorting who went bankrupt: 0.5 a coin, 1 perfect' : 'Shown one company that went bankrupt', { b: 1, c: 'var(--ink)', f: small ? 12.5 : 14 })
  if (!small) { text(x0, 33, 'and one that did not,', { b: 1, c: 'var(--ink)', f: 14 }); text(x0, 53, 'how often each points at the right one', { f: 14 }) }
  if (small) {
    const X = v => x0 + (v - .5) * 2 * w
    line(x0, y0 + 40, w, y0 + 40, 'var(--ink)', 1.2)
    for (let v = 50; v <= 100; v += 2) line(X(v / 100), y0 + 40, X(v / 100), y0 + (v % 10 ? 45 : 49), 'var(--ink2)')
    ORDER.forEach((o, i) => { const x = X(o.value), y = o.us ? y0 + 2 : y0 + 66 + (i > 1 ? i - 1 : i) * 17; line(x, y0 + 40, x, o.us ? y0 + 8 : y - 10, o.us ? 'var(--ink)' : 'var(--rule2)', o.us ? 2 : 1); text(i === 3 ? w : x + (o.us ? 0 : 5), y, `${o.value} ${o.us ? 'this test' : (o.n[0].toLowerCase() + o.n.slice(1)).replace('altman', 'Altman')}${o.more ? ' ' + o.more : ''}`, { a: o.us ? 'middle' : 'end', b: o.us, c: o.us ? 'var(--ink)' : undefined, f: o.us ? 13 : 11.5 }) })
  } else {
    const Y = v => y1 - (v - .5) * 2 * (y1 - y0), gx = x0 + 6
    s.append(svg('rect', { x: gx + .5, y: y0 + .5, width: 13, height: y1 - y0, fill: 'none', stroke: 'var(--rule2)' }), svg('rect', { x: gx, y: Y(.78), width: 14, height: y1 - Y(.78), fill: 'var(--ink)' }))
    for (let v = 50; v <= 100; v += 1) { const big = v % 10 === 0; line(gx + 17, Y(v / 100), gx + (big ? 27 : 21), Y(v / 100), big ? 'var(--ink)' : 'var(--rule2)'); if (big) text(gx - 12, Y(v / 100) + 4, v === 100 ? '1' : '0.' + v / 10, { a: 'end', f: 12 }) }
    text(gx + 34, Y(1) + 4, 'always right'); text(gx + 34, Y(.5) + 4, 'a coin')
    const rows = ORDER.map(o => ({ ...o, y: Y(o.value) })).reverse()
    rows.forEach((o, i) => { o.at = i ? Math.max(o.y, rows[i - 1].at + (rows[i - 1].more ? 46 : rows[i - 1].us || o.us ? 34 : 22)) : o.y - 26 })
    for (const o of rows) {
      s.append(svg('path', { d: `M${gx + 30} ${o.y}L${gx + 52} ${o.at}h10`, fill: 'none', stroke: o.us ? 'var(--ink)' : 'var(--ink3)', 'stroke-width': o.us ? 2 : 1 }))
      text(gx + 68, o.at + (o.us ? 11 : 5), o.value.toFixed(2), { d: 1, b: 1, f: o.us ? 38 : 20, c: o.us ? 'var(--ink)' : 'var(--ink2)' })
      text(gx + (o.us ? 134 : 104), o.at + 5, o.n, { b: o.us, c: o.us ? 'var(--ink)' : undefined, f: 13 })
      if (o.more) text(gx + 104, o.at + 21, o.more, { f: 13 })
    }
  }
  box.replaceChildren(s)
}
