# What we may say and what we may not (binding for the page, the texts, the video and the AI)

Every sentence that a judge or a user reads must fit here. Figures: `evidence/failures/resultados.md`, 107 bankruptcies within 12 months among 5,567 company-years (2,353 listed companies of
the United States, 2 to 1,000 million dollars in assets); settings fixed on 2017-2021, tested once on 2022-2024.

## We may say
1. «Using only figures that were already public, the engine ranks companies that later went bankrupt better than counting months of cash (0.78 against 0.71) and better than the Altman score (0.72).
   0.5 is a coin, 1 is perfect.» With sales of one million or more: 0.82 against 0.74 and 0.75.
2. «Two programs written separately from the same specification agree on 1,500 of 1,500 random companies.» The largest difference is 2e-14.
2b. **The headline.** «How many blows it takes to bring a company down says something real: among listed companies, those that ran out of cash with no blow at all went bankrupt within a year in 4.5 % of
   the cases; one blow, 1.4 %; two, 0.25 %; more than two, 0.14 %.» (test years; the same order in the earlier years: 3.2, 1.1, 0.36 and 0.23 %; two against more than two cannot be told apart.) Say next to it that
   95.5 % of the companies already on course to run out of cash did not go bankrupt within a year.
2c. «Sales move like those of real businesses: every simulated year is a stretch that a real business lived (29,139 bars and restaurants, checked on businesses and years never seen: 5.1 % of years down more than
   30 %, against 6.2 % in reality; assuming that next year repeats this one says 0 %).» Do not call it a forecast.
2d. We show one failure that the engine missed (InVivo Therapeutics) beside the ones it caught.
3. «How often each blow happens and how hard it hits come from published surveys and statistics, each with its source on the screen; what is an assumption says so.»
4. «We looked at the 15 closest tools: we did not find another one for ordinary companies that searches both the smallest set of blows that breaks the company and the cheapest set of protections that
   prevents it.» Always «we did not find», never «the first» or «the only».
5. The AI never writes a figure: code puts them in (tests in `ai/tests/`).
6. «On a sealed exam of 60 invented businesses in six languages, our reader got 92.5 % of the facts right and 1.3 % wrong; the same model asked directly, 80.6 % and 11.5 %. It noticed 15 of 15
   contradictions; the model alone, 8.» Facts present without being said: 4.0 % against 14.9 %. Never the practice figure (125 of 125).

## We may not say
0. «The first stress test for small companies», «only banks do this», «we invented the reverse test», «what breaks first?» (a line of Risk Sovereignty). Regulators and safety engineers already use the idea
   (reverse stress test; minimal cut set): say so.
1. That it predicts bankruptcy, or that the share of simulated years is the chance of failing. In the test, where the simulation said 98 %, 4.8 % failed. Say «of 10,000 simulated years, 7,100 survive».
2. That random blows or combinations improve the ranking of real failures: they added nothing (0.779 against 0.778). They answer another question: what would happen if.
3. That it beats a model trained on past failures: a regression on ratios does better (0.82).
4. That real companies usually fall by two blows together: in our data that was one case in 107. Public accounts do not say who the largest customer is, so that part cannot be checked with them.
5. That it was tested on small private companies: the test is on listed ones.
6. Anything about how fragile a company of today is. Only closed cases, by name only if public and past.
7. «Financial advice», «guaranteed», «approved by», or any bank's endorsement.

## Words
- «Runs out of cash» = cannot pay its bills for ten days in a row. Never «fails», «dies» or «goes bankrupt» for a simulated year: owners put in money, renegotiate or sell.
- «Of 10,000 simulated years, it gets through 7,100.» Never a percentage called chance, risk or probability of failing.

## On the page
The section «How right is it» shows the good and the bad results above, with a link to the code.
