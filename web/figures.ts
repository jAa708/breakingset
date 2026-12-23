// Every figure of «How right is it», read from the files of evidence/ when the site is built. None is written by hand: if a file changes its shape or a
// sentence is no longer in CLAIMS.md, the build stops.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

function row(text: string, start: RegExp, where: string): string[] {
  const line = text.split(/\r?\n/).find(l => start.test(l))
  if (!line) throw new Error(`${where}: there is no line ${start}`)
  return line.split('|').slice(1, -1).map(c => c.replaceAll('*', '').trim())
}
const percent = (cell: string, where: string): number => { const m = /([\d.]+) ?%/.exec(cell); if (!m) throw new Error(`${where}: «${cell}» has no percentage`); return +m[1] }

export function figures(root: string) {
  const read = (file: string) => readFileSync(join(root, file), 'utf8'), engine = JSON.parse(read('evidence/real-engine/for_page.json')), claims = read('CLAIMS.md').replace(/\s+/g, ' ')
  const exam = read('evidence/reader-exam/RESULTS.md'), sales = read('evidence/sales/resultados.md')
  const reader = (start: RegExp) => { const c = row(exam, start, 'reader-exam'); return { right: percent(c[1], 'reader'), wrong: percent(c[2], 'reader'), invented: percent(c[3], 'reader'), noticed: +c[4].split(' of ')[0], traps: +c[4].split(' of ')[1] } }
  const down = (start: RegExp) => percent(row(sales, start, 'sales')[4], 'sales'), real = /simulated \(real ([\d.]+)\)/.exec(sales), panel = /futures of ([\d,]+) businesses never seen/.exec(sales)
  if (!real || !panel) throw new Error('sales: the exam has another shape')
  // what is said and is not a table: it has to be, word for word, among the things we may say
  const said = { stretches: '35,914', programs: '3,000 of 3,000', search: '12 random companies and six examples' }
  for (const piece of Object.values(said)) if (!claims.includes(piece)) throw new Error(`CLAIMS.md no longer says «${piece}»`)
  const ruler = Object.fromEntries(engine.ruler.bars.map((b: any) => [b.id, { shown: b.shown as number, name: b.name as string }]))
  for (const id of ['months_of_cash', 'altman', 'a', 'b', 'regression']) if (!ruler[id]) throw new Error('real-engine: no bar ' + id)
  if (engine.blows.bars.length !== 3) throw new Error('real-engine: the bars of blows are not three')
  const missed = engine.missed.case, caught = engine.cases.list.find((c: any) => c.riskier_than_share_of_companies >= .9)
  if (!caught) throw new Error('real-engine: no closed case in the riskiest tenth')
  if (!engine.missed.sentence.includes('failed eight days after')) throw new Error('real-engine: the page says «eight days after» of the missed case')
  const days = (c: any) => Math.round((Date.parse(c.went_bankrupt_on) - Date.parse(c.figures_public_on)) / 864e5)
  return {
    sample: engine.sample, ruler, blows: engine.blows.bars.map((b: any) => ({ blows: b.blows, bankruptcies: b.bankruptcies, of: b.of, share: b.share, cash: b.months_of_cash_same_size })),
    not: { ran_out_and_did_not: 1 - engine.blows.bars[0].share, all_years: engine.not_a_chance.bankruptcies / engine.not_a_chance.reports },
    caught: { name: caught.name, days: days(caught), dry: caught.average_year_runs_out_on_day }, missed: { name: missed.name, days: days(missed) },
    sales: { real: +real[1], ours: down(/^\| \*\*b\. Real paths/), formula: down(/^\| a2\. Formula/), repeat: down(/^\| a\. Repeat/), businesses: panel[1] }, reader: { ours: reader(/^\| \*\*Our reader/), alone: reader(/^\| The same model/) }, said
  }
}
export type Figures = ReturnType<typeof figures>
