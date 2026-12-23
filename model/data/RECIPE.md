# Where the training examples come from

Every figure is drawn by a program. A language model may write the sentences around it, never the figure, and a second program (the same code the page
uses) checks that each quote is in the text, letter by letter, and that the number read from it is the one that was drawn. What does not pass is not used.

| Step | Script | What it does |
|---|---|---|
| 1 | `facts.py` | Draws a company: sector, currency, sales, customers, suppliers, loans, months… and how each figure is written («84,000 a month», «saadhe teen lakh», «un tercio», «ein Zehntel», «2.4 lakh har mahine»). It also decides what makes the case hard: a corrected figure, two figures that disagree, a figure the owner does not have, amounts that are about something else, a table with some of the facts |
| 2 | `langs.py`, `hand.py` | Written by hand: numbers, periods, shares, lengths of time, months, table headings and sentence patterns in English, Spanish, Portuguese, French, German, Hindi and Hinglish |
| 3 | `ask_pieces.py` | Vocabulary by sector, invented names, side remarks and more sentence patterns, asked from Qwen4 35B (shared server) and Gemma 4 E4B (local) |
| 4a | `texts.py`, `compose_texts.py` | Messages put together by code from the patterns, with side remarks in between, lower case or without accents in some |
| 4b | `write_texts.py` | Whole messages written by Gemma 4 E4B or Qwen4 35B from a sheet of facts with the pieces that must appear letter by letter. If the writer changed a piece («treinta y cinco por ciento» for «35 %») it is found again by its value, only when a single number of the text fits |
| 5 | `check_data.mjs` | Rebuilds the draft from the target lines with `src/draft.js` and compares it with the drawn facts; throws away texts with amounts or shares nobody asked for, in another language, or without the trade |
| 6 | `build.py` | Puts 200 aside and removes from training whatever shares a name or eight words in a row with them |

**The 200 kept aside** are written by Qwen4 35B from another sheet (`sheet_b` in `texts.py`): other instructions, other glosses for each fact, other styles, and names
from a reserved fifth of the lists. They are never trained on. They share the program that draws the facts, so they are easier than texts by a stranger: the
exam in `ai-exam` (another author, sealed) is the test that counts.

**Two rounds.** First: 4,700 examples, two epochs. After reading its mistakes on the development cases, Gemma wrote more messages (`write_texts.py --hint 0.6`) where the trade is only hinted at, with a second
question to the model to make sure the sector can still be known, and with other ways of correcting a figure. Second round: 6,923 examples in all (the few longer than 2,048 tokens are left out in both rounds), 1.25 epochs more, starting from the first adapter. 120 messages
that neither round trained on (`val.jsonl`) decided between the two.

```
train_lora.py hf/Qwen3-0.6B data/train_v1.jsonl runs/q06_v1 --epochs 2 --lr 3e-4 --rank 64
train_lora.py hf/Qwen3-0.6B data/train_v2.jsonl runs/q06_v2 --adapter runs/q06_v1/step-936 --epochs 1.25 --lr 2e-4 --rank 64
export_onnx.py runs/q06_v2/merged web/models/Qwen3-0.6B-ONNX-OPT web/models/reader
pack.py web/models/reader web/lib web/files --texts data/aside.jsonl data/val.jsonl data/train_v2.jsonl
```
The base weights and the first adapter were deleted to free disk; the merged model in half precision and the last adapter are kept in the workshop folder, with both training sets.

Seeds: composed 200000 and 300000 on, Gemma 1000 and 20000 on, Qwen4 35B 600001 on, kept aside 900001 on. `python test_say.py 4000` checks that the page's number reader reads back every way of writing a figure.
The exam's sealed cases were not opened. Its 12 development cases were read to learn the format and are only used to measure.
