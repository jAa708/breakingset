# Responsible use

What the program refuses to do, how the code enforces it, and the test that proves each point. `python -X utf8 docs/run_tests.py --page` runs them all.

## The AI does not give results

| It may not | What stops it | Test |
|---|---|---|
| Put a figure of its own in your company | The model marks a piece of your text. Code finds that piece and reads the number in it. If it is not there, the field stays empty | `ai/tests/hostile.test.ts`: «300 random answers: every figure that goes through can be read in the text» |
| Choose between two figures that contradict each other | The page asks you, and does not run until you answer | `ai/tests/hostile.test.ts`: «two figures for the same thing: the person decides, unless the owner already did» |
| Count an insurance that you said you do not have | A second step reads the words around each fact. It can take away and never add | `ai/tests/after-reader.test.ts`: «the case of the review: insurance denied and sales taken for cash» |
| Write in a letter that you sign | The letters are fixed texts with the figures of the engine. No model writes in them. What is not known is a marked blank | `ai/tests/letters.test.ts`: «F18: what is not known is a marked blank, and nobody gets two letters» |
| Suppose who buys from you and who sells to you | The page starts at «Choose», with your own words beside it, and does not run until you answer | `web/tests/entry.test.ts`: «the review: every line with its words, and the trade, the sales and the loans never taken by themselves» |
| Lose a figure that you wrote | Every figure that no line uses is listed, and you say where it goes | `web/tests/entry.test.ts`: «what the small reader could not place has a list with its places, and goes where the person says» |
| Choose what you are asked | The engine tries every field that you did not give and asks the one that moves your result most. Code words it | `ai/tests/interviewer.test.ts`: «asks first the field that moves the survival most» |
| Say how often a blow happens | A proposal takes the frequency of the listed blow it resembles. The model does propose how hard and how long it hits, and code keeps that inside the range of the list | `ai/tests/adversary.test.ts`: «the chance is the one of the library, never the one of the model» |
| Change your result with a proposal | It counts only when you accept it | `web/tests/test_page.py`: «the blows of the AI change nothing by themselves» |
| Give the days or the money of a cause | A model says which one thing would bring two blows that the engine had already found. The size is the one of the list, and the engine looks for the days one by one | `ai/tests/cause.test.ts`: «no figure of the model is played or shown: only whether a customer stops or buys less» |
| Say that an AI looked at your company | The causes for a company of your own were written beforehand for its trade, and the page says so. The engine plays them now with your figures, on your device | `ai/tests/library.test.ts`: «in 55 companies: what is shown is fatal alone, inside what it was read for, with the names of that company and a question» |
| Pass a good story for a fact | Each cause has a public page about its link, or the words «not checked», a question for the owner, and two equal buttons: it could happen here, or not here. It counts only with the first | `ai/tests/cause.test.ts`: «a source is of its own cause and of no other» |
| Pass a recorded answer for a live one | The models that propose blows and causes do not run in the page. The examples show ideas recorded on 23 December and causes recorded on 25 December, with their date and their model, and the engine plays them live. With a company of your own, no model is asked unless you connect one: the causes come from a library that says when it was written | `web/tests/test_page.py`: «Without a model, the six examples show ideas that were kept, and say so» |

## It does not say more than it knows

