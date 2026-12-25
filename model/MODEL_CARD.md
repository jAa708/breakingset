# Reader: a small model that runs inside the page

**What it does.** It reads what the owner of a business writes, in English, Spanish, Portuguese, French, German, Hindi or Hinglish, with or without a small table, and points at the
facts about the company. It runs on the visitor's graphics card. After the files are loaded the reader makes no request.

**What it cannot do.** It never writes a figure. It writes lines such as `rent | month | 4,200 a month`: the field, how to read it, and a piece copied from the text. Code reads the
number from that piece (`src/numbers.js`), builds the draft (`src/draft.js`) and throws away what cannot be checked.

| Guard | Where |
|---|---|
| While it writes a quote or a name it can only continue something that is in the text, letter by letter | `src/copy.js`, test `measure/test_copy.mjs` |
| The number is read from the quote by code; a quote without a number is refused | `src/numbers.js`, tests `measure/test_numbers.mjs`, `data/test_say.py` |
| Two different figures for the same thing are taken out and asked | `src/draft.js` |
| A protection counts only if the sentence speaks of one; a currency only if its code is written | `src/draft.js` |

A literal quote is not proof of a right reading. The model can still take a true figure for the wrong field, miss a fact, or miss a correction said in an unusual way. The person must see
and be able to change every field before anything is computed.

## Why lines and not one large JSON
This was a design choice made before training; a version that writes JSON was not trained, so there is no figure for how much worse it would be. The reasons: each line is short and
independent, so a bad line does not spoil the others; there is no arithmetic to do («2.4 lakh», «un tercio», «six weeks» are left to code); the model has no way to write a figure of its own;
and the answer is shorter, which is what costs time on a graphics card. That last point is measured: on the 200 kept aside the lines take 68 % of the tokens of the same answer as compact
JSON (`measure/length.mjs`).

## Origin
| | |
|---|---|
| Base | `Qwen/Qwen3-0.6B`, revision c1899de289, Apache-2.0 (allows redistribution, with the licence and a note of the changes) |
| Changes | LoRA (rank 64) merged into the weights, then 4 bits with blocks of 32; the tokens of scripts that we do not read were taken out (`train/`) |
| Graph for the browser | `onnx-community/Qwen3-0.6B-ONNX-OPT`, revision 4799e65559, with the trained weights put in its place |
| Runs with | transformers.js 4.3.2 (Apache-2.0) and ONNX Runtime Web (MIT), both served from our own folder |
| Data | `data/RECIPE.md`. All companies are invented. Helped by Gemma 4 E4B and Qwen4 35B (both Apache-2.0) for the sentences, never for the figures |
| Measures | Sealed exam of 60 businesses, run once: 79.7 % of the facts right [74.4, 84.6], 4.2 % of what it writes wrong and 9.7 % not said by the owner. Without the sector: 80.3 %, 1.9 % and 10.8 %. The rest, in `RESULTS.md` |

## Needs
A browser with WebGPU and half precision (`shader-f16`), and about 2 GB of free memory. The integrated graphics of an ordinary laptop are enough. The worker says which of these is missing; the page then offers the form.

## Not for
Rating companies, financial advice, or reading documents with many businesses in them. It was trained on messages of up to about 260 words and tables of up to 8 rows; longer texts were not measured.
It also misses more in short texts full of figures: in 60 of our own, 36 of 103 customers and suppliers were left out of the list of who buys and who sells (`RESULTS.md`, «After the reading»). It confuses a customer with a sales channel, so who buys and who sells is always asked.
