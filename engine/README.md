# Cash flow stress test · v1.4

Run these commands in PowerShell from the directory containing `engine/`. Use Node 26. The engine needs no packages or network connection.

```powershell
node engine/cli.ts engine/tests/fixtures/bakery.json engine/tests/fixtures/events.json
foreach ($seed in 7,8,9,11,12,13) { node engine/cli.ts --random 500 $seed }
foreach ($seed in 7,8,9,21,22) { node engine/cli.ts --random-stress 6 $seed }
node engine/tests/uniform.ts
node engine/build.ts
node --test --test-isolation=none engine/tests/*.test.ts
node --single-threaded engine/tests/speed.ts
node --single-threaded engine/tests/search_speed.ts
node engine/tests/progress.ts
```

- `cli.ts` prints daily cash. Pass events or `{events,sales_path,opts:{H,grace_days,keep_going,context}}`. Sales multipliers default to 1. Undefined balances appear as `null`. Batches go to `tests/cross/`. Seeds 7–9 keep the earlier format.
- For seeds 21 and 22, `--random-stress` above writes six companies per seed and 200 paths per company. Each includes the `protect` frontier. The export includes `exact` up to 512 plans. These companies have 3⁶ = 729 plans each.
- `src/index.ts` exports the API. `types.ts` defines and validates inputs. `simulate.ts` settles each day. `simulate_reference.ts` tracks each invoice. Use `keep_going` to see `short_days`, `deepest` and `recovered` after failure.
- `rng.ts` draws numbers by index. `blows.ts` draws events and sales. To supply sales, fill all `ceil(H/30.4375)` months in `options.salesPath(p, out)` for each path `p`, starting at 0.
- `stress.ts` computes survival and cash bands. `why.ts` isolates causes. `reverse.ts` finds lethal scenarios and size limits. `protect.ts` searches for plans and offers `exact` up to 4,096 combinations. `fees.ts` checks when different prices give the same outcome.
- `build.ts` rebuilds `browser/`. Import from `./engine/browser/index.js` and call `stress(company, context, {library, paths:10000, seed:1})` with the loaded library. Without it, only sales vary.
- Load `browser/worker.js` as a module worker. Send `{id,op,company,context,options,protections}` or `{id,op:'cancel'}`. For all four operations, pass custom sales as `options.salesPath[p][month]`. The worker reports progress, results, cancellation or errors.

- Version 1.4 (§13): `company.owner_keeps`, `opts.payroll_cut_on(t)`, the daily credit `limit` and the `payroll_cut` in every result, `blow_index` for every tie of the day, and stricter checks. With none of them a result is the one of v1.3.2 to the last bit.
- Saved comparisons: `tests/pinned/` (1.2 MB) travels with the repository and holds 120 daily cases and four whole searches copied from the files of the earlier versions. The whole files (41 MB) are written by the two `--random` lines above into `tests/cross/`; their test is skipped where they are missing.
- `tests/bad_inputs.json` and `tests/good_inputs.json`: whole inputs that both programs, this one and the one in Python, have to refuse and to accept.

[Examples](tests/fixtures/README.md) · [Hand calculations](tests/hand.md) · [Test results](tests/results.md) · [Interpretation notes](QUESTIONS.md)