| It may not | What stops it | Test |
|---|---|---|
| Turn simulated years into the chance of going bankrupt | Code refuses those words in six languages | `ai/tests/figures.test.ts`: «CLAIMS.md: a simulated year is not a probability and nobody goes bankrupt in it, in six languages» |
| Promise what it did not try | Every pair on 1,369 combinations of dates, and the page says so: «at least» these pairs, and none found on the dates tried | `core/tests/version4.test.ts`: «the four witnesses of the judge: each blow gets through alone, the two together do not, and the triangle says so» |
| Decide with what has not happened yet | The owner of the simulation cuts wages with what is known that day | `core/tests/version3.test.ts`: «1. no day before a blow depends on it: every blow and every pair of the library, in the six examples» |
| Call useful a protection that does harm | Each one is judged on every year, with the years that it sinks beside the ones that it saves | `core/tests/version3.test.ts`: «32. a protection on its own is judged by every year: what it saves, what it sinks and the difference» |
| Ask for money that would not be enough | The letter for a credit tells a year in which, with that money, no payday is missed on any date tried, and that came at least ten times in the 10,000. If there is none, the letter is not written, and the page says why | `ai/tests/letters.test.ts`: «F14 with the whole search: the year of each letter for a credit misses no payment with the plan, is not a rare one, and what is not written has its reason» |
| Tell a guess to a bank as a fact | A figure that nobody gave is a blank to fill, or an estimate that asks to be confirmed. A bridge is said to be paid back only if the money of that year does it, without using more of the credit line than today | `ai/tests/letters.test.ts`: «a figure that nobody gave is never told as a fact: a blank when it is a guess, and an estimate to confirm when it is worked out from one» |
| Say to a bank that a blow is stronger or weaker than it came | The letter says in how many of the 10,000 years it came, and from the count of the engine if it was always, almost always or never weaker than the one it describes | `ai/tests/letters.test.ts`: «how strong it was the times that it came is what the engine counted, with the rule of the page, and nothing when it is not known» |
| Hide a debt from a bank | The letter says every debt that the page knows, what would be owed at the end and what is not counted. Above it: «Check that everything is true, and fill in the blanks, before you sign it» | `ai/tests/letters.test.ts`: «F15: a letter to a lender opens with what is good, says every debt and what is not counted, and the owner is warned» |
| Hide the price of a plan | The headline is the money that is asked for. Under it: the fee, the interest, what is owed at the end, the years that it loses and the ones that still miss a payday | `core/tests/version5.test.ts`: «F3 with a plan, both counts and how many of the saved ones still miss a payment: the same as living every year with it» |
| Call it a recovery while somebody waits | It says since when the owner is not paid, what was not bought and how much tax is still owed | `core/tests/version4.test.ts`: «a year that recovers says at what price: the owner, the machines, and the tax that is still owed and taken off» |
| Hide a guess | Every number of a company says where it comes from, and every blow and protection carries its sources and assumptions | `core/tests/version2.test.ts`: «A1. what nobody gave is filled in, with its source, and what was given is not touched» |
| Sell a protection that only costs money | A year counts for a plan in the search only if the plan answers one of its blows or brings cash | `core/tests/core.test.ts`: «no protection wins by costing money: what cures a set answers one of its blows or brings cash» |
| Offer more credit to a company that already lives on it | The line has a ceiling, and a company that uses most of its line gets no offer | `core/tests/version2.test.ts`: «A8. the credit line: agreed in advance, its ceiling, its price, its rate, and who does not get one» |
| Send a company that is already running out to buy insurance | The answer starts with the monthly gap, four remedies with their amounts, and the advice to see the accountant that week | `core/tests/version2.test.ts`: «A11. a company that runs out with no blow gets its gap and four remedies, each checked with the engine» |

## Your figures are yours

