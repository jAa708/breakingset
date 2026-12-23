# Responsible use

What the program refuses to do, how the code enforces it, and the test that proves each point. `python -X utf8 docs/run_tests.py --page` runs them all.

## The AI does not give results

| It may not | What stops it | Test |
|---|---|---|
| Put a figure of its own in your company | The model marks a piece of your text. Code finds that piece and reads the number in it. If it is not there, the field stays empty | `ai/tests/hostile.test.ts`: «300 random answers: every figure that goes through can be read in the text» |
| Choose between two figures that contradict each other | The page asks you, and does not run until you answer | `ai/tests/hostile.test.ts`: «two figures for the same thing: the person decides, unless the owner already did» |
| Count an insurance that you said you do not have | A second step reads the words around each fact. It can take away and never add | `ai/tests/after-reader.test.ts`: «the case of the review: insurance denied and sales taken for cash» |
| Ask a bank or an insurer for something in your name | In a letter the request, the figures and the offers are written by hand. The model adds one paragraph, marked, with no figure and no promise | `ai/tests/adviser.test.ts`: «M14: in a letter a model writes one paragraph; the request, the figures and the offers are always by hand» |
| Say how often a blow happens | A proposal takes the frequency of the listed blow it resembles. The model does propose how hard and how long it hits, and code keeps that inside the range of the list | `ai/tests/adversary.test.ts`: «the chance is the one of the library, never the one of the model» |
| Change your result with a proposal | It counts only when you accept it | `web/tests/test_page.py`: «the blows of the AI change nothing by themselves» |

## It does not say more than it knows

| It may not | What stops it | Test |
|---|---|---|
| Turn simulated years into the chance of going bankrupt | Code refuses those words in six languages | `ai/tests/adviser.test.ts`: «CLAIMS.md: a simulated year is not a probability and nobody goes bankrupt in it, in six languages» |
| Hide a guess | Every number of a company says where it comes from, and every blow and protection carries its sources and assumptions | `core/tests/version2.test.ts`: «A1. what nobody gave is filled in, with its source, and what was given is not touched» |
| Sell a protection that only costs money | A year counts for a plan in the search only if the plan answers one of its blows or brings cash | `core/tests/core.test.ts`: «no protection wins by costing money: what cures a set answers one of its blows or brings cash» |
| Offer more credit to a company that already lives on it | The line has a ceiling, and a company that uses most of its line gets no offer | `core/tests/version2.test.ts`: «A8. the credit line: agreed in advance, its ceiling, its price, its rate, and who does not get one» |
| Send a company that is already running out to buy insurance | The answer starts with the monthly gap, four remedies with their amounts, and the advice to see the accountant that week | `core/tests/version2.test.ts`: «A11. a company that runs out with no blow gets its gap and four remedies, each checked with the engine» |

## Your figures are yours

| It may not | What stops it | Test |
|---|---|---|
| Send your company anywhere without asking | The calculation runs in your browser. Text goes to a model only after you press the button, and the page shows what goes | `web/tests/test_page.py`: «nothing is sent before the person asks» |
| Give away the names of your customers | The adversary and the adviser get labels and figures. Only the reader needs your text as you wrote it | `ai/tests/adviser.test.ts`: «M04: names and words of the owner are never sent, and the page can say what is» |
| Keep your key or your company | The key lives in the memory of the page and the company is not stored. «Copy link» puts it after the # sign of the address, a part that browsers do not send to servers | `ai/tests/providers.test.ts`: «own key: the key goes in the header and appears nowhere else» |
| Obey orders hidden in a file | Those pieces are not used, and you see them | `ai/tests/hostile.test.ts`: «an order inside a cell spoils that cell only» |
| Spend without limit in the hosted function | The highest cost of each request is reserved before the call. If it does not fit in the budget, there is no call | `api/tests/api.test.ts`: «H11: the money is reserved before the call, at the highest it can cost, and the budget is never passed» |

## It was attacked first

Before publishing, two kinds of AI tried to find what was wrong: three readers with no context, who left 133 findings, and a blind review of the code by another family of models, with 55 more. Two examples of what they changed. An insurance that the owner had denied was being counted as real. And the names of customers reached the model. Both are closed, with the tests above. The reports are in [evidence/reviews](../evidence/reviews/README.md), whole.

The «finance director» and the other readers were AI, not people. They found real mistakes, and they do not replace an accountant.

## What I left out on purpose

- Names of companies of today. The test on bankruptcies gives a score to companies that are alive, and it is not published. Only closed cases appear by name.
- Advice. The page gives a list to discuss with a bank, a broker or an accountant. The owner decides.
- A page that needs AI. Without a model you lose the reading of your own words and the search for blows that nobody listed. Everything else works.

## What it still gets wrong

- A figure that you did write can land in the wrong field. In the exam 1.3% of the facts were wrong and 4.0% had not been said by the owner. Each field shows the words it came from, so look at them before you run.
- A paragraph without figures can still say something untrue. Letters are drafts: read them before you send them.
- The lists of forbidden words catch what they hold and nothing else.
- A company that gets through nearly every year here can still go bankrupt. It happened in the test.
