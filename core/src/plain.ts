// The same model as the page, without one screen text: for running thousands of companies. Same engine, same blows, same luck, same search as runNow.

import type { Company, Context, Options } from './types.ts'
import { prepare } from './model.ts'
import { createDraw, throwLuck } from './draw.ts'
import { gridPair, pairsToTry, search } from './sets.ts'
import { open } from './run.ts'

export interface Plain {
  average_runs_out_day: number | null      // normal sales, no blow: day of the year on which it runs out of cash; null = it gets through
  through_share: number                    // random years that get through, 0..1 (options.years of them, 300 if missing)
  blows_needed: 0 | 1 | 2 | 3 | null       // with normal sales; 3 = more than two; null when options.parts leaves «blows» out
  smallest_room: number                    // normal sales, no blow: the least cash plus unused credit of the year, in money; under 0 when it runs out
}

/** options: the same as the page. `sales` (loadSales) decides the sales paths; without it the formula of the engine is used.
 *  parts: ['years'] leaves out the search of blows, which is most of the time. */
export function runPlain(company: Company, context: Context = {}, options: Options = {}): Plain {
  const k = open(company, context, { ...options, years: options.years ?? 300 }), n = k.settings.years, r = prepare(k.state), average = r.run([], k.state.flat)
  const luck = throwLuck(k.rows, k.settings.seed, n), draw = createDraw(k.rows, luck), sales = new Float64Array(12)
  let got = 0
  for (let p = 0; p < n; p++) { k.paths.fill(p, sales); if (r.run(draw(p, k.paths.slump(sales), k.paths.crisisDay(p)), sales).broke === null) got++ }
  let blows_needed: Plain['blows_needed'] = null
  if (average.broke !== null) blows_needed = 0
  else if (!options.parts || options.parts.includes('blows')) {
    // The same answer as the page: a first look, and the whole grid only for a company that got through it.
    const run = (state: typeof k.state) => prepare(state, { fixedSales: true }), finish = (g: ReturnType<typeof search>) => { let v = g.next(); while (!v.done) v = g.next(); return v.value }, one = finish(search(run(k.state), k.rows, { pairs: false, refine: true }))
    if (one.alone.some((a) => a?.broke != null)) blows_needed = 1
    else if (finish(search(run(k.state), k.rows, { first: true, stop: 1, refine: true })).pairs.length) blows_needed = 2
    else { const r2 = run(k.state); r2.run([], k.state.flat); blows_needed = pairsToTry(k.state, one.alone).some(([a, b]) => gridPair(r2, k.rows[a], k.rows[b], true).broke !== null) ? 2 : 3 }
  }
  return { average_runs_out_day: average.broke, through_share: got / n, blows_needed, smallest_room: average.min_room }
}
