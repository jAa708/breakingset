# What we may say and what we may not (binding for the page, the texts, the video and the AI)

Every sentence that a judge or a user reads must fit here. Main evidence: `evidence/private-companies/RESULTS.md` (5,818 companies of Poland, 403 of them bankrupt within a year, more than nine in ten small or medium, accounts worked back from ratios; one run, plan sealed before),
`evidence/real-engine/RESULTS.md` (5,567 yearly accounts of 2,353 listed companies of the United States, outside finance, with 2 to 1,000 million dollars in assets; 107 filed for bankruptcy within 12 months, in six of them a main subsidiary; test years 2022 to 2024; three runs, 0.769, 0.768 and
0.764, each with its plan committed before, because errors of the program were corrected in between: the page uses the third), `evidence/failures/` (an earlier, simpler program), `evidence/sales/`, `evidence/reader-exam/`.

## We may say
1. **Small companies.** The sentence of `evidence/private-companies/for_page.json`, whole: of a pair of companies, one that went bankrupt within a year and one that did not, it points at the right one 76 times in 100; counting how many months of bills it has in cash, 61; how many months cash lasts at the pace it is being lost, 74, and the Altman
   score, 77: no advantage over these two could be shown; a formula trained on past bankruptcies, 80. Always with «accounts worked back from ratios», at least once in each text. The steps by blows hold there too (none 32.5 %, one 4.6 %, two or more 2.8 %), in a set made with one bankrupt in fourteen: never as a frequency of real life.
1b. **Listed companies.** «It ranks companies that went bankrupt better than counting months of cash (0.76 against 0.71) and better than the Altman score (0.72). A formula trained on past bankruptcies does better: 0.82. 0.5 is a coin, 1 is perfect.» All four figures together, always, and never without 1 beside it.
2. **The headline.** «Companies that ran out of cash with no blow went bankrupt within a year in 4.5 % of the cases; with one blow, 1.4 %; with two or more, 0.2 %.» (88 of 1,941; 14 of 1,030; 5 of 2,596; the same order in the reports of 2017, 2018, 2019 and 2021: 3.1,
   1.1 and 0.3 %.) Next to it: 95.5 % of the companies already on course to run out did not go bankrupt within a year, and sorting by months of cash alone gives 4.1, 1.3 and 0.6 %.
3. «Two programs written separately from the same text agree on the cash of every day in 3,600 of 3,600 random companies.» The largest relative difference is 2e-13. The searches (worst cases, pairs, sets of three, plans) were compared on 78 companies: say that.
4. «Every simulated year follows a stretch lived by a real business: 35,914 stretches, seven in ten from bars and restaurants of Texas (their drinks), the rest from listed firms of Taiwan, car services of New York and liquor stores of
   Oregon.» On 3,390 businesses never seen, as the program is today: 5.4 % of simulated years down more than 30 %, 6.2 % in reality, a formula with 12 numbers 5.8 %, repeating this year 0 %. «A little kinder than reality.»
   A month never sells more than 1.5 times the normal month: an assumption of ours; 4.45 % of the real months of that exam do, and with a higher limit the error of the exam is 2 to 3 % smaller: say it on the evidence page.
5. «How often each blow happens and how hard it hits come from published surveys and statistics, each with its source on the screen; what is an assumption says so.»
6. The closest tools, three or four, in a small table with their address: for whom, how the blows are chosen, whether they look for the remedy; «from their public pages». «We did not find another one for ordinary companies that searches both» may be said once, beside the table. Never «the first» or «the only».
7. The AI never writes a result: the engine does (tests in `ai/tests/`). The adversary proposes sizes and days, inside the range of the library, and the page says so.
8. «On a sealed exam of 60 invented businesses in six languages, our reader got 92.5 % of the facts right and 1.3 % wrong; the same model asked directly, 80.6 % and 11.5 %. It noticed 15 of 15 contradictions; the model alone, 8.» Facts
   present without being said: 4.0 % against 14.9 %. Never the practice figure (125 of 125).
8b. The small reader that runs inside the browser (0.6B, trained by us, 309 MB, only downloaded if the person asks): «On the same sealed exam, run once: 79.7 % of the facts right, 4.2 % wrong, 9.7 % of what it wrote was not said by the owner; 11 of 15 contradictions. Nothing of what you
   write leaves the computer.» So it is a helper after the form, and the page asks for the trade and for the total sales. About 9 seconds for 90 words on the integrated graphics of one laptop. Never «as good as the large model»; never the figures of our own test texts (91.8 %, 89.6 %) in the page, the form or the video.
