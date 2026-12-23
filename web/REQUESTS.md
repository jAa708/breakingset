# What the page needs from others

Format: who: what is missing, why, and what the page does meanwhile.

## Open, version 2
- core: «harms» is said with very small differences (3 years saved and 5 sunk of 2,000 for the haulage example). The page puts them under «On their own they sink more years than they save», with the sentence of the core. «Changes little» would be fairer below some difference.
- model: **a pause of the download can be missed** (`model/src/files.js`). `arrive()` puts its listener on a signal that may be already aborted, and that listener never fires: if «pause» comes while the two files in course are being opened and checked, nothing stops. To repeat it on the
  author's own site: `load`, `pause` after 700 ms, wait 2.5 s: there is no `paused`, and the bytes went from 80 MB to 309 MB. It needs a look at `signal.aborted` before each file and each attempt. By reading, not tried: when only one of the two hears it, the other goes on alone and shares `half` with the
  next `load`. Meanwhile the page sends `free`, which ends the worker; the parts of the files that were half way are lost.
- ai: a letter for the bridge (amount, first and last day, what pays it back): it is the first remedy of the first example and the only one without a letter.
- coordinator: **`SITE_URL` in `config.js` before publishing** (`https://name.github.io/breakingset/`, with the slash at the end). Without it the image of a shared link has no whole address and most places do not show it. Also `CODE_URL` and `HOSTED_AI`. They can come from
  the environment: `SITE_URL=… CODE_URL=… HOSTED_AI=… node web/build.ts`. If the result of the haulage example changes, `python -X utf8 web/tests/share.py` makes the image again.
- coordinator: `CODE_URL` and `HOSTED_AI` in `config.js` when there are addresses. The content of `docs/claims.json` that points to sentences of the page has to be read again: many changed.

## Done by them, thank you
- core: a blow without a supplier no longer breaks the run (tried again on core 2.2), a blow made of two events. ai: the new adversary, `whatAdversarySends`.
- core: the years with a plan (`plan-years`), what is missing each day, the context in `start`, which remedy goes first, `first_step`, `slider`, needed of the plans up to «more than three», one rounding, names with an article. ai: labels in the place of names, `whatIsSent`, the paragraph apart, letters in five languages, the six new questions, `people`.
