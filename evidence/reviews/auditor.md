# The auditor: is version 1 honest?

The reviewer is an AI asked to audit the honesty of the page before it was published. Nobody told it what was thought to be wrong. It saw `CLAIMS.md`, the evidence, the data, the code of the page and its photos, the scripts of the first test on bankruptcies and
its table of companies, and it opened sources on the web. The text is the reviewer's own. What was taken out, names of living companies and paths of a computer, is marked with [square brackets].

It delivered 30 findings: 3 kill, 20 hurt and 7 scratch. Its own closing line said 31; the list has 30.

## First impression

The arithmetic is honest: every bar, score and count I recomputed matches to the last digit. The problem is what the figures are said to describe. The 0.78 and the four bars come from a different, monthly program with 7 blows, not the engine a visitor has just used. The «29,139 bars and restaurants» are not what the simulated years are made of, and the page's own step 2 says so. The headline «it takes 2 blows» sits above a bar saying that 79 of 100 broken years needed one blow or none. A careful judge would find these three in ten minutes. All three can be fixed with words.

## Findings

### Kills

**1.** Step 5: «This test 0.78», the four bars, «The engine saw only figures...»; report page 2, «this test scores 0.78»; CLAIMS.md 1 and 2b

- What: The program tested against the 107 bankruptcies is not the program of the page, and nothing says so.
- Evidence: evidence/failures/scripts/motor.py is monthly, with 7 blows whose sizes and frequencies are assumptions, sales as a random walk, all blows in month 1, and it breaks when month-end cash falls below zero. The page's engine is daily, with 15 blows, stretches of real sales, «bad case one in ten on its worst day», and it breaks after ten days without paying. A search of CLAIMS.md, PAGE_SPEC.md, resultados.md, core/README.md and engine/README.md found no sentence that discloses it.
- Fix: Label the chart «A simpler monthly version of this test, made for yearly accounts» and add one line: «The daily engine of this page was not run on these companies: yearly accounts do not hold what it needs». Make the same change in the report, the evidence page and CLAIMS.md 1 and 2b.

**2.** Step 2, photo 03: «It takes 2 blows to bring it down»

- What: The large figure contradicts the bar under it. Most of the years that ran out needed fewer than two blows.
- Evidence: Same screen: «How many blows it took, of every 100 of them: 53 no blow, 26 one blow, 14 two, 7 three or more». The «2» comes from a search with flat sales (core/src/sets.ts runs on run.state.flat; data/README.md says so). The page says only «No blow brings it down alone».
- Fix: Say it in the note beside the figure: «With normal sales, no blow brings it down alone; 27 pairs do. In 53 of 100 of the years that ran out, weak sales were enough.»

**3.** Step 5: «Every simulated year is a stretch that a real business lived: 29,139 bars and restaurants, checked on businesses and years never seen»; also evidence.ts and CLAIMS.md 2c

- What: False as written. The years do not come from 29,139 bars and restaurants, that is not the number checked, and the Texas data is not their full sales.
- Evidence: data/sales/library.json holds 35,914 stretches: 25,115 Texas, 8,310 listed firms of Taiwan, 1,499 New York car services (trips, not money) and 990 Oregon liquor stores. Step 2 of the first example says «33 listed carriers of Taiwan and 547 car services of New York». 29,139 is the Texas panel with 36 months or more; the exam used 6,000 futures of 3,390 businesses. The research states as «the most important limit» that the Texas figure is liquor, wine, beer and cover charge, not food.
- Fix: «Every simulated year follows one of 35,914 stretches lived by real businesses: seven in ten are bars and restaurants of Texas (their sales of drinks), the rest listed firms of Taiwan, car services and liquor stores. Checked on 3,390 Texas businesses never seen.»

### Hurts

**4.** Step 5, «What it cannot do», fourth point

- What: Only half of the bad result is told: the page admits that random blows add nothing, but not that the thousands of years add almost nothing either.
- Evidence: resultados.md, answer 3: «The thousands of random futures and the random blows add almost nothing to the ranking». One average future with no chance scores 0.763 against 0.779. The page's button is «Run 10,000 years».
- Fix: Change the point to: «Neither the random blows nor the thousands of years improved that ranking much: one average year scores 0.76.» Add 0.76 to the ruler.

