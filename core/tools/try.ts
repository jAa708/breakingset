import { readFileSync } from 'node:fs'
import { loadSales, runNow, facts } from '../src/index.ts'
const lib = loadSales(readFileSync('data/sales/library.json', 'utf8'))
for (const f of process.argv.slice(2)) {
  const j = JSON.parse(readFileSync(f, 'utf8')), company = j.company ?? j, context = j.context ?? {}
  const r = runNow(company, context, { sales: lib, history: j.history, focus: j.about?.focus ?? undefined })
  const ms = Object.entries(r.ms).map(([k, v]) => `${k} ${Math.round(v!)}`).join(' ')
  console.log(`\n=== ${company.name} · ${r.years!.got_through} of ${r.years!.n} · needs ${r.blows!.needed} · ms: ${ms}`)
  console.log(' avg:', r.average!.text, 'later', r.average!.later, 'result', Math.round(r.average!.yearly_result), 'lowest', Math.round(r.average!.lowest))
  console.log(' alone:', r.blows!.alone.map((a) => `${r.library[a.blow].name}${a.breaks ? ' BREAKS@' + a.ran_out : ' ' + Math.round(a.lowest)}${a.breaks_at_text ? ' (' + a.breaks_at_text.replace('breaks it ', '') + ')' : ''}`).join(' | '))
  console.log(' sets:', r.blows!.sets.length); for (const s of r.blows!.sets.slice(0, 5)) console.log('   ', s.once_in, '·', s.text)
  const m = r.blows!.main === null ? null : r.blows!.sets[r.blows!.main]
  if (m) for (const s of m.story) console.log('      ', s.day, s.date, '|', s.text, '| cash', Math.round(s.cash), 'left', Math.round(s.money))
  console.log(' plans:', r.plans!.text); r.plans!.plans.forEach((p, i) => console.log(`   ${i === r.plans!.no_single ? '[1]' : ''}${i === r.plans!.no_pair ? '[2]' : ''} ${p.price} -> ${p.got_through} (back ${p.back} lost ${p.lost}) needs ${p.needed} singles ${p.singles_left.length} pairs ${p.pairs_left.length} ${p.on_frontier ? '' : 'off'} · ${p.items.map((t) => t.protection + t.level + '=' + t.price).join(', ')}`))
  console.log(' why:', r.why!.text, r.why!.need.map((v) => v.toFixed(2)).join('/'), '|', r.why!.causes.slice(0, 6).map((c) => `${c.text} ${(c.share * 100).toFixed(0)}%`).join('; '))
  console.log(' verdicts:', r.plans!.protections.map((p) => `${p.id}:${p.verdict}`).join(' '))
  if (process.env.FACTS) console.log(facts(r))
}