| It may not | What stops it | Test |
|---|---|---|
| Send your company anywhere without asking | The calculation runs in your browser. Text goes to a model only after you press the button, and the page shows what goes | `web/tests/test_page.py`: «nothing is sent before the person asks» |
| Read what is hidden in your spreadsheet | Hidden sheets, rows and columns are not read, and the page counts them. Before anything of a file goes to a model you see the exact text and press «Send it» | `web/tests/entry.test.ts`: «26 nothing goes to a model before it is shown exactly, and what is shown is what goes» |
| Give away the names of your customers | The adversary and the one cause get labels and figures, and never a name. Only the reader needs your text as you wrote it, and the one of the page reads it inside your browser | `ai/tests/adversary.test.ts`: «M04: no name and no word of the owner leaves: labels, figures, and words of our closed lists» |
| Keep your key or your company | The key lives in the memory of the page and the company is not stored. «Copy link» puts it after the # sign of the address, a part that browsers do not send to servers. Whoever has the link, or the printed report, can read it, and the page says so | `ai/tests/providers.test.ts`: «own key: the key goes in the header and appears nowhere else» |
| Send your words to the hosted function | It is optional and off. It has no code that could receive a text of yours: only labels, sizes and pairs, which the page shows before sending | `api/tests/api.test.ts`: «H3: what the owner writes has no way to the hosted model, whatever they agreed to» |
| Obey orders hidden in a file | Those pieces are not used, and you see them | `ai/tests/hostile.test.ts`: «an order inside a cell spoils that cell only» |
| Spend without limit in the hosted function | The highest cost of each request is reserved before the call. If it does not fit in the budget, there is no call | `api/tests/api.test.ts`: «H11: the money is reserved before the call, at the highest it can cost, and the budget is never passed» |

## It was attacked first

Before publishing, fifteen AI reviewers tried to find what was wrong and left 563 findings: three readers with no context, two blind reviews of the code, four judges and six visitors of the page. Three examples of what they changed. An insurance that the owner had denied was being counted as real. The hidden sheets of a spreadsheet reached the model. And a letter asked a bank for money that was not enough. The three are closed, with the tests above. The reports are in [evidence/reviews](../evidence/reviews/README.md), whole.

**No person has reviewed it yet.** The «finance director» and the other readers were AI. They found real mistakes, and they do not replace an accountant.

## What I left out on purpose

- What the page would say of a company of today. The test on bankruptcies gives a score to companies that are alive, and it is not published. By name there are only closed cases, and well-known companies told by one past public event with its source.
- The names of ten of the twelve real companies that ran into insolvency, because some of their businesses go on under other owners.
- The word «agent». A model that saw what the engine said did no better, so it is asked once.
- Advice. The page gives a list to discuss with a bank, a broker or an accountant. The owner decides.
- A page that needs AI. Without the small model, your own company loses the reading of your words, and the form does the same job. The ideas of «A reason nobody listed» are recorded and only for the examples. The causes of «One cause, two blows» were written beforehand. Everything else works.

## What it still gets wrong

- The small model of the page misses facts and gets some wrong. In the exam it missed 107 of the 644 that the owners said, and of the 596 that it wrote, 25 were wrong and 58 had not been said. Short texts go worse. It is there because nothing you write leaves the computer. Each line shows the words it came from, and nothing is used until you have answered the trade, the total sales, each loan, and who buys and who sells. The money in the bank is never guessed: if it was not read, it is asked.
- With a large model the same reader missed 40 of the 644. Of the 629 that it wrote, 8 were wrong and 25 had not been said.
- **The advice has not been tried on real companies.** The page says it before the letters.
- A letter can be true in every figure and still be a bad idea to send. A bank can use it to review the credit that you have today, and the page warns you.
- The letters are in English and in Spanish, and nobody who speaks Spanish and works with companies has read the Spanish ones. They are marked as a draft. The other four languages were taken out for that reason. The reader of your words keeps its six.
- The list of blows does not have a lender that calls in its loan. Among twelve real companies that ran into insolvency, a lender did that or took over in five.
- A cause can sound right and be wrong. Two AI readers believed the ones that are shown, and nobody of the trade has read them. The two are the same models that wrote them.
- The library knows the trade and not the company. A cause for one kind of company is found by the words of yours, and that can miss.
- The prices of credit and insurance are mostly of the United States and the United Kingdom, and each one says it.
- The lists of forbidden words catch what they hold and nothing else.
- When you do not give the balance of a loan, its interest is not counted in what the company earns in the year. The payments are.
- It does not simulate growth. If twelve months of sales rise all year, it asks whether that is your season, and for a company that grows its answer does not hold.
- A company that gets through nearly every year here can still go bankrupt. It happened in the test.