**5.** Step 5, left chart (the headline)

- What: The bars have no comparison, so they look like a merit of counting blows. Months of cash alone draws almost the same picture.
- Evidence: My own calculation on the clean table, companies sorted by months of cash and cut into the same four group sizes: 3.98, 1.39, 0.51 and 0.55 %. The trained model gives 4.54, 0.99, 0.25 and 0.28 %. The page shows 4.5, 1.4, 0.25 and 0.14 %.
- Fix: Draw a thin mark of months of cash on each bar, or add one line: «Sorting by months of cash gives 4.0, 1.4, 0.5 and 0.6 %.»

**6.** Step 5: bold line «The more blows a company could take, the fewer went bankrupt» and the third bar

- What: The slope is stated as a rule over four steps, but the third bar is a single company, and one blow against two is not clear either. The page admits only the last pair.
- Evidence: Two blows: 1 of 393, interval 0.04 to 1.43 %, which contains both neighbours. Fisher test of one against two: p = 0.08 in the test years and 0.13 in the fit years. resultados.md calls clear only the steps «none to one» and «one to more than two».
- Fix: Join the last two bars («Two or more: 4 of 2,573, 0.16 %») or draw the intervals. Change the bold line to «Companies already on course to run out went bankrupt three times as often as those that needed one blow».

**7.** Step 5, «One it caught, one it missed»: Tattooed Chef

- What: By the evidence's own definition it was not caught, and the simple rule pointed at it more strongly.
- Evidence: resultados.md uses «caught» for the riskiest 10 % and says of the eight cases «None of them was in the riskiest 10 %». casos.json: riskier than 88 % by the simulation, 94 % by months of cash, 93 % by the trained model. It had 0.8 months of cash left.
- Fix: Retitle «One it ranked high, one it missed» and add «counting months of cash also pointed at it». Say that 27 of the 107 were in its riskiest tenth, against 45 % for the trained model.

**8.** Step 5, «Sales that really happened»: 6.2 %, 5.1 %, 0 %

- What: The only rival shown is the weakest one. Others came closer to reality and are not mentioned.
- Evidence: the study of sales, section 3, same exam: a formula with 12 numbers gives 5.8 %, boosting 5.7 %, a small network 5.6 %, and the chosen method 5.1 %. The 0 % is «repeat last year plus noise». The research says openly that the network won on loss; the page does not.
- Fix: Add a bar «A formula with 12 numbers, 5.8 %» and the words «our years are a little kinder than reality».

**9.** Step 5 and evidence page: 5.1 %, 6.2 %, 0 %, 29,139

- What: These figures have no published evidence, and the exam was run on other settings than the product.
- Evidence: evidence/ holds only failures/ and reader-exam/; the sales research is outside the repository. data/README.md and core/src/sales.ts: the exam used the 200 nearest stretches, the product uses 400. Neither the page nor CLAIMS.md says it.
- Fix: Copy the sales resultados.md and its scripts to evidence/sales/, link it, and add «checked with 200 stretches; the page uses 400».

**10.** Step 5, note beside 107: «The engine saw only figures that were already public»; CLAIMS.md 1

- What: Too absolute. The variability comes from quarterly figures as last filed, sometimes corrected later, and a few rows read a quarter that had not closed.
- Evidence: resultados.md, Limits: «Quarterly history comes from the last filed value of each quarter, not always the original». 68 % of the test rows use their own quarterly history. In 04_universo.py an October year-end takes the calendar fourth quarter, so it reads the quarter that ends in January: 46 rows, 34 with own quarters, none bankrupt. Without October the score is 0.7785, so the result does not move.
- Fix: «The engine saw the yearly accounts as first published; how much sales vary comes from quarterly figures as last filed.» Correct October in the script or list it as a limit.

**11.** Step 5, «Two programs, one answer»

- What: The condition is lost. The two programs agree on the daily cash of one future, not on the answers the page gives.
- Evidence: evidence.ts says «the same daily cash»; step 5 does not. engine-check/QUESTIONS.md: «protect and exact ... are not in the files», pairs between two suppliers are «not seen at all», and only 6 companies for each of 3 seeds compare the many-years search. The page searches sets and plans with its own code in core/src, which has no second program.
- Fix: «...agree on the cash of every day in 1,500 of 1,500 random companies.» Add «The search for the cheapest plan was not checked this way.»

