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
  // how many companies the two programs were compared on is taken from there: the comparison is repeated with each engine
  const compared = /agree on the cash of every day in ([\d,]+) of ([\d,]+) random companies/.exec(claims)
  if (!compared) throw new Error('CLAIMS.md no longer says in how many random companies the two programs agree')
  if (compared[1] !== compared[2]) throw new Error(`CLAIMS.md: the two programs agree in ${compared[1]} of ${compared[2]}, and the page says that they agree`)
  const apart = /The largest relative difference is ([\d.]+e-\d+)/.exec(claims), searched = /The searches \(([^)]+)\) were compared on ([\d,]+) companies/.exec(claims)
  if (!apart || !searched) throw new Error('CLAIMS.md no longer says how far the two programs are, or on how many companies their searches were compared')
  const said = { stretches: '35,914', programs: `${compared[1]} of ${compared[2]}`, apart: apart[1], searches: searched[1], searched: searched[2] }
  for (const piece of [said.stretches]) if (!claims.includes(piece)) throw new Error(`CLAIMS.md no longer says «${piece}»`)
  const small = JSON.parse(read('evidence/reader-exam/browser.json'))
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
    sales: { real: +real[1], ours: down(/^\| \*\*b\. Real paths/), formula: down(/^\| a2\. Formula/), repeat: down(/^\| a\. Repeat/), businesses: panel[1] }, reader: { ours: reader(/^\| \*\*Our reader/), alone: reader(/^\| The same model/), browser: reader(/^\| The reader that runs in your browser/) }, small, said
  }
}
export type Figures = ReturnType<typeof figures>

/** The sentences of the small reader (model/src/texts.js) carry its figures: they have to be the ones of its exam, «without the sector», or the build stops. */
export function checkReader(F: Figures, say: Record<string, string>): void {
  const e = F.small['without the sector'], of = (n: number, all: number) => Math.round(n / all * 100), right = `${of(e.right, e.expected)} right and ${of(e.wrong, e.handed_in)} wrong of every 100`, not = `${of(e.not_said, e.handed_in)} of every 100 lines`
  if (!say.exam?.includes(right)) throw new Error(`model/src/texts.js, exam: it has to say «${right}»`)
  if (!say.examMore?.includes(not)) throw new Error(`model/src/texts.js, examMore: it has to say «${not}»`)
}
