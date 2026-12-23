// Step 5: how right is it. The good and the bad results, in the words of CLAIMS.md. Every figure comes from evidence/ through web/figures.ts, at build time.
import F from './figures.js'
import { CODE_URL } from '../config.js'
import { $, count, el, rich } from './format.js'

const NS = 'http://www.w3.org/2000/svg'
const svg = (tag, props, text) => { const n = document.createElementNS(NS, tag); for (const k in props) n.setAttribute(k, props[k]); if (text !== undefined) n.textContent = text; return n }
const pc = share => +(share * 100).toFixed(1) + '%', one = v => v.toFixed(1).replace(/\.0$/, v % 1 ? '.0' : '') + '%', score = id => F.ruler[id].shown.toFixed(2)
const { sample, blows, not, sales, reader, said, caught, missed } = F

/** Of the listed companies that needed this many blows to run out of cash, the share that went bankrupt within a year. `cash` = the same companies in groups of the same size, by months of cash. */
const BARS = blows.map((b, i) => ({ n: ['No blow', 'One blow', 'Two or more'][i], ...b }))
const ORDER = [{ n: 'Months of cash', value: F.ruler.months_of_cash.shown }, { n: 'Altman score', value: F.ruler.altman.shown }, { n: 'This engine', value: F.ruler.b.shown, us: true }, { n: 'A formula trained on', more: 'past bankruptcies', value: F.ruler.regression.shown }]

export const PROOF_DIAL = { before: ['Checked', 'on'], n: sample.bankruptcies, after: ['real', 'bankruptcies'], tone: '' }
export const PROOF_NOTE = () => [
  el('p', {}, `The engine of this page on ${count(sample.reports)} yearly accounts of ${count(sample.companies)} companies of the United States, all of them on the stock market.`),
  el('p', {}, rich('**Not checked on small companies like yours:** their accounts are not public.'))]
/** The four figures of the ruler go together, always: the report uses the same sentence. */
export const RANKS = `With figures that were already public, the engine of this page ranks companies that went bankrupt better than counting months of cash (${score('b')} against ${score('months_of_cash')}) and better than the Altman score (${score('altman')}). 0.5 is a coin, 1 is perfect. A formula trained on past bankruptcies does better: ${score('regression')}.`

const measure = (name, value, shown, of = 7, us = false) => el('div', { class: us ? 'measure us' : 'measure' }, el('span', { title: name }, name), el('i', { style: { '--w': value / of * 100 + '%' } }), el('b', {}, shown))
/** Is there room for the exam under the ruler? */
const roomy = () => $('scope').clientWidth >= 800 && $('scope').clientHeight >= 480
/** The exam of the reader, whole and apart: under the ruler on a large screen, in the column on a smaller one. */
const exam = () => el('div', { class: 'exam' }, el('h3', {}, 'The AI that reads your words', el('em', {}, 'facts read right')),
  measure('Ours', reader.ours.right, one(reader.ours.right), 100, true), measure('The same AI alone', reader.alone.right, one(reader.alone.right), 100),
  el('p', { class: 'small' }, `Sealed exam, 60 invented businesses in six languages. Wrong: ${one(reader.ours.wrong)} against ${one(reader.alone.wrong)}. Never said by the owner: ${reader.ours.invented.toFixed(1)}% against ${one(reader.alone.invented)}. Contradictions noticed: ${reader.ours.noticed} of ${reader.ours.traps} against ${reader.alone.noticed}.`))

