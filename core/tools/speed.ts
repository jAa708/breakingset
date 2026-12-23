// Time of each part for the six examples: best of three, one core, everything asked for (10,000 years).   node --single-threaded core/tools/speed.ts
import { runNow } from '../src/index.ts'
import type { Progress } from '../src/types.ts'
import { EXAMPLES, sales } from '../tests/helpers.ts'
const best = new Map<string, Record<string, number>>()
for (let k = 0; k < 3; k++) for (const e of EXAMPLES) {
  const t0 = performance.now(), at: Record<string, number> = {}
  runNow(e.company, e.context, { sales, focus: e.about.focus ?? undefined }, (p: Progress) => { at[p.kind] ??= performance.now() - t0 })
  const row = { average: at.average, 'first years': at['years-chunk'], years: at.years, blows: at.blows, plans: at.plans, everything: at.why }, old = best.get(e.file)
  best.set(e.file, old ? Object.fromEntries(Object.entries(row).map(([n, v]) => [n, Math.min(v, old[n])])) : row)
}
console.log('ms since the button, best of three'); for (const [f, r] of best) console.log(f.padEnd(17), Object.entries(r).map(([n, v]) => `${n} ${Math.round(v)}`).join(' · '))
