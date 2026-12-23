// Keeps what the large model answers for the six examples, for a page without a model: web/recorded.json. The page checks and judges those answers again, live.
//   node web/tests/record.ts http://127.0.0.1:18080/v1 [most requests, 40]      TO=<file> writes somewhere else · AS=«name of the model» · ON=«23 December»
// One request at a time. First the blows of every example, in two rounds; then one paragraph for each kind of letter that its plans can ask for. What does not pass the checks of the AI
// side is not kept. Run it again when the core or the prompts change.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import * as ai from '../../ai/src/index.ts'
import * as core from '../../core/src/index.ts'
import { letterOf } from '../src/letter-kinds.js'

const root = new URL('../../', import.meta.url), read = (file: string) => JSON.parse(readFileSync(new URL(file, root), 'utf8')), [, , address = '', most = '40'] = process.argv
if (!address) throw new Error('The address of the model is needed, for example http://127.0.0.1:18080/v1')
const to = process.env.TO ?? fileURLToPath(new URL('web/recorded.json', root)), sales = core.loadSales(readFileSync(new URL('data/sales/library.json', root), 'utf8')), model = ai.ownKey({ id: 'large', baseUrl: address, timeoutMs: 180_000, allowed: ['company'], extra: { chat_template_kwargs: { enable_thinking: false } } } as any)
let asked = 0
/** The same model, counting, and keeping each answer in its order. */
const listening = (kept: string[]) => ({ ...model, id: 'large', async ask(...x: Parameters<typeof model.ask>) { if (asked >= +most) throw new Error('that was the last request allowed'); asked++; const t = performance.now(), text = await model.ask(...x); kept.push(text); console.log(`  ${asked}. ${Math.round(performance.now() - t)} ms, ${text.length} letters`); return text } })
const out: any = { model: process.env.AS ?? 'Qwen4 35B', on: process.env.ON ?? '23 December', examples: {} }, cases = read('data/examples/index.json').examples.map(({ file }: any) => ({ id: file.replace(/\.json$/, ''), ...read('data/examples/' + file) }))
for (const e of cases) {
  const context = { channels: [], in_place: [], ...e.context }, kept: string[] = []; console.log(e.id)
  const r = await ai.adversary(e.company, context, core.portFromCore(e.company, context, sales, e.about?.focus ? { focus: e.about.focus } : {}), listening(kept) as any, { rounds: 2 })
  out.examples[e.id] = { adversary: kept, letters: {} }; console.log(`  judged ${r.judged.length}, leave it without cash ${r.found.filter(f => f.lethal).length}`)
}
for (const e of cases) {
  const result = core.runNow(e.company, e.context, { sales, parts: ['average', 'years', 'blows', 'plans'], ...(e.about?.focus ? { focus: e.about.focus } : {}) } as any), done = out.examples[e.id].letters; console.log(e.id + ', letters')
  for (const at of result.plans!.slider) for (const item of result.plans!.plans[at].items) {
    const kind = letterOf(item)
    if (!kind || done[kind[0]] || asked >= +most) continue
    const kept: string[] = [], r = await ai.advise(kind[0] as any, core.facts(result, at) as any, listening(kept) as any, 'en', undefined, e.company.sector)
    if (r.by === 'model') done[kind[0]] = kept.slice(-1); else console.log(`  ${kind[0]}: it did not pass the checks`)
  }
}
writeFileSync(to, JSON.stringify(out, null, 1) + '\n'); console.log(`${asked} requests. ${to}`)