**12.** Report page 2, «How far to trust it»: «How often blows happen comes from published surveys and statistics»

- What: Not true for all. Three of the 15 yearly chances and eight of the 15 sizes are the project's own assumptions.
- Evidence: data/blows.json, confidence.per_year = assumption for supplier_fails (10 %, «is ours»), key_person (8 %, «is ours») and platform_closed (borrowed from bank accounts). confidence.size = assumption for eight blows. CLAIMS.md 3 requires «what is an assumption says so».
- Fix: «Twelve of the 15 yearly chances come from published surveys and statistics; the other three, and about half of the sizes, are assumptions, marked as such on the page.»

**13.** Step 3, «Supermarket pays late»: 15.15 of 100 years, 73 days late, both tagged «from surveys»

- What: The chance and the size measure different things, so the blow behind the first example is far more frequent than its source for that size.
- Evidence: The chance comes from «28 % of SME employers call late payment a problem», an opinion, split over two customers. The size comes from large payers that slowed by 15 days or more, and the same file says that happens to 4.25 % of them a year. 15.15 % is 3.6 times that. The report prints «about once in 7 years, 73 days late».
- Fix: Use 4.25 % per customer for that size, or tag the chance «assumption: between 4 % (measured) and 28 % (firms that call it a problem)».

**14.** Choice of a model (doors.js): «It never writes a figure: the engine does»; step 3, «A blow nobody listed», photo 12; CLAIMS.md 5

- What: The model does supply figures: the size and the days of each blow that it proposes. They decide the verdict and enter the 10,000 years if accepted.
- Evidence: ai/prompts/adversary.md: «Give a size and a duration». ai/src/adversary.ts reads raw.size and raw.duration_days and only cuts them to a range that reaches the maximum, not the one-in-ten case used for the 15 blows (late payment 133 days against 73, cyberattack 52 days of sales against 6). Photo 12 shows «claims 40 days of sales. Runs out on 1 January, on its own» and «4 of 4 broke it».
- Fix: Cut the proposals at the one-in-ten size. Write under each one «size and days proposed by the AI, inside the range of the library», and change the sentence to «It never writes a result: the engine does».

**15.** First screen, «How many bad years would this company get through?», and the page description, «ten thousand bad years»

- What: The years are ordinary years with their usual luck, not bad years, and a common crisis is left out without saying it. «95 of 100» reads as surviving 95 % of bad years.
- Evidence: Blows are drawn at their yearly chance, and the sales library leaves out the pandemic months. The crisis switch exists in the core and is off. No file of web/ mentions crisis, pandemic or 2020. core/SANITY.md: the restaurant gets through 97 % of the years, and 45 % in a year like 2020.
- Fix: «How many of 10,000 simulated years would this company get through?» Add to step 2: «Years like 2020 are not among them», with the switch if there is time.

**16.** Step 5: «107 real bankruptcies»

- What: At least five of the 107 are filings of a subsidiary only; the listed company itself did not file that day.
- Evidence: Texts of the filings [a file of the workshop]: [five companies, one of them with the words «Neither the Company nor any other direct or indirect subsidiary... has filed»]. notas.md declares two of them as accepted, not the other three, while it dropped others for being minor subsidiaries. Without the five: 0.777 against 0.704 and 0.7145, so the order holds.
- Fix: Add to the limits: «In at least five of the 107 the filing was of a main subsidiary; without them the scores are the same.» Write in notas.md why each one counts.

**17.** Step 5 and evidence page: the reader's exam

- What: The result of the AI reader is nowhere on the site, although the page asks people to trust it with their words.
- Evidence: A search for 92.5 and «sealed exam» in web/src, index.html and evidence.ts finds nothing. evidence/reader-exam/RESULTS.md: 8 of 629 facts wrong, 25 of 629 not said by the owner, Portuguese 85.1 %.
- Fix: Add a section to the evidence page from RESULTS.md, and one line in the panel «In my words»: «On a sealed exam it got 1.3 % of the facts wrong and added 4 % that nobody said: check each one».

