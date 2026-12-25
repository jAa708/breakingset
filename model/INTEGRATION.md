# Putting the browser reader in the page

For the author of `web/`. A working example of everything below: `model/demo/index.html` (`node model/measure/site.mjs --files FILES`, then http://127.0.0.1:8942/).

## Where to offer it: after the form, as a helper
The sealed exam decided it (`EXAM_PLAN.md`, second row): 80 right and 2 wrong of every 100 without the sector, and 11 of every 100 lines do not match what the owner said. So it is not the first way in and not «Read on this computer» in large letters: the form goes first, and this fills in part of it.
Show the three sentences of `OWNER` (English and Spanish, for somebody who is not technical) beside the offer and again above what it filled in; they carry the figures of the whole form. `SAY.exam` and `SAY.examMore` are the exact words of the plan: they fit the page of evidence, always together. What it fills in is not accepted until the person has seen it: each line with its quote, and one click to take it out.

## What to ask about what it filled in
From the mistakes of the exam (`RESULTS.md`), in this order. The sentences are in `src/texts.js`.
1. **Total sales, always**, filled in or empty (`SAY.sales`): missing or wrong in 13 of 55. Do not run the stress test with a figure of sales that the person has not confirmed.
2. **The sector, always**, with nothing chosen (`SAY.sector`).
3. **Each loan** (`SAY.loan`): a rent, a fee or a customer can land there.
4. **Each customer and supplier** (`SAY.who`), with nothing chosen: «Choose». Nothing runs until it is answered. Beside it, the sign that code found in the words. Let the names be edited.
5. **Every figure that no line uses**, with a place to put it. Not answering does not stop the run.
6. What `ai.read()` already gives: `conflicts` and `mentioned`.

## The step after the reading: `src/after.js`
```js
import { afterReading, needsPeriod, place, placesNow, waiting, written } from '../reader/after.js'
const a = afterReading(await ai.read([ai.wordsSource(words)], door), words)   // a.read replaces the reading from here on
const ready = place(a.read, a.left, choices)                                   // before the company is built
```
| | |
|---|---|
| `a.read` | the reading, with names cut before the verb, «de contado» or «cash» as 0 days, and in `customers` or `suppliers` the ones that the model had filed as a sales channel. `a.read.unused` is the list `left` in the old shape |
| `a.sides[id]` | `{ said: 'buys' \| 'sells' \| null, words, agrees, channel? }` for `customers.N`, `suppliers.N`, and some `channels.N` and `loans.N`. `words` is literal: `SAY.sign.buys`, `.sells`, `.none`. When `agrees` is false and `said` is not null, the model had it the other way: `SAY.sign.other`. `channel`: it was a sales channel, so offer also «we sell through it» |
| `a.left[i]` | `{ id, figure, sentence, start, end, kind, v, period, periodWords, places, hint, words, name, of, same, was }`: all of them, in the order of the text. `places` is ready for a list: first «It is…», last «leave it out»; empty when there is no box for it («el doble»). `hint` (`customer`, `supplier`) goes beside it and is never the value. `was`: the box where the model had it (`WAS`) |
| `choices` | `{ 'left.0': { as: 'customer', name: 'Casa Lira', period: 'year' } }`. Rows are added at the end: no id moves. With `sales`, write `written(x, period)` in the box of the sales, which is the one that counts: «186.000 a year» |
| `x.period` | `day`, `week`, `fortnight`, `month`, `quarter`, `year`, or null when its own sentence does not say it («El año pasado facturamos 186.000 euros» is a year). Where `needsPeriod(x, as)` is true the page shows it, or asks «A month or a year?» and waits. **Never take a figure without a period for a month without asking** |
| `placesNow(x, a.read, a.left, choices)` | the choices of one figure as they are now. For days, each customer of the text and each figure of this list that is being placed as one: `left.0.pays_in`, «when «Sorriso» pays me». Ask for it again when another choice changes |
| `waiting(a.left, choices)` | the days that wait: somebody chose «when «Sorriso» pays me» and has not said what Sorriso buys (`SAY.leftFirst`) |
| `a.language` | for `EXAM[a.language]`: what the sealed exam gave in the language of the text |

Lock the box of the words while it reads, or show the result over the words that were read: `start` and `end` are places in that text.

## Three things that will bite
1. **The heavy files must not enter the service worker.** `keeper()` in `web/build.ts` lists every file of `dist/` and its worker asks for all of them on the first visit. If the 309 MB are inside `dist/`, each visitor downloads them without asking.
   Leave the folder out of `FILES`, and let the `fetch` handler ignore it too. The reader keeps its own store (`reader-files …` in Cache Storage), which your `activate` does not touch because the name starts in another way.
2. **Ask for the sector, with nothing chosen beforehand.** It was right in 5 of 12 development cases and 44 of 60 in the exam, where 15 of its 25 wrong fields were sectors. Take `draft.sector` out before using it. Do the same whatever `build-company` would do with it.
3. **Chrome on Windows gives the integrated graphics card, also on a laptop with a powerful one**, and the page cannot change it. The times to have in mind are those of the integrated card.

## What to copy
| From | To | Weight |
|---|---|---|
| `model/src/` as it is, with `lib/` | `dist/reader/` (same site, plain files) | 0.7 MB. Only fetched when somebody opens the reader; it does not belong in the first screen |
| the 15 packed files and the two licence texts (made by `model/train/pack.py`, not in the repository) | a folder of the site or a public repository of models | 309 MB, the largest 52 MB |

The address of the packed files is one constant: `FILES_AT` in `src/where.js`, or `new Reader({ files: 'https://…/' })`, with a slash at the end. A host on another site has to allow it (CORS); a repository of models on Hugging Face does, with `…/resolve/COMMIT/`.
**Decided (E11): a second repository of the same GitHub Pages site.** `READER_FILES = '/breakingset-reader/'` in `web/config.js`: both repositories share the site, so the address needs no user name. Pages allows files under 100 MB, sites under 1 GB and about 100 GB a month, some 320 first downloads.
*Do not pass that address as a variable from Git Bash:* it turns `/breakingset-reader/` into a folder of the computer, and the page is published with a dead address. Write it in `config.js`.
The requests go through the service worker of the page, because the site is the same. It works as it is (tried with the built page: nothing of the reader is kept twice), but let your `fetch` handler leave alone what starts with `READER_FILES`.
For later, a public repository of models (Hugging Face) has no such limit; there the address carries the commit, never `main`: the hashes in `src/manifest.js` are of one version.

### Publishing the packed files
1. `python model/train/pack.py …` writes the 15 files and `src/manifest.js`; `python model/train/card.py FILES` adds the card and the licences.
2. `python model/train/site.py FILES FOLDER` makes the folder of the second repository, checks every hash and the limits of GitHub. It is pushed as it is; Pages: branch `main`, folder `/`. (For a repository of models, upload the folder of step 1 instead.)
3. `node model/measure/check_host.mjs https://USER.github.io/breakingset-reader/` asks for every file as the page does. It has to end in GOOD; otherwise it says which file fails and why.
4. A new version of the model changes the hashes: publish the files first and the page after.

If the repository is ever withdrawn, the page goes on with the form; whoever had already downloaded the files keeps reading with them.

## When it cannot run, or nobody wants the download: a recorded reading
`recorded/print-shop.json` (English) and `recorded/print-shop.es.json` (Spanish): the invented print shop of the video, read by **this** model in the built page, on integrated graphics, in 9 seconds. Shape:

| Field | What it is |
|---|---|
| `words` | the text of the owner |
| `answers` | what the model wrote, one for each request: play them with your `replay(texts)` through `ai.read([ai.wordsSource(words, 'words')], …)`, so that the checks are live and the result has the shape that `reviewPanel` takes |
| `read` | what came out when it was recorded, for a test: `measure/test_texts.mjs` plays both again and compares |
| `lines` | the same answer as the model writes it, line by line, if you want to show it |
| `on`, `model`, `version`, `card`, `seconds` | date and where it was read |

Say that it is recorded (`RECORDED.en`, `RECORDED.es`). It is not retouched: it **missed one fact**, the 14,000 a month of the paper mill, and `read.unused` has it. Show it (`RECORDED.unused`): it is the best way to say what this reader is.

## Where it goes
The library of `ai/` runs in `web/src/ai.worker.js`. A worker can start another, so the reader lives there:

```js
import { Reader } from '../reader/reader.js'
let local = null
const reader = tell => {
  if (!local) { local = new Reader({ files: READER_FILES }); local.addEventListener('message', ({ data }) => { if (data.id === undefined) news?.(data) }) }
  news = tell; return local
}
let news = null
// in provider(door): if (door?.kind === 'browser') return ai.browserModel(reader(), { timeoutMs: 180_000 })
// new jobs, each answers through `tell`: { type: 'check' } · { type: 'load' } · { type: 'pause' } · { type: 'free' } · { type: 'forget' }
```
Only the reader job may use this door. It was trained for that alone: do not give it the interviewer, the adversary, the one cause or the letters.

## What you send and what comes back
`reader.postMessage(…)`, `reader.addEventListener('message', ({ data }) => …)`:

| You send | You get |
|---|---|
| `{ type: 'check' }` | `{ type: 'check', ok, code, kept: { bytes, total, complete, inMemory } }`. Downloads nothing. `inMemory`: the browser refused to keep some file, and it stays only while the page is open If `ok` is false do not offer the reader: show `WHY[code]` |
| `{ type: 'load' }` | `{ type: 'progress', loaded, total }` several times · `{ type: 'preparing' }` (2 to 6 s, no percentage) · `{ type: 'ready', seconds, stays }` or `{ type: 'error', code }` |
| `{ type: 'pause' }` | `{ type: 'paused' }`, up to a second later: the files in course are left in order first. Send `load` again to go on. After `preparing` there is nothing to pause, and no answer |
| through `browserModel()` | `{ type: 'writing', tokens, seconds }` while it reads (it has no `id`), and the answer to `ai/`. A usual text needs 100 to 200 tokens, about 20 a second on integrated graphics |
| `{ type: 'free' }` | `{ type: 'freed' }`. Gives most of the memory back; the files stay on the computer. Do it when the reading has been accepted |
| `{ type: 'forget' }` | `{ type: 'forgotten' }`. Deletes the files |

A loading that fails is tried again by itself, once, after a second and a half; the page only hears how it ended. It is not tried when it would change nothing: `download`, `no-webgpu`, `no-f16`, `small-gpu`, `small-device`.

`{ type: 'restarted' }` can come in the middle of a reading: the graphics card was lost, the reader started again and repeats the reading by itself. Nothing to do; if you show something, `SAY.restarted`.

## What the person sees
All the sentences are in `src/texts.js` (`SAY` and `WHY`); change the words there. `BYTES` in `src/manifest.js` is the size to announce.

1. After the form: the offer with its size, never a download on its own: `SAY.download`, and `SAY.wifi` under it on a narrow screen. It can be pressed before writing anything. If `kept.complete`, no size: it is already there. If `kept.bytes` is not zero, «Go on with the download (… left)».
2. A bar with MB, and a way to pause. The person can go on using the page; closing it keeps every file that was complete.
3. «Preparing the graphics card…», without a percentage.
4. While it reads, the time that has passed. After about 40 s, `SAY.slow` with a way to stop and the form beside it.
5. The result as any other reading of `ai.read()`: `conflicts` first (this model often gives both figures instead of choosing), then `mentioned`, then the form with each quote. **Say that it can be wrong**: `OWNER`. And show `unused`, the figures that it did not know where to put: a fact that it missed is usually there.
6. Somewhere quiet, «Delete the files from this computer».

`noAI` stays as it is: when the reader cannot run, the way out is the form, which needs no model.

## Errors
| Code | When | Way out |
|---|---|---|
| `no-webgpu`, `no-adapter`, `no-f16`, `small-gpu`, `small-device` | at `check`; the last one on phones and computers with under 4 GB | the form. Do not offer to try again |
| `download` | the connection failed five times without a new byte, or a file arrived damaged twice | the button again: it goes on from what arrived |
| `memory`, `lost`, `failed` | a loading that failed twice, or a reading that failed again after starting over | once more, or the form |

## Measured, and not measured
Times and memory are in `RESULTS.md`. Tried in Chrome 159 on Windows with an NVIDIA RTX 5070 and an Intel UHD (12th generation graphics). **Not tried:** Safari, Firefox, Edge, macOS, Linux, AMD, Apple or phone graphics. The reader decides by what the browser says it can do, not by its name.
If the page gets a content policy, it needs `'wasm-unsafe-eval'` in `script-src`, workers from the own site, and the host of the packed files in `connect-src`.
