// Step 5: how right is it. The good and the bad results, with the words of CLAIMS.md and the figures of evidence/.
import { $, el, rich } from './format.js'

const NS = 'http://www.w3.org/2000/svg'
const svg = (tag, props, text) => { const n = document.createElementNS(NS, tag); for (const k in props) n.setAttribute(k, props[k]); if (text !== undefined) n.textContent = text; return n }

/** Of the listed companies that needed this many blows to run out of cash, the share that went bankrupt within a year. `cash` = the same
 *  companies put in groups of the same size by counting their months of cash. evidence/failures/resultados.md; 1 of 393 and 3 of 2,180 go together. */
const BY_BLOWS = [{ n: 'No blow', value: 4.5, note: '89 of 1,984', cash: 4 }, { n: 'One blow', value: 1.4, note: '14 of 1,010', cash: 1.4 }, { n: 'Two or more', value: .16, note: '4 of 2,573', cash: .54 }]
const ORDER = [{ n: 'Months of cash', value: .71 }, { n: 'Altman score', value: .72 }, { n: 'One average year', more: 'no luck in it', value: .76 }, { n: 'This test,', more: 'first version', value: .78, us: true }, { n: 'A model trained on', more: 'past bankruptcies', value: .82 }]

export const PROOF_DIAL = { before: ['Checked', 'on'], n: 107, after: ['real', 'bankruptcies'], tone: '' }
export const PROOF_NOTE = () => [
  el('p', {}, '5,567 yearly accounts of 2,353 companies of the United States, all of them on the stock market.'),
  el('p', {}, rich('**Not checked on small companies like yours:** their accounts are not public.'))]

export function drawProof() {
  const measure = (name, value, shown, of = 7, us = false) => el('div', { class: us ? 'measure us' : 'measure' }, el('span', { title: name }, name), el('i', { style: { '--w': value / of * 100 + '%' } }), el('b', {}, shown))
  $('p5').replaceChildren(
    el('h2', {}, 'Good news, bad news and what it cannot say'),
    el('p', { class: 'lead' }, 'Companies that ran out of cash with no blow at all went bankrupt within a year about three times as often as those that needed one: 4.5% against 1.4%.'),
    el('p', { class: 'small', style: { marginTop: '6px' } }, rich('**What was tested is an earlier and simpler version**: month by month, with seven blows. Its settings were fixed with the accounts of 2017 to 2021 and tried once on those of 2022 to 2024. We chose to show it by number of blows after seeing the result.')),
    el('h3', {}, 'What it cannot do'),
    el('ul', { class: 'limits' }, [
      'It does not predict bankruptcy. Of the companies already on course to run out of cash, 95.5% did not go bankrupt within a year.',
      'The random blows did not improve that order: 0.78 with them and 0.78 without them. One average year, with no luck in it, scores 0.76. The blows answer another question: what would happen if.',
      'A model trained on past bankruptcies orders them better (0.82). It cannot say why, nor what to change.',
      'Beyond one blow there are too few cases: four bankruptcies among 2,573.',
      'Public accounts do not name the largest customer, so pairs of blows cannot be checked with them.',
      'It leaves out the small customers who never pay, the extra pays of some months and the conditions that a bank writes in a loan.'
    ].map(t => el('li', {}, t))),
    el('h3', {}, 'Sales that really happened', el('em', {}, 'years down more than 30%')),
    el('div', {}, measure('Real businesses', 6.2, '6.2%'), measure('A formula, 12 figures', 5.8, '5.8%'), measure('The simulated years', 5.1, '5.1%', 7, true), measure('Repeating this year', 0, '0%')),
    el('p', { class: 'small', style: { marginTop: '4px' } }, 'So the simulated years are a little kinder than reality. Tried on 3,390 businesses never seen. The library holds 35,914 stretches that real businesses lived: seven of every ten, the drinks sold by bars and restaurants of Texas; the rest, listed firms of Taiwan, car services of New York and liquor stores of Oregon.'),
    el('h3', {}, 'The reader of your words', el('em', {}, 'facts read right')),
    el('div', {}, measure('Ours', 92.5, '92.5%', 100, true), measure('The same AI alone', 80.6, '80.6%', 100)),
    el('p', { class: 'small', style: { marginTop: '4px' } }, 'A sealed exam: 60 invented businesses in six languages. Wrong: 1.3% against 11.5%. Things nobody had said: 4.0% against 14.9%. It noticed 15 of 15 contradictions; the AI alone, 8.'),
    el('h3', {}, 'Two programs, one answer'),
    el('p', { class: 'small' }, rich('Two programs written separately from the same text give the same cash, every day, on **1,500 of 1,500** random companies. The search for the cheapest plans was checked on six.')),
    el('h3', {}, 'One already in trouble, one that looked safe'),
    el('p', { class: 'small' }, rich('**Tattooed Chef**, frozen food: on course to run out with no blow at all; bankrupt 52 days after its accounts were public.')),
    el('p', { class: 'small', style: { marginTop: '4px' } }, rich('**InVivo Therapeutics**, medical implants: it looked safe. Its decisive trial failed and it was bankrupt in eleven months. No account could show it.')))
}