**18.** Footer, step 5 and evidence page

- What: The link to the code, required by CLAIMS.md, does not exist, and the evidence cites files that a reader cannot open.
- Evidence: web/config.js has CODE_URL = ''. The evidence page mentions notas.md, casos.json and tabla_limpia.parquet with no link.
- Fix: Fill in CODE_URL before publishing and link notas.md and casos.json. If the repository is not ready, publish those two files with the page.

**19.** Evidence page, «Limits» and «Eight closed cases for the demo page»

- What: Internal notes are published word for word.
- Evidence: web/dist/evidence.html contains «tabla_limpia.parquet holds scores of companies that are alive. Internal use only: do not publish it.» and «for the demo page (casos.json)». evidence.ts prints the whole of resultados.md.
- Fix: Remove that line and the file name from the published text. Say instead «The table by company is not published because it scores companies that are alive today».

**20.** Step 4 and report, «Cash reserve»: «On Monday: open a second savings account and set an automatic weekly transfer»

- What: The action is not what was simulated. The 99 of 100 needs the borrowed money there at once, and small weekly transfers do not give it.
- Evidence: Photo 08: «€359,000 kept apart, borrowed over three years (€11,100 a month)», «ready in about 30 days». data/protections.json: «cash += amount; a loan with its monthly payment is added». The company has €86,500 in the bank.
- Fix: When the plan borrows, write «On Monday: ask your bank for a three-year loan of €359,000 to keep apart». Keep the weekly transfer only for a reserve made with own money.

**21.** Step 5, «tested once», and the evidence page, «The rules were written in notas.md before any outcome was joined»

- What: The registered question was the ranking. The count of blows became the headline after the results were seen, and a reader cannot check the order of events.
- Evidence: notas.md, section 0: the primary result is the area under the curve, and the count was to describe the failures caught. That reading gave nothing (27 of 27 with no blow, one pair in 107). The test ran at 04:06, the first commit with notas.md is 04:13 and the commit «number of blows as the headline» is 04:21. golpes_tasas.json, which feeds the bars and their intervals, has no script. 08_prueba.py accepts a flag that skips its lock.
- Fix: Add under the bars: «The main result fixed beforehand was the ranking; this table was planned too, and was chosen for the front after seeing it.» Add the script of golpes_tasas.json.

**22.** Step 5: «Among 5,567 yearly accounts of listed companies in the United States»

- What: The figure loses its population.
- Evidence: resultados.md: outside finance, 2 to 1,000 million dollars in assets, 2,353 companies, reports filed by 30 June. In the same reports I count 138 bankruptcies before the filters; 31 are out (23 over 1,000 million, 3 under 2 million, 5 without the needed data). 1,532 of the 5,567 rows sell under one million.
- Fix: «Among 5,567 yearly accounts of 2,353 listed companies of the United States, outside finance, with 2 to 1,000 million dollars in assets.»

**23.** Evidence page, «The 15 blows»: «A large customer leaves, 9.9 of 100 years» and similar lines

- What: The unit is lost: some chances are for each customer, supplier or platform, others for the whole company.
- Evidence: data/blows.json has per_year.per = «each customer», «each supplier», «each platform» or «the company, split between its customers on credit». evidence.ts never prints that field.
- Fix: Print b.per_year.per after the chance: «9.9 of 100 years, each customer».

### Scratches

**24.** Step 5, first line: «fixed with the accounts of 2017 to 2021»

- What: 2020 was not used.
- Evidence: resultados.md: «2017, 2018, 2019 and 2021». The 2020 download stalled.
- Fix: «with the accounts of 2017, 2018, 2019 and 2021».

**25.** Evidence page: calibration table and title

- What: It uses «fail» for simulated futures, which CLAIMS.md forbids.
- Evidence: web/dist/evidence.html has the column «Share of futures that fail». CLAIMS.md, Words: «Never fails, dies or goes bankrupt for a simulated year».
- Fix: «Share of futures that run out of cash».

**26.** Step 2, «What this example shows»: online lamp seller and bookshop