9. One bankruptcy that it ranked in its riskiest tenth (Tattooed Chef) and one it missed (InVivo Therapeutics), together.

## We may not say
0. «The first stress test for small companies», «only banks do this», «we invented the reverse test», «what breaks first?» (a line of Risk Sovereignty). Regulators and safety engineers already use the idea (reverse stress test; minimal
   cut set): say so.
1. That it predicts bankruptcy, or that the share of simulated years is the chance of failing. Where all 10,000 years ran out, 4.3 % went bankrupt.
2. That the random years, the random blows or the combinations improve the ranking of real failures: one average year does as well (0.767 against 0.764 on the listed ones). They answer another question: what would happen if.
3. That it beats a trained formula, or Altman in each year taken alone. **Any lead over Altman or over months of cash at their pace in small companies.** That it says more than «already running out» there: among the ones that get through an average year Altman does better (0.69 against 0.63).
4. That real companies usually fall by two blows together: one of the 107 needed exactly two. Public accounts do not name customers or suppliers, so those blows could not be tried there.
5. That it was tested on real accounts of small companies: they were worked back from ratios, with a typical split of costs. That it was tested on what the page is about, large customers, key suppliers or credit lines: neither set has them. That it was tried by owners: nobody has, yet.
6. Anything about how fragile a company of today is. Only closed cases.
7. That it simulates growth: twelve months are read as a season, and when they rise all year the page asks and does not run until somebody says that it is one.
8. «Financial advice», «guaranteed», «safe», «approved by», or any bank's endorsement. The readers and the finance director who reviewed it were AI readers: if they are mentioned, say so.

## Words
- The bankruptcy tests are «historical tests of order»: they do not check dates, amounts, letters or advice. «5,567 yearly reports of 2,353 companies». «No clear difference» with Altman, not «a draw». Beside it: among companies that get through an ordinary year Altman does better (69 against 63).
- «This advice has not been tried on real companies» goes before the letters, and once in each text.
- By language, the sealed exam of the small reader: Spanish 87, Portuguese 84, French 82, English 80, Hindi 75, German 67. Short texts go worse. Never «best in English».
- Pairs: «at least 34», «no failure found on the dates tried»; never «safe» of a pair or a square. With a plan, always the same and the new: «13: 7 of the same and 6 that we had not found before». «New» is not said of a pair. On every day of the year the haulier has 37 and not 34: the page tries 37 start days for each blow.
- The 2,353 companies of the United States are companies that file their accounts with the regulator (SEC): most of them listed, about one in ten over the counter. The Altman score is the Z'' of 1995. The sales of Texas are of places that serve drinks, mostly bars and restaurants. Say each once in each text.
- A letter for a credit line names only a year that came at least ten times in the 10,000 and in which, with that money, no payday is missed on any date tried. The haulier: «sales fall and premises closed», 109 of 10,000.
- The headline of a plan is what is asked for («€176,000 more credit»), then its fee, its interest and what is owed at the end («226 of the 228 saved years end owing €153,000 on average»). «Usually» only when it is more than half.
- The AI has TWO jobs: it reads the owner's words (it marks, code reads the number, the person checks each line) and it proposes blows. The question is chosen by the engine; the letters are fixed texts with the figures of the engine. «Never writes a number» is said only beside the text already read, and never of the blows, whose size and days it proposes.
- Two dates: the first payday that cannot be paid in full, and ten days in a row without money.
- Never «the best plan», «the cheapest plan» or «the smallest set» as something proved: «the best we found up to that price», «the smallest we found, on the dates tried».
- «Runs out of cash» = cannot pay its bills for ten days in a row. Never «fails», «dies» or «goes bankrupt» for a simulated year: owners put in money, renegotiate or sell. If it recovers within the year, say so.
- «Gets through 95 of 100 simulated years; in 91 it misses no payday», both together always; «between 87 and 96 if blows are more or less frequent». With a plan, also how many of the years that it saves still miss a payday (76 of 228 with the larger credit line). A year with a plan that ends with bills unpaid is never «saved» alone, nor green. Never a percentage called chance, risk or probability of failing.

## On the page
The section «How right is it» shows the good and the bad results above, with a link to the code.
