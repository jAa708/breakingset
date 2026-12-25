// How many customers and suppliers of the invented texts come out right, wrong and asked, before and after the step that goes after the model (src/after.js), with the readings that the small model gave
// in Chrome (readings_*.jsonl). Also: is every figure of the text used by a line or shown as not used? usage: node count.mjs [--show] [--save result.json]
import { readFileSync, writeFileSync } from 'node:fs'; import { parseArgs } from 'node:util'; import { fileURLToPath } from 'node:url'; import { afterReading } from '../../src/after.js'; import { flat } from '../../src/signs.js'
const { values: a } = parseArgs({ options: { show: { type: 'boolean', default: false }, save: { type: 'string' } } }), here = f => fileURLToPath(new URL(f, import.meta.url)), rows = f => readFileSync(here(f), 'utf8').trim().split('\n').map(JSON.parse)
const holds = (label, name) => flat(label ?? '').includes(flat(name)) || flat(name).includes(flat(label ?? '~')) && (label ?? '').length > 3, other = { buys: 'sells', sells: 'buys' }, result = {}
for (const set of ['texts', 'visitors']) for (const lang of set === 'texts' ? ['es', 'en'] : ['es']) {
  const T = rows(`${set}.jsonl`), R = rows(`readings_${set}.jsonl`), n = { names: 0, before: { right: 0, wrong: 0, 'not in the list': 0 }, after: { right: 0, wrong: 0, asked: 0 }, 'asked, because': { 'the words say it and the model had it elsewhere': 0, 'the model says it and no words do': 0, 'its figure is in the list of the unused, with the right hint': 0, 'its figure is there without a hint': 0, 'with the wrong hint': 0, 'it is asked as a place where one sells': 0, 'not named by any line or figure': 0 }, days0: { said: 0, before: 0, after: 0, wrong: 0 }, figures: { said: 0, used: 0, listed: 0, lost: 0, 'lost before': 0 } }
  T.forEach((t, i) => {
    if (t.lang !== lang) return; const was = R[i].read, r = afterReading(was, t.text), say = (...x) => a.show && console.log(`${t.id}  ${x.join(' ')}`)
    const find = (d, name) => { for (const [l, side] of [['customers', 'buys'], ['suppliers', 'sells']]) { const k = d[l].findIndex(x => holds(x.name, name)); if (k >= 0) return { side, id: `${l}.${k}`, row: d[l][k] } } }
    for (const p of t.parties) {
      n.names++; const b = find(was.draft, p.name), c = find(r.read.draft, p.name), s = c && r.sides[c.id]; n.before[!b ? 'not in the list' : b.side === p.side ? 'right' : 'wrong']++
      if (s?.agrees) { n.after[s.said === p.side ? 'right' : 'wrong']++; if (s.said !== p.side) say('WRONG', p.name, s.words) }
      else {
        n.after.asked++; const why = n['asked, because'], left = r.left.find(x => holds(x.name, p.name) || x.sentence.includes(p.name))
        if (s?.said === p.side) why['the words say it and the model had it elsewhere']++; else if (s?.said) { why['with the wrong hint']++; say('HINT', p.name, 'is', p.side, '«' + s.words + '»') } else if (c) { why['the model says it and no words do']++; if (c.side !== p.side) say('ASKED, the model says', c.side, 'for', p.name) }
        else if (left) { const h = { customer: 'buys', supplier: 'sells' }[left.hint]; why[h === p.side ? 'its figure is in the list of the unused, with the right hint' : h ? 'with the wrong hint' : 'its figure is there without a hint']++; if (h && h !== p.side) say('HINT', p.name, 'is', p.side, '«' + left.words + '»', left.figure) } else if (r.read.draft.channels.some((x, k) => holds(x.name, p.name) && r.sides[`channels.${k}`])) why['it is asked as a place where one sells']++; else { why['not named by any line or figure']++; say('NOBODY', p.name, p.side, '|', t.text) }
      }
      if (p.days === 0) { n.days0.said++; const k = x => (x?.side === 'buys' ? x.row.pays_in : x?.row.paid_in)?.v; if (k(b) === 0) n.days0.before++; if (k(c) === 0) n.days0.after++; else say('NOT 0 DAYS', p.name) }
      else if (c && (c.row.pays_in ?? c.row.paid_in)?.v === 0) { n.days0.wrong++; say('0 DAYS WRONG', p.name) }
      if (c && !holds(c.row.name, p.name) || c && c.row.name.split(' ').length > 5) say('NAME', c.row.name)
    }
    for (const f of t.figures) {
      const at = t.text.indexOf(f), end = at + f.length, meets = e => (e.source === 'words' || !e.source) && e.start < end && e.end > at; n.figures.said++
      const used = Object.values(r.read.evidence).some(meets) || r.read.evidence.people && f.startsWith(String(r.read.evidence.people.v)), listed = r.left.some(meets); if (used) n.figures.used++; else if (listed) n.figures.listed++; else { n.figures.lost++; say('LOST', f, '|', t.text) }
      if (!Object.values(was.evidence).some(meets) && !was.unused.some(u => t.text.indexOf(u.context) >= 0 && u.context.includes(u.text) && f.includes(u.text.trim()) || u.text.includes(f))) n.figures['lost before']++
    }
    if (a.show) for (const x of r.left) say('left', `${x.figure} [${x.kind}] ${x.hint ?? '-'} «${x.words ?? ''}» name «${x.name}»${x.was ? ' was ' + x.was : ''}${x.same ? ' same as ' + x.same : ''}`)
  })
  result[set === 'texts' ? lang : 'the four of the visitors'] = n
}
console.log(JSON.stringify(result, null, 1).replace(/\n\s{3,}/g, ' ')); if (a.save) writeFileSync(here(a.save), JSON.stringify(result, null, 1) + '\n')