- What: One sentence says that the company ends, and another states as a fact something without a source.
- Evidence: data/examples/seller.json: «A rare blow that ends the company is worth a small price». data/examples/bookshop.json: «no bank lends for it». The first breaks the wording rule of CLAIMS.md.
- Fix: «A rare blow that leaves it without cash...» and «the list of protections offers no loan for it».

**27.** Step 4, mark «safe from two, no new credit», and the transport lesson, «To be safe from any two blows»

- What: «Safe» promises more than was tried: the blows of the list, at one size, with flat sales.
- Evidence: With that same plan the page shows 99 of 100 years, so some years still run out. protect.js line 145 and data/examples/transport.json.
- Fix: «no pair of the list breaks it, no new credit».

**28.** Large reading of steps 2 and 4: «Gets through 95 of 100 years»

- What: The word «simulated» is missing from the figure that people will photograph.
- Evidence: CLAIMS.md, Words: «Of 10,000 simulated years, it gets through 7,100». dials.js writes ['of 100','years']. The report does say «simulated years».
- Fix: «of 100 simulated years».

**29.** Sources in step 3 and on the evidence page

- What: Many source lines end in a raw number without a unit, and one has lost its figure.
- Evidence: «share of large companies that pay half or more of their invoices late: 0.1237», «size of the fall (%) exceeded in one fall out of ten: 50.0», «share of firm-years with sales down 10% or more: 0.2381». [a credit insurer]: «share of firms with bad debts above 5%...: > 5% bad debts»; page 4 of that document says 8 %.
- Fix: Write shares as percentages in build_blows.py (12.4 %) and put 8 % in the line of [the credit insurer].

**30.** data/blows.json and data/protections.json: field «says»

- What: Some lines present as said by the source something that it does not say, or that it quotes from another.
- Evidence: The gov.uk payment practices address only offers a file to download; 0.1237 is the project's own calculation. The 55 % of [a shop-software company] belongs to a report of [an accounting-software company]. The SBA page quotes another firm's marketing figures for 2018, labelled 2019.
- Fix: Add «own calculation from the file» or «citing [the accounting-software company]» or «figures of 2018» to those lines.

## What was recomputed from the clean table
| Figure on the page | Recomputed | Verdict |
|---|---|---|
| 4.5 / 1.4 / 0.25 / 0.14 % | 89 of 1,984 = 4.486 · 14 of 1,010 = 1.386 · 1 of 393 = 0.254 · 3 of 2,180 = 0.138 | matches |
| 0.78 / 0.72 / 0.71 / 0.82 | 0.7789 / 0.7151 / 0.7102 / 0.8159 | matches |
| 107 among 5,567 | 107 rows, 107 different companies, 2,353 companies | matches |
| 95.5 % | 1 - 89/1,984 = 95.51 % | matches |
The arithmetic is right. What fails is what the figures are said to be about.

Extra checks (the auditor's own, not in the project's evidence):
- Four groups of the same sizes made with months of cash alone: 3.98 / 1.39 / 0.51 / 0.55 %. With the trained model: 4.54 / 0.99 / 0.25 / 0.28 %.
- One blow against two: Fisher p = 0.082 (test years), 0.128 (fit years), 0.012 with both together. Two against more than two: 0.48.
- Bankruptcies in the same reports before the size and data filters: 138; 107 kept; 31 out (3 under 2 M, 23 over 1,000 M, 5 without needed data).
- Without five filings made only by a subsidiary: 0.777 / 0.704 / 0.7145 (nothing changes in the ranking).
- October year-ends (46 rows, 34 with own quarters, 0 failures) read one quarter that closes after the accounts. Without them 0.7785.

## What was checked