/** The chart of this step, drawn to the size of the scope. */
export function drawProofChart() {
  const box = $('proof'), w = box.clientWidth - 56, h = box.clientHeight - 44
  if (w < 50 || h < 50) return
  const small = w < 560, s = svg('svg', { viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': 'Went bankrupt within a year: 4.5 percent of the companies that needed no blow to run out of cash, 1.4 percent of those that needed one, 0.16 percent with two or more. Counting months of cash, in groups of the same size: 4, 1.4 and 0.54 percent. Shown one company that went bankrupt and one that did not, how often each rule points at the right one, where 0.5 is a coin and 1 is always: months of cash 0.71, Altman score 0.72, one average year 0.76, the first version of this test 0.78, a model trained on past bankruptcies 0.82.' })
  const text = (x, y, t, o = {}) => s.append(svg('text', { x, y, fill: o.c ?? 'var(--ink2)', 'font-size': o.f ?? 12.5, 'font-family': o.d ? 'Dial' : 'B612', 'font-weight': o.b ? 700 : 400, 'text-anchor': o.a ?? 'start' }, t))
  const line = (x0, y0, x1, y1, c = 'var(--rule2)', k = 1, dash) => s.append(svg('path', { d: `M${x0} ${y0}L${x1} ${y1}`, stroke: c, 'stroke-width': k, ...(dash ? { 'stroke-dasharray': dash } : {}) }))

  // left: the bars, and how far counting months of cash gets with groups of the same size
  const L = small ? w : w * .54, B = small ? h * .46 : h - 78, top = small ? 56 : 118, wide = L / 3
  text(0, 13, small ? 'Went bankrupt within a year, by blows needed' : 'Of the companies that needed this many blows', { b: 1, c: 'var(--ink)', f: small ? 12.5 : 14 })
  if (!small) { text(0, 33, 'to run out of cash,', { b: 1, c: 'var(--ink)', f: 14 }); text(0, 53, 'how many really went bankrupt within a year', { f: 14 }) }
  BY_BLOWS.forEach((b, i) => {
    const x = i * wide, tall = b.value / 4.5 * (B - top), bar = wide - (small ? 16 : 34), size = small ? 32 : Math.min(66, wide * .4), mark = B - b.cash / 4.5 * (B - top)
    s.append(svg('rect', { x, y: B - tall, width: bar, height: tall, fill: ['var(--danger)', '#c04a34', 'var(--danger-deep)'][i] }))
    text(x, Math.min(B - tall, mark) - 9, b.value + '%', { d: 1, b: 1, f: size, c: 'var(--ink)' })
    line(x - 3, mark, x + bar + 8, mark, 'var(--ink)', 2, '3 3')
    text(x, B + (small ? 16 : 22), b.n, { c: 'var(--ink)', b: 1, f: small ? 11 : 13 }); text(x, B + (small ? 30 : 40), b.note, { f: small ? 10.5 : 12.5 })
  })
  line(0, B + .5, L - (small ? 16 : 34), B + .5, 'var(--ink)', 1.2)
  line(0, B + (small ? 44 : 60), 22, B + (small ? 44 : 60), 'var(--ink)', 2, '3 3'); text(30, B + (small ? 48 : 64), small ? 'the same, counting only months of cash' : 'the same, in groups of the same size, counting only months of cash', { f: small ? 11 : 12.5 })

  // right: the ruler, from a coin to always
  const x0 = small ? 0 : w * .62, y0 = small ? h * .46 + 104 : 118, y1 = small ? h - 12 : h - 78
  if (small) {
    text(x0, y0 - 24, 'How often each points at the one that failed', { b: 1, c: 'var(--ink)', f: 12.5 })
    const X = v => x0 + (v - .5) * 2 * w, base = y0 + 42
    line(x0, base, w, base, 'var(--ink)', 1.2)
    for (let v = 50; v <= 100; v += 2) line(X(v / 100), base, X(v / 100), base + (v % 10 ? 5 : 9), 'var(--ink2)')
    text(0, base + 22, '0.5, a coin', { f: 11 }); text(w, base + 22, '1, always', { f: 11, a: 'end' })
    ORDER.forEach((o, i) => { const x = X(o.value), y = o.us ? y0 + 2 : base + 40 + (i > 2 ? i - 1 : i) * 16; line(x, base, x, o.us ? y0 + 8 : y - 10, o.us ? 'var(--ink)' : 'var(--rule2)', o.us ? 2 : 1); text(x + (o.us ? 0 : 5), y, `${o.value} ${(o.n[0].toLowerCase() + o.n.slice(1)).replace('altman', 'Altman')}${o.more && !o.more.startsWith('no luck') ? ' ' + o.more : ''}`, { a: o.us ? 'middle' : 'end', b: o.us, c: o.us ? 'var(--ink)' : undefined, f: o.us ? 13 : 11.5 }) })
  } else {
    text(x0, 13, 'Shown one company that went bankrupt', { b: 1, c: 'var(--ink)', f: 14 }); text(x0, 33, 'and one that did not,', { b: 1, c: 'var(--ink)', f: 14 }); text(x0, 53, 'how often each points at the right one', { f: 14 })
    const Y = v => y1 - (v - .5) * 2 * (y1 - y0), gx = x0 + 6
    s.append(svg('rect', { x: gx + .5, y: y0 + .5, width: 13, height: y1 - y0, fill: 'none', stroke: 'var(--rule2)' }), svg('rect', { x: gx, y: Y(.78), width: 14, height: y1 - Y(.78), fill: 'var(--ink)' }))
    for (let v = 50; v <= 100; v += 1) { const big = v % 10 === 0; line(gx + 17, Y(v / 100), gx + (big ? 27 : 21), Y(v / 100), big ? 'var(--ink)' : 'var(--rule2)'); if (big) text(gx - 12, Y(v / 100) + 4, v === 100 ? '1' : '0.' + v / 10, { a: 'end', f: 12 }) }
    text(gx + 34, Y(1) + 4, 'always'); text(gx + 34, Y(.5) + 4, 'half of the time: a coin')
    const rows = ORDER.map(o => ({ ...o, y: Y(o.value) })).reverse()
    rows.forEach((o, i) => { o.at = i ? Math.max(o.y - (rows.length - i) * 4, rows[i - 1].at + (rows[i - 1].more || rows[i - 1].us ? 42 : 24)) : o.y - 40 })
    const low = Y(.5) - 26 - rows.at(-1).at
    if (low < 0) rows.forEach(o => { o.at += low })
    for (const o of rows) {
      s.append(svg('path', { d: `M${gx + 30} ${o.y}L${gx + 52} ${o.at}h10`, fill: 'none', stroke: o.us ? 'var(--ink)' : 'var(--ink3)', 'stroke-width': o.us ? 2 : 1 }))
      text(gx + 68, o.at + (o.us ? 11 : 5), o.value.toFixed(2), { d: 1, b: 1, f: o.us ? 38 : 20, c: o.us ? 'var(--ink)' : 'var(--ink2)' })
      text(gx + (o.us ? 134 : 104), o.at + (o.us ? 0 : 5), o.n, { b: o.us, c: o.us ? 'var(--ink)' : undefined, f: 13 })
      if (o.more) text(gx + (o.us ? 134 : 104), o.at + (o.us ? 16 : 21), o.more, { f: 13, c: o.us ? 'var(--ink)' : undefined })
    }
  }
  box.replaceChildren(s)
}