export function drawProof() {
  $('p5').replaceChildren(...[
    el('h2', {}, 'Good news, bad news and what it cannot say'),
    el('p', { class: 'lead' }, `Companies that ran out of cash with no blow went bankrupt within a year in ${pc(blows[0].share)} of the cases; with one blow, ${pc(blows[1].share)}; with two or more, ${pc(blows[2].share)}.`),
    el('h3', {}, 'What it cannot do'),
    el('ul', { class: 'limits' }, [
      `It does not predict bankruptcy. Of the companies already on course to run out of cash, ${pc(not.ran_out_and_did_not)} did not go bankrupt within a year.`,
      `Its 10,000 years rank companies no better than one average year without chance: ${score('b')} and ${score('a')}. They answer another question: what would happen if.`,
      `A formula trained on past bankruptcies ranks them better: ${score('regression')}.`,
      'Public accounts do not name customers or suppliers, so those blows could not be tried there.',
      'It leaves out small customers who never pay, extra pays, and the conditions that a bank writes in a loan.'
    ].map(t => el('li', {}, t))),
    el('h3', {}, 'Sales that really happened', el('em', {}, 'years down more than 30%')),
    el('div', {}, measure('Real businesses', sales.real, one(sales.real)), measure('A formula, 12 figures', sales.formula, one(sales.formula)), measure('The simulated years', sales.ours, one(sales.ours), 7, true), measure('Repeating this year', sales.repeat, one(sales.repeat))),
    el('p', { class: 'small', style: { marginTop: '4px' } }, `A little kinder than reality, on ${sales.businesses} businesses never seen. Every year follows one of ${said.stretches} stretches that real businesses lived: seven of every ten, the drinks of bars and restaurants of Texas; the rest, listed firms of Taiwan, car services of New York and liquor stores of Oregon.`),
    roomy() ? null : exam(),
    el('details', { class: 'all' }, el('summary', {}, 'Two programs that agree, and two real cases'), el('div', { class: 'in' },
      el('p', {}, rich(`Two programs written separately from the same text agree on the cash of every day in **${said.programs}** random companies. The searches (${said.searches}) were compared on **${said.searched}** companies.`)),
      CODE_URL ? el('p', {}, el('a', { href: CODE_URL, target: '_blank', rel: 'noopener' }, 'The code of both')) : null,
      el('p', {}, rich(`**${caught.name}**, frozen food, was in the riskiest tenth: on course to run out with no blow at all, and bankrupt ${caught.days} days after its accounts were public.`)),
      el('p', {}, rich(`**${missed.name}**, medical implants, it missed: more than two blows, said the engine. Its decisive trial failed eight days after the accounts, and it was bankrupt within the year.`))))
  ].filter(Boolean))
}