- Bars 4.5, 1.4, 0.25 and 0.14 %: recomputed from the table of companies with my own script: 89/1,984, 14/1,010, 1/393 and 3/2,180. They match, and so do the earlier years (3.18, 1.11, 0.36, 0.23 %).
- 0.78, 0.72, 0.71 and 0.82: recomputed 0.7789, 0.7151, 0.7102 and 0.8159. They match; with sales of one million or more, 0.824, 0.743 and 0.747.
- 107 among 5,567: matches; 107 different companies, 2,353 companies in all. 95.5 % also matches.
- 1,500 of 1,500, 2e-14, 5.1 %, 6.2 %, 0 % and 29,139: traced to their files; the figures exist, their conditions are in the findings.
- Tattooed Chef, 52 days: matches the two filing dates. InVivo: the SEC press release of 9 March 2023 says the study missed its primary endpoint, eight days after 1 March.
- Reader exam percentages in CLAIMS.md follow from the counts in RESULTS.md.
- All the scripts of evidence/failures/scripts were read for leaks and late choices: outcomes are joined after the scoring code was written, settings use earlier years only, all rules use the same companies, and the order of file times agrees with notas.md. No leak was found that moves the result.
- 14 sources, seed 20261223, drawn from 133 addresses. Ten match: IRS table 12, Fed employer firms, gov.uk cyber survey, NAO, a university case on Republic Windows, Eurostat, Insolvency Service, [a shop-software company], SBA, [the research institute of a bank].
- Of the other four sources: [a credit insurer] matches in part (our line lost its figure), gov.uk payment practices shows no such figure on the page, and [a broadcaster] and the annual report of [a listed company] could not be read.
- Search for the words that CLAIMS.md forbids in web/src, index.html, evidence.ts, core/src, ai/src, ai/prompts and api/src. No «first», «only», «guaranteed», «approved by» or percentage called probability on the page; the breaches found are in the findings. ai/src/claims.ts holds a list of forbidden words in several languages for the model's texts.
- Photos 01, 03, 05, 08, 10, 12, 15, other/sources and other/evidence of revision1..

## The 14 sources (seed 20261223, over 133 addresses)
| # | File | Address | Result |
|---|---|---|---|
| 1 | sectors | IRS table 12, 2023 | matches (title and year read in the file) |
| 2 | blows, supplier fails | Fed employer firms 2024 | matches: 41 % in 2023, 60 % in 2022 |
| 3 | blows, cyberattack | gov.uk breaches survey 2025/26 | matches: 1 %, 3 %, 3 %; large 7 % |
| 4 | blows, input price case | NAO | matches: 29 suppliers, July 2021 to May 2022, partly prices |
| 5 | blows, cyberattack case | [a broadcaster], on a closed company | not checked: the tool cannot open that site |
| 6 | blows, credit cut case | a university case, Republic Windows | matches: 5 M line used up; the page also gives an 80 % fall in sales |
| 7 | protections, credit line | SEC, [a listed company] | not checked: the text of the tool ends before the fee |
| 8 | sectors | Eurostat sts_setu_m | matches |
| 9 | blows, customer fails | Insolvency Service | matches: 49.3 per 10,000; 113.1 in 2008/09 |
| 10 | protections, faster collection | [a shop-software company] | matches, but the 55 % is of [an accounting-software company] |
| 11 | blows, late payment | [a credit insurer], UK 2026 | 67 % matches; the share over 5 % is 8 % there and is missing in our sentence |
| 12 | protections, customer cap | SBA | matches: 6.3, 6.9, 9.6, 11.8 %; data of 2018 by another firm |
| 13 | sectors | [the research institute of a bank] | matches: 597,000, February to October 2015 |
| 14 | blows, late payment | gov.uk payment practices export | the address only gives a file to download; 0.1237 is our own calculation |

## What was not checked

The article of [a broadcaster] on a closed haulage company: the tool cannot open that site, and it was not opened in a browser. The annual report of [a listed company]: the tool's text ends before the debt note, so the commitment fee of 0.20 to 0.50 % is not verified. The remaining 119 source addresses were not opened. The 1,500 comparisons between the two programs, the sealed reader exam and the sales exam were not run again: I read their result files only. I did not run the page's engine or the live page; the interface was judged from the photos and the code. The count of 138 bankruptcies before filters uses the search list without re-reading each filing. The texts that a real model writes for letters were not generated; I read the prompts and the filter code only. Phone and tablet photos, the videos and the files of model/ were not reviewed.

## Is the test fair?
Mostly yes: outcomes joined after the scores' code, settings from earlier years, all rules on the same companies, a model that beats it is shown. No leak was found that moves the result. The weak points are the ones listed: another program, the headline chosen afterwards, last-filed quarters, subsidiaries, and a plan whose earliest commit is later than the test.
