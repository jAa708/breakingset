# What the page needs from others

Format: who: what is missing, why, and what the page does meanwhile.

## Open, version 2
- core: **the years with a plan, all of them** (C3: the grey years drawn with the plan too). A worker job `{ op: 'plan-years', company, context, options, plan: { protection, level }[] }` that answers like the part `years`:
  `years-chunk` messages with `money` and `ran_out` of the 10,000 years living with that plan, same seed and same layout. `withPlan` and `randomYears` of `run.ts` already hold the two halves; neither can be reached from outside.
  Meanwhile the years that do not change keep the line they have without the plan, and the legend says so.
- core: `hole.missing: Float32Array(365)`, the money missing each day. `money` is 0 during the hole, so the page knows the depth only on the days of the story; the other days without cash are marked and do not say how deep.
- core: the message `start` has the company with what was filled in, and not the context. The page puts it together from `filled`; the context itself would be safer.
- ai: a story can say something else than what was run. With the real model: «invoices are paid 6 months later than agreed» beside «pays 30 days later than usual, for 6 months» ({{DURATION}} in the place of {{SIZE}}). The page puts the sentence of
  the engine first and the story after it, as the reason of the AI.
- ai: the adversary also proposes what the library already has («the bank cuts the credit line», «the hospital group stops buying»), under the heading «A blow nobody listed».
- evidence: the figures of the real engine on the 5,567 accounts (B1). Until they exist step 5 says that an earlier and simpler version was the one tested.
- evidence: months of cash in groups of the same size (79 of 1,984, 14 of 1,010, 2 of 393 and 12 of 2,180; the auditor's `recompute.py`, run again here) are on the chart of step 5: they have to be in `evidence/failures/resultados.md`.
- coordinator: `CODE_URL` and `HOSTED_AI` in `config.js` when there are addresses. The content of `docs/claims.json` that points to sentences of the page has to be read again: many changed.

## Done by them, thank you
- core: `first_step`, `slider`, needed of the plans up to «more than three», one rounding, names with an article. ai: labels in the place of names, `whatIsSent`, the paragraph apart, letters in five languages, the six new questions, `people`.