/** The chart of this step, drawn to the size of the scope. */
export function drawProofChart() {
  const box = $('proof'), w = box.clientWidth - 56, h = box.clientHeight - 44
  if (w < 50 || h < 50) return
  const all = BARS.map(b => `${b.n.toLowerCase()}, ${pc(b.share)}`).join('; '), alone = BARS.map(b => pc(b.cash)).join(', ')
  const small = w < 560, s = svg('svg', { viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': `Went bankrupt within a year, by the blows it took to run out of cash: ${all}. Counting months of cash, in groups of the same size: ${alone}. Shown one company that went bankrupt and one that did not, how often each rule points at the right one, where 0.5 is a coin and 1 is always: ${ORDER.map(o => `${o.n}${o.more ? ' ' + o.more : ''} ${o.value.toFixed(2)}`).join(', ')}.` })
  const text = (x, y, t, o = {}) => s.append(svg('text', { x, y, fill: o.c ?? 'var(--ink2)', 'font-size': o.f ?? 12.5, 'font-family': o.d ? 'Dial' : 'B612', 'font-weight': o.b ? 700 : 400, 'text-anchor': o.a ?? 'start' }, t))
  const line = (x0, y0, x1, y1, c = 'var(--rule2)', k = 1, dash) => s.append(svg('path', { d: `M${x0} ${y0}L${x1} ${y1}`, stroke: c, 'stroke-width': k, ...(dash ? { 'stroke-dasharray': dash } : {}) }))

  // left: the bars, and how far counting months of cash gets with groups of the same size
  const L = small ? w : w * .54, B = small ? h * .46 : h - 78, top = small ? 56 : 118, wide = L / 3, tallest = BARS[0].share
  text(0, 13, small ? 'Went bankrupt within a year, by blows needed' : 'Of the companies that needed this many blows', { b: 1, c: 'var(--ink)', f: small ? 12.5 : 13.5 })
  if (!small) { text(0, 33, 'to run out of cash,', { b: 1, c: 'var(--ink)', f: 13.5 }); text(0, 53, 'how many really went bankrupt within a year', { f: 13.5 }) }
  BARS.forEach((b, i) => {
    const x = i * wide, tall = b.share / tallest * (B - top), bar = wide - (small ? 16 : 34), size = small ? 32 : Math.min(66, wide * .4), mark = B - b.cash / tallest * (B - top)
    s.append(svg('rect', { x, y: B - tall, width: bar, height: tall, fill: ['var(--danger)', '#c04a34', 'var(--danger-deep)'][i] }))
    text(x, Math.min(B - tall, mark) - 9, pc(b.share), { d: 1, b: 1, f: size, c: 'var(--ink)' })
    line(x - 3, mark, x + bar + 8, mark, 'var(--ink)', 2, '3 3')
    text(x, B + (small ? 16 : 22), b.n, { c: 'var(--ink)', b: 1, f: small ? 11 : 13 }); text(x, B + (small ? 30 : 40), `${count(b.bankruptcies)} of ${count(b.of)}`, { f: small ? 10.5 : 12.5 })
  })
  line(0, B + .5, L - (small ? 16 : 34), B + .5, 'var(--ink)', 1.2)
  line(0, B + (small ? 44 : 60), 22, B + (small ? 44 : 60), 'var(--ink)', 2, '3 3'); text(30, B + (small ? 48 : 64), small ? `counting only months of cash: ${alone}` : `counting only months of cash, in groups of the same size: ${alone}`, { f: small ? 11 : 12.5 })

  // right: the ruler, from a coin to always
  const x0 = small ? 0 : w * .62, y0 = small ? h * .46 + 104 : 100, card = roomy() ? exam() : null, y1 = small ? h - 12 : card ? h - (h > 520 ? 226 : 200) : h - 78, us = F.ruler.b.shown
  if (small) {
    text(x0, y0 - 24, 'How often each points at the one that went bankrupt', { b: 1, c: 'var(--ink)', f: 12.5 })
    const X = v => x0 + (v - .5) * 2 * w, base = y0 + 42
    line(x0, base, w, base, 'var(--ink)', 1.2)
    for (let v = 50; v <= 100; v += 2) line(X(v / 100), base, X(v / 100), base + (v % 10 ? 5 : 9), 'var(--ink2)')
    text(0, base + 22, '0.5, a coin', { f: 11 }); text(w, base + 22, '1, always', { f: 11, a: 'end' })
    ORDER.forEach((o, i) => { const x = X(o.value), y = o.us ? y0 + 2 : base + 40 + (i > 2 ? i - 1 : i) * 16; line(x, base, x, o.us ? y0 + 8 : y - 10, o.us ? 'var(--ink)' : 'var(--rule2)', o.us ? 2 : 1); text(o.us ? x : o.more ? Math.min(w, x + 110) : x + 5, y, `${o.value.toFixed(2)} ${(o.n[0].toLowerCase() + o.n.slice(1)).replace('altman', 'Altman')}${o.more ? ' ' + o.more : ''}`, { a: o.us ? 'middle' : 'end', b: o.us, c: o.us ? 'var(--ink)' : undefined, f: o.us ? 13 : 11.5 }) })
  } else {
    text(x0, 13, 'Shown one company that went bankrupt', { b: 1, c: 'var(--ink)', f: 13.5 }); text(x0, 33, 'and one that did not,', { b: 1, c: 'var(--ink)', f: 13.5 }); text(x0, 53, 'how often each points at the right one', { f: 13.5 })
    const Y = v => y1 - (v - .5) * 2 * (y1 - y0), gx = x0 + 6
    s.append(svg('rect', { x: gx + .5, y: y0 + .5, width: 13, height: y1 - y0, fill: 'none', stroke: 'var(--rule2)' }), svg('rect', { x: gx, y: Y(us), width: 14, height: y1 - Y(us), fill: 'var(--ink)' }))
    for (let v = 50; v <= 100; v += 1) { const big = v % 10 === 0; line(gx + 17, Y(v / 100), gx + (big ? 27 : 21), Y(v / 100), big ? 'var(--ink)' : 'var(--rule2)'); if (big) text(gx - 12, Y(v / 100) + 4, v === 100 ? '1' : '0.' + v / 10, { a: 'end', f: 12 }) }
    text(gx + 34, Y(1) + 4, 'always'); text(gx + 34, Y(.5) + 4, 'half of the time: a coin')
    const rows = ORDER.map(o => ({ ...o, y: Y(o.value) })).reverse()
    rows.forEach((o, i) => { o.at = i ? Math.max(o.y - 6, rows[i - 1].at + (rows[i - 1].more ? 40 : rows[i - 1].us || o.us ? 32 : 21)) : o.y - 26 })
    for (const o of rows) {
      s.append(svg('path', { d: `M${gx + 30} ${o.y}L${gx + 52} ${o.at}h10`, fill: 'none', stroke: o.us ? 'var(--ink)' : 'var(--ink3)', 'stroke-width': o.us ? 2 : 1 }))
      text(gx + 68, o.at + (o.us ? 11 : 5), o.value.toFixed(2), { d: 1, b: 1, f: o.us ? 38 : 20, c: o.us ? 'var(--ink)' : 'var(--ink2)' })
      text(gx + (o.us ? 134 : 104), o.at + 5, o.n, { b: o.us, c: o.us ? 'var(--ink)' : undefined, f: 13 })
      if (o.more) text(gx + 104, o.at + 21, o.more, { f: 13 })
    }
  }
  box.replaceChildren(...[s, card].filter(Boolean))
  if (card) Object.assign(card.style, { left: 28 + x0 + 'px', bottom: '18px', width: w - x0 + 'px' })
}
