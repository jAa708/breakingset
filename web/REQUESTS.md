# What the page needs from others

Format: who: what is missing, why, and what the page does meanwhile.

## Open, version 2
- core: **a blow of type `input_price` with `target: null` breaks the run** (`story.ts:89`, `supplier!.cost_rate` of undefined). The adversary proposes them («everything it buys gets dearer»). `core/src/run.ts` with `extra_blows: [{ type: 'input_price', target: null, … }]` and
  the haulage example repeats it. Meanwhile the page finds the blow that cannot be run, leaves it out and keeps the others.
- ai: a story can say something else than what was run. With the real model: «invoices are paid 6 months later than agreed» beside «pays 30 days later than usual, for 6 months» ({{DURATION}} in the place of {{SIZE}}). The page puts the sentence of
  the engine first and the story after it, as the reason of the AI.
- ai: the adversary also proposes what the library already has («the bank cuts the credit line», «the hospital group stops buying»), under the heading «A blow nobody listed».
- ai: a letter for the bridge (amount, first and last day, what pays it back): it is the first remedy of the first example and the only one without a letter.
- coordinator: `CODE_URL` and `HOSTED_AI` in `config.js` when there are addresses. The content of `docs/claims.json` that points to sentences of the page has to be read again: many changed.

## Done by them, thank you
- core: the years with a plan (`plan-years`), what is missing each day, the context in `start`, which remedy goes first, `first_step`, `slider`, needed of the plans up to «more than three», one rounding, names with an article. ai: labels in the place of names, `whatIsSent`, the paragraph apart, letters in five languages, the six new questions, `people`.
