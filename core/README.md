# core

Joins the engine (`engine/src`) with the real data (`data/`) and gives the page everything it shows. No packages, no network, TypeScript with erasable syntax.
**The whole contract is [src/types.ts](src/types.ts)**: input, progress messages, result, worker messages.

```ts
import { runStressTest, loadSales, facts, sensitivity } from './core/src/index.ts'
const sales = loadSales(await (await fetch('data/sales/library.json')).text())        // 1.6 MB, once
const result = await runStressTest(company, context, { sales }, p => { /* p.kind: start, average, years-chunk, years, blows, plans, why */ })
```

| part | what it holds | when |
|---|---|---|
| `average` | the year with today's sales and no blow; the day cash runs out if nothing changes | first, under 300 ms |
| `years` | 10,000 random years: «money left» every 4 days (`money[y * 92 + i]`), the day each one ran out, bands, 60 in full | in slices of 500 |
| `blows` | 0, 1, 2, 3 or more blows needed; the triangle of pairs; each breaking set with its story and the lines of «only this one» | third |
| `plans` | plans by price, the years each one brings back and the arrays of those years; the mark «no two blows» | fourth |
| `why` | of the years that ran out, how many needed 0, 1, 2, 3 or more blows, and which | last |

- `blow` is always a position in `result.library`; each entry carries its name, yearly chance, bad case, sources and assumptions.
- **Money left** = cash + unused credit - the part of this month's fixed and loan payments already built up since the last payday (`MoneyLeft` in types.ts).
- **Say the borrowed money next to the price**: `plan.sets_apart` is a loan kept as a reserve and is not in `price`; `plan.owes_after` is what is still owed at the end. `plans.text` already does.
- `plans.for_main`: the cheapest one or two protections that get it through the very year on the screen (`blows.main`). `plans.no_pair`: safe from any two blows, much dearer.
- `plans.first_step`: where to start, with its sentence (much for little money; when it is a credit line, it says that it is a loan and that the bank can cut it).
- `portFromCore(company, context, sales)`: the engine port of `ai/src/engine-port.ts` over this core, plus `tryBlow(event)`: one proposed event alone and with each blow of the library, «got through with €15,000 left» or «ran out on day 59».
- `context.buys` (`{ fuel: 'diesel' }`) fills INPUT in the letters; without it that sentence is left out.
- `confidence: 'low'` and `proxy` of a protection go on the screen when it is in the plan.
- Slider: the plan shown for a budget is the last of `plans.plans` with `price <= budget`. `through[y]` says if year y gets through; its drawing changes only for the years in `changed`.
- While a number is being dragged: `{ parts: ['average', 'years'], years: 600 }`. On release, everything.
- `data/examples/index.json` lists the six examples in order; each file is `{ company, context, about, history? }`. They are invented and say so.
- In a worker: `src/worker.ts` (messages `Job` and `Reply`). Arrays are transferred, not copied; a part already sent as progress is not sent again.

From the root: `node --test core/tests/*.test.ts` (28 tests, one minute) · `node core/tools/cross_export.ts f.json` and `python -X utf8 core/tests/cross_check.py f.json` (against the Python engine) ·
`node core/tools/sanity.ts` (writes [SANITY.md](SANITY.md)) · `node --single-threaded core/tools/speed.ts` · `node core/tools/try.ts data/examples/transport.json` (a result as text). What the engine lacks: [ENGINE_REQUESTS.md](ENGINE_REQUESTS.md).
