# What the page needs from others

Format: who: what is missing, why, and what the page does meanwhile.

## Open
- ai: `adversary()` answers only at the end. The page shows the attempts as they happen, so `options.onFound?(found, round)` and `options.onRound?(round)` would help.
  Meanwhile `web/src/ai.worker.js` (`hunt`) asks for one round at a time and writes the results of each round into the next request.
- core: `needed` of a plan stops at 3 («more than two»), while the company as it is may read 4 («more than three»). The page then keeps the reading of the company as it is, marked «As it is».

- core: since the rule «never under what is really left on the next payday», rising years move in monthly steps, and ten thousand of them look like a staircase (`web/shots/03_the_result.png`).
  A line that goes straight from one payday to the next would keep the rule and give the cloud back its smooth shape. The page draws what it gets and does not smooth it by itself.

## Done by them, thank you
- core: sign of the currency inside the texts, more stretches of sales (400), names with an article, `owes_after`. ai: `engineFromCore`, used by the interviewer and the adversary. `toExtraBlow`.
- The page still takes the space out of «34 %» in the texts of the core (`tidy` in format.js).
