// The signs alone, against texts whose customers and suppliers are known. No model here: it asks, for each name, what the words around it say.
// usage: node signs_on_labelled.mjs FILE.jsonl… [--show N: the first N wrong ones] [--none N: the first N without a sign] [--from N] [--lang es]
import { readFileSync } from 'node:fs'; import { parseArgs } from 'node:util'; import { sideOf } from '../../src/signs.js'
const { values: a, positionals } = parseArgs({ allowPositionals: true, options: { show: { type: 'string', default: '0' }, none: { type: 'string', default: '0' }, lang: { type: 'string' }, from: { type: 'string', default: '0' } } })
const T = {}; let shown = 0, silent = 0
for (const f of positionals) for (const l of readFileSync(f, 'utf8').trim().split('\n')) {
  const x = JSON.parse(l), gold = x.key ? [...(x.key.customers ?? []).map(c => [c.name, 'buys']), ...(x.key.suppliers ?? []).map(c => [c.name, 'sells'])] : (x.parties ?? []).map(p => [p.name, p.side])
  if (a.lang && x.lang !== a.lang) continue
  const text = x.words ?? x.text; if (!text) continue
  for (const [name, side] of gold) {
    if (!name || !text.includes(name)) continue
    const r = sideOf(text, name, gold.map(g => g[0]), x.lang), t = (T[x.lang] ??= { names: 0, right: 0, wrong: 0, none: 0, mixed: 0 }), said = r.scope.map(s => text.slice(...s)).join(' || '); t.names++
    t[r.said === side ? 'right' : r.said ? 'wrong' : r.mixed ? 'mixed' : 'none']++
    if (r.said && r.said !== side && shown++ >= +a.from && shown <= +a.show + +a.from) console.log(`WRONG ${x.lang} ${x.id} «${name}» ${side}, sign «${r.words}»\n    ${said.slice(0, 330)}`)
    if (!r.said && !r.mixed && silent++ >= +a.from && silent <= +a.none + +a.from) console.log(`NONE ${x.lang} «${name}» ${side}: ${said.slice(0, 230)}`)
  }
}
T.all = Object.values(T).reduce((s, t) => { for (const k in t) s[k] = (s[k] ?? 0) + t[k]; return s }, {})
for (const [l, t] of Object.entries(T)) console.log(l.padEnd(4), JSON.stringify(t), `right of those with a sign ${(100 * t.right / (t.right + t.wrong)).toFixed(1)} % · with a sign ${(100 * (t.right + t.wrong) / t.names).toFixed(0)} %`)
