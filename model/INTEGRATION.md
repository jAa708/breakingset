# Putting the browser reader in the page

For the author of `web/`. A working example of everything below: `model/demo/index.html` (`node model/measure/site.mjs --files FILES`, then http://127.0.0.1:8942/).

## Where to offer it: after the form, as a helper
The sealed exam decided it (`EXAM_PLAN.md`, second row): 80 right and 2 wrong of every 100 without the sector, and 11 of every 100 lines do not match what the owner said. So it is not the first way in and not «Read on this computer» in large letters: the form goes first, and this fills in part of it.
Show `SAY.exam` and `SAY.examMore` beside the offer and again above what it filled in. What it fills in is not accepted until the person has seen it: each line with its quote, and one click to take it out.

## What to ask about what it filled in
From the mistakes of the exam (`RESULTS.md`), in this order. The sentences are in `src/texts.js`.
1. **Total sales, always**, filled in or empty (`SAY.sales`): missing or wrong in 13 of 55. Do not run the stress test with a figure of sales that the person has not confirmed.
2. **The sector, always**, with nothing chosen (`SAY.sector`).
3. **Each loan** (`SAY.loan`): a rent, a fee or a customer can land there.
4. **Each customer and supplier with an amount** (`SAY.who`), at least by making it easy to move one to the other list. Let the names be edited: they often carry a word too many.
5. What `ai.read()` already gives: `conflicts` and `mentioned`.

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
**Better a repository of models than GitHub Pages.** Pages refuses files over 100 MB (none here), limits a site to 1 GB and has a soft limit of 100 GB a month, which is about 320 first downloads; and each new version would add another 300 MB to the history.
Hugging Face answers other sites and partial downloads (both checked on 23-Dec-2026), so a cut download goes on there too. Use the address with the commit, never `main`: the hashes in `src/manifest.js` are of one version.

### Publishing the packed files
1. `python model/train/pack.py …` writes the 15 files and `src/manifest.js`; `python model/train/card.py FILES` adds the card and the licences.
2. Upload everything in that folder to a public repository of models, as loose files.
3. The address is `https://huggingface.co/USER/REPOSITORY/resolve/COMMIT/`, with the whole commit and the slash at the end. With `main` instead of the commit, a later change of any file would make the page refuse it, because it checks each hash.
4. `node model/measure/check_host.mjs ADDRESS` asks for every file as the page does, from another site. It has to end in GOOD; otherwise it says which file fails and why.
5. Put the address in `FILES_AT` (`src/where.js`).

If the repository is ever withdrawn, the page goes on with the form; whoever had already downloaded the files keeps reading with them.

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
Only the reader job may use this door. It was trained for that alone: do not give it the interviewer, the adversary or the letters.

## What you send and what comes back
`reader.postMessage(…)`, `reader.addEventListener('message', ({ data }) => …)`:

| You send | You get |
|---|---|
| `{ type: 'check' }` | `{ type: 'check', ok, code, kept: { bytes, total, complete } }`. Downloads nothing. If `ok` is false do not offer the reader: show `WHY[code]` |
| `{ type: 'load' }` | `{ type: 'progress', loaded, total }` several times · `{ type: 'preparing' }` (2 to 6 s, no percentage) · `{ type: 'ready', seconds, stays }` or `{ type: 'error', code }` |
| `{ type: 'pause' }` | `{ type: 'paused' }`, up to a second later: the files in course are left in order first. Send `load` again to go on. After `preparing` there is nothing to pause, and no answer |
| through `browserModel()` | `{ type: 'writing', tokens, seconds }` while it reads (it has no `id`), and the answer to `ai/`. A usual text needs 100 to 200 tokens, about 20 a second on integrated graphics |
| `{ type: 'free' }` | `{ type: 'freed' }`. Gives most of the memory back; the files stay on the computer. Do it when the reading has been accepted |
| `{ type: 'forget' }` | `{ type: 'forgotten' }`. Deletes the files |

`{ type: 'restarted' }` can come in the middle of a reading: the graphics card was lost, the reader started again and repeats the reading by itself. Nothing to do; if you show something, `SAY.restarted`.

## What the person sees
All the sentences are in `src/texts.js` (`SAY` and `WHY`); change the words there. `BYTES` in `src/manifest.js` is the size to announce.

1. After the form: the offer with its size, never a download on its own. If `kept.complete`, no size: it is already there. If `kept.bytes` is not zero, «Go on with the download (… left)».
2. A bar with MB, and a way to pause. The person can go on using the page; closing it keeps every file that was complete.
3. «Preparing the graphics card…», without a percentage.
4. While it reads, the time that has passed. After about 40 s, `SAY.slow` with a way to stop and the form beside it.
5. The result as any other reading of `ai.read()`: `conflicts` first (this model often gives both figures instead of choosing), then `mentioned`, then the form with each quote. **Say that it can be wrong**: `SAY.exam` and `SAY.examMore`.
6. Somewhere quiet, «Delete the files from this computer».

`noAI` stays as it is: when the reader cannot run, the way out is the form, which needs no model.

## Errors
| Code | When | Way out |
|---|---|---|
| `no-webgpu`, `no-adapter`, `no-f16`, `small-gpu`, `small-device` | at `check`; the last one on phones and computers with under 4 GB | the form. Do not offer to try again |
| `download` | the connection failed five times without a new byte, or a file arrived damaged twice | the button again: it goes on from what arrived |
| `memory`, `lost`, `failed` | while loading, or in a reading that failed again after starting over | once more, or the form |

## Measured, and not measured
Times and memory are in `RESULTS.md`. Tried in Chrome 159 on Windows with an NVIDIA RTX 5070 and an Intel UHD (12th generation graphics). **Not tried:** Safari, Firefox, Edge, macOS, Linux, AMD, Apple or phone graphics. The reader decides by what the browser says it can do, not by its name.
If the page gets a content policy, it needs `'wasm-unsafe-eval'` in `script-src`, workers from the own site, and the host of the packed files in `connect-src`.
