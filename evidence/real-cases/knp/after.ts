// AFTER seeing the results of play.ts; not in PLAN.md. How much unused credit the attack needs, with the loans of each reading, on the real date and on the worst of the dates that the page tries.
// From the root of the repository: node evidence/real-cases/knp/after.ts
import { readFileSync } from 'node:fs'
import { loadSales, oneSet, open } from '../../../core/src/index.ts'
const here = new URL('.', import.meta.url), doc = JSON.parse(readFileSync(new URL('company.json', here), 'utf8')), lib = loadSales(readFileSync(new URL('../../../data/sales/library.json', here), 'utf8'))
const DAYS = [...new Set([...Array.from({ length: 24 }, (_, i) => i * 15), ...Array.from({ length: 12 }, (_, i) => i * 30 + 29)])]
const attack = LIB('cyberattack')
function LIB(id: string) { return JSON.parse(readFileSync(new URL('../../../data/blows.json', here), 'utf8')).blows.find((b: any) => b.id === id) }
for (const [loans, l] of [['as the accounts', doc.company.loans[0]], ['at the real pace', { ...doc.company.loans[0], ...doc.kind.loan }]] as const) for (const [size, usual] of [['bad', false], ['usual', true]] as const) for (const [when, days] of [['13 June', [12]], ['worst date', DAYS]] as const) {
  const x = usual ? { ...doc.context, systems_share: attack.share.typical } : doc.context, o: any = { sales: lib, years: 1, edits: usual ? { cyberattack: { size_bad: attack.size.median, days_bad: attack.duration.median } } : {} }
  const row = open(doc.company, x, o).rows.findIndex((b: any) => b.id === 'cyberattack')
  const need = (bad: (s: any) => boolean) => {
    const fails = (room: number) => { const c = structuredClone(doc.company); c.loans[0] = l; c.line.limit = c.line.drawn + room; return days.some((day) => bad(oneSet(c, x, o, [{ blow: row, day }]))) }
    if (!fails(0)) return 0
    let a = 0, b = 30e6; while (b - a > 1e4) { const m = (a + b) / 2; if (fails(m)) a = m; else b = m }
    return b
  }
  console.log(`loans ${loans.padEnd(16)} · attack, ${size.padEnd(5)} case, ${when.padEnd(10)} · does not run out from £${(need((s) => s.outcome === 'runs-out') / 1e6).toFixed(2)}m of unused credit · pays every bill from £${(need((s) => s.hole.days > 0) / 1e6).toFixed(2)}m`)
}
