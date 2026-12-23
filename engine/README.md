# Daily cash stress engine · v1.1

Run from the parent of `engine/` in PowerShell with Node 26. No packages or network required.

```powershell
node engine/cli.ts engine/tests/fixtures/bakery.json engine/tests/fixtures/events.json
foreach ($seed in 7,8,9) { node engine/cli.ts --random 500 $seed; node engine/cli.ts --random-stress 6 $seed }
node engine/tests/uniform.ts
node engine/build.ts
node --test engine/tests/*.test.ts
node --single-threaded engine/tests/speed.ts
node --single-threaded engine/tests/search_speed.ts
node engine/tests/progress.ts
```

- `cli.ts` prints daily cash from an event list or `{events,sales_path,opts:{H,grace_days}}`. Missing sales default to ones. Undefined balances become JSON null. The two generators write [comparison files](tests/results.md) in `tests/cross/`.
- `src/index.ts` exports the API. `types.ts` validates inputs. `simulate.ts` settles the books. `simulate_reference.ts` tracks individual invoices. `rng.ts` supplies indexed draws. `blows.ts` builds the list and samples paths.
- `stress.ts` computes bands and survival, `why.ts` reduces causes and `reverse.ts` tests deterministic schedules. `protect.ts` searches plans or enumerates them with `exact`. `fees.ts` bounds the effect of changing prices.
- `build.ts` refreshes `browser/`. Import `stress` from `./engine/browser/index.js` and call `stress(company, context, {library, paths:10000, seed:1})`. Pass the parsed array of blows. Omitting it gives sales variation alone.
- Load `browser/worker.js` as a module worker. Send `{id,op,company,context,options,protections}` or `{id,op:'cancel'}`. The operations are stress, why, reverse and protect. Replies carry progress, result, cancelled or error.
- `tests/` includes [examples](tests/fixtures/README.md), [hand calculations](tests/hand.md), 200 uniform vectors and [measured checks](tests/results.md). For hosts blocking child processes use `node --test --test-isolation=none engine/tests/*.test.ts`. See [open questions](QUESTIONS.md).
