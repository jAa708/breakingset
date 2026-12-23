// Runs the other engine on the cases of against.py, only through what it exports. Usage: node other_engine.mjs in.json out.json
// For each case, { result }, or { stress, why, reverse } if it brings a library, or { error }: the message with which the engine
// refused it.
import { readFileSync, writeFileSync } from 'node:fs'
import { reverse, simulate, stress, why } from '../engine/src/index.ts'

const [, , from, to] = process.argv
const cases = JSON.parse(readFileSync(from, 'utf8')).map((one) => {
  try {
    if (one.library) {
      const all = { ...one.opts, library: one.library }
      const [a, b, c] = [stress, why, reverse].map((work) => work(one.company, one.context, all))
      return { stress: a, why: b, reverse: c }
    }
    const { H = 365, ...opts } = one.opts ?? {}
    const asked = []
    if (one.payroll_cut_by_day) opts.payroll_cut_on = (t) => { asked.push(t); return one.payroll_cut_by_day[t] }
    const path = one.sales_path ?? Array(Math.ceil(H / 30.4375)).fill(1)
    if ('context' in one) opts.context = one.context
    const result = simulate(one.company, one.events ?? [], path, H, opts)
    if (one.payroll_cut_by_day) result.payroll_cut_asked = asked
    return { result }
  } catch (error) {
    return { error: String(error?.message ?? error) }
  }
})
writeFileSync(to, JSON.stringify(cases, (_, value) => (ArrayBuffer.isView(value) ? Array.from(value) : value)))
