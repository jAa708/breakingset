# What the core asks of the engine

`core/` does not change `engine/`. Where the engine has no word for something, the core works it out before calling it, with a test. If both engines (`engine/` and `engine-check/`) learn it, that
code goes away. In order of value.

| # | Request | What the core does meanwhile | Where |
|---|---|---|---|
| 1 | `options.salesPath(p, out)` or a table in `stress`, `why` and `protect`: today the simple formula is fixed inside | own loop over the years, with the engine's settlement (`createRunner`) | `core/src/run.ts` |
| 2 | Links from blow to blow (by row), not only from type to type: «leaves» and «goes bust» are the same type, and what pulls one must not pull the other | own draw with the engine's random numbers; equal to `drawPath` on 3,600 years when links go by type | `core/src/draw.ts` |
| 3 | `insurance.credit_wait_days` (the source says 150; the engine has 90) | the payment is a negative one-off cost on day + 150; the amount equals the engine's in 1e-6 | `core/src/model.ts` |
| 4 | Separate covers for closed premises and for cyberattacks: one policy does not pay the other | a blow without its policy is sent as `key_person`, which has the same effect and no claim | `core/src/model.ts` |
| 5 | `credit_cut` with a size (part of the line). Published cuts are half of the line in the middle case | only total cuts, with the chance of a total one | `data/blows.json` |
| 6 | `channel_closed` that holds the money the platform owes | a second event: that customer pays late, once | `core/src/model.ts` |
| 7 | `customer_lost` with an end: lost sales are won back at some point | they stay lost for the year; said on the screen | `data/blows.json` |
| 8 | A slow recovery after `premises_stop` | the closure alone | `data/blows.json` |
| 9 | `reverse` without triples when a single blow or a pair already breaks the company (they take two thirds of the time) | own search, equal to `reverse` on 14 random companies | `core/src/sets.ts` |
| 10 | Management that reacts to trouble and not to price: any cost leaves less room, brings the reaction forward and can save a year by accident (the other side of S14) | a protection only gets credit for years and sets that hold a blow it answers, unless it brings cash | `core/src/plans.ts` |

**One difference with the specification.** Section 9 says that `limit` bisects between the bad size and `max` when the bad size does not break the company. `engine/src/reverse.ts` bisects between 0 and `max`,
and `engine-check` does the same. When a larger loss triggers cuts that help, the set of sizes that break it has holes and both ways give another answer. The core follows the text.

**The page and the sizes of `share`.** The engine has one share per blow. The core sends the typical one in the random years and the bad one (one in ten) in the search of what breaks the company.
