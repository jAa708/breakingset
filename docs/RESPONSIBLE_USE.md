# Responsible use

What the program refuses to do, how the code enforces it, and the test that proves each point. The tests run with `node --test ai/tests/*.test.ts api/tests/*.test.ts`. Those of the page are in `web/tests/test_page.py`.

## The AI does not write figures

| It may not | What stops it | Test |
|---|---|---|
| Put a figure of its own in your company | The model marks a piece of your text. Code finds that piece and reads the number in it. If the piece is not there, the field stays empty and is shown as missing | `ai/tests/hostile.test.ts`: «300 random answers: every figure that goes through can be read in the text» |
| Choose between two figures that contradict each other | The field stays open and the page asks you | `ai/tests/hostile.test.ts`: «two figures for the same thing: the person decides, unless the owner already did» |
| Write a figure in a letter or a summary, in digits or in words | It writes a hole such as `{{S1}}` and code fills it. A text with any other number is refused, asked for once more, and then replaced by one written by hand | `ai/tests/adviser.test.ts`: «summary in six languages and six letters: whole, and with no figure outside the facts» |
| Say how often a blow happens | A proposal takes the frequency of the listed blow it resembles. The model does propose how hard and how long it hits, and code cuts both to the range of that blow | `ai/tests/adversary.test.ts`: «the chance is the one of the library, never the one of the model» |
| Change your result by proposing a blow | The proposal is marked «proposed by the AI, judged by the engine» and counts only if you accept it | `web/tests/test_page.py`: «the blows of the AI do not change the reading» |

## It does not say more than it knows

| It may not | What stops it | Test |
|---|---|---|
| Turn simulated years into the chance of going bankrupt | Code refuses those words in six languages. The page says «of 100 years» and never gives a percentage of failing | `ai/tests/adviser.test.ts`: «CLAIMS.md: a simulated year is not a probability and nobody goes bankrupt in it, in six languages» |
| Hide a guess among your figures | Every number says where it comes from: your words, a cell of your file, a typical figure of the sector, or your own change | `ai/tests/company.test.ts`: «an empty Draft still gives a whole Company, all of it marked as typical» |
| Hide a guess among the sources | Every blow and every protection carries its sources and its assumptions | `core/tests/core.test.ts`: «data: every blow and every protection has its sources, its reasons and its arithmetic» |
| Sell a protection that only costs money | A plan gets credit only for years that hold a blow it answers, unless it brings cash | `core/tests/core.test.ts`: «no protection wins by costing money: what cures a set answers one of its blows or brings cash» |
| Accuse a real customer of yours | Words of blame about a named customer are replaced by a sentence written by code | `ai/tests/adversary.test.ts`: «no invented accusation about a named customer reaches the screen» |

## Your figures are yours

| It may not | What stops it | Test |
|---|---|---|
| Send your company anywhere without asking | The calculation runs in your browser. Text goes to a model only after you press the button, and the page says where it goes | `web/tests/test_page.py`: «nothing is sent before the person asks» |
| Keep your key or your company | The key lives in the memory of the page. The company is not stored. «Copy link» puts it after the # sign of the address, a part that browsers do not send to servers | `ai/tests/providers.test.ts`: «own key: the key goes in the header and appears nowhere else» |
| Obey orders hidden in a file | Those pieces are not used, and you see them | `ai/tests/hostile.test.ts`: «an order inside a cell spoils that cell only» |
| Use the hosted function for something else | It accepts four jobs and their variables, never a free message. It counts visitors by a code that changes every day and keeps no address | `api/tests/api.test.ts`: «only the four jobs, only their variables: no messages, no model, no prompt of the visitor» |

## What I left out on purpose

- Names of companies of today. The test on bankruptcies gives a score to companies that are alive, and that table is not published. Only closed cases appear by name.
- Advice. The page shows what a protection does in the simulation and what it costs. Whether to take it is for the owner to decide, with an accountant or a bank.
- A page that needs AI. Without a model you lose the reading of your own words and the search for blows that nobody listed. Everything else works.

## What it still gets wrong

- A figure that you did write can land in the wrong field. In the exam 1.3% of the facts were wrong and 4.0% had not been said by the owner. Each field shows the words it came from, so look at them before you run.
- A letter without a wrong figure can still say something untrue. Letters are drafts: read them before you send them.
- The lists of forbidden words catch what they hold and nothing else.
- A company that looks safe here can still fail. It happened in the test ([EVIDENCE.md](EVIDENCE.md)).
