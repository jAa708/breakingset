# Findings of the first three AI readers and of the blind AI review of the code: what was the page's

The «stranger», the «finance director» and the «auditor» are AI readers with that brief, and so is the reviewer of the code. No person has read it yet in those roles.

Every one was tried on a frozen copy of version 1 before changing anything. «Yes» = it happened again there, with the figure when there is one. «Seen» = it is something on the screen, and it was there in the photos and
in the copy. «No» says what came out instead. Tests: `tests/units.test.ts` (14 of its 15 failed on version 1; the last one is new) and `tests/test_page.py`. What was not done, and why: `DECISIONS.md`. Faults of the calculation: `../core/REVIEW.md`; of the reader and the letters: `../ai/REVIEW.md`.

## 1. The code

| Id | Reproduced on version 1 | What was done | Test |
|---|---|---|---|
| M04 what is sent | yes: `customer "The supermarket"`, `supplier "The fuel company"` reached the model | names no longer travel (`ai/` sends labels). The page says what goes before each use, shows the exact text with one click, and sends «table 1» in the place of the names of the file and of its sheets | with AI |
| M05 history not used | yes: a calm one and one that falls to a twentieth gave the same 9,653 years; no worker received it | the question is one object, made in one place (`app.question`), and goes whole to the three workers, the AI's referee, the link and the report | switches |
| M10 zeros | yes: purchases written 0 became 21.6 % | a zero that is written is a zero; zero sales are refused with words | own company |
| M11 currency | yes: «USD» without choosing, `$` with none | no currency, no sign; the form, the file and the words ask for it, and nothing runs before | units, own company, with AI |
| M12 link | yes: `paid_by`, more than 12 customers, blows of the AI, history and new inputs were lost | version 2 of the link carries every field and is checked field by field; a company that does not fit is refused, never cut | units, switches |
| M13 report | in part: for the company that needs no blow it printed «Pairs of blows that still break it: 0, before 0». That it could be printed before the plans did not happen in my run, but nothing prevented it | waiting, runs out with no blow, and gets through are three different texts; it cannot be printed until the whole result is there | report |
| M16 tables | yes, the five: cost of sales as sales, week as month, 40 % as money, minus lost, second row lost | the whole label decides; period, percentage and minus are kept; every row is shown with its meaning, its cell and its period before it is used, and two rows of the same thing are asked | units, own company |
| M17 numbers | yes, the ones of the review | a number is read whole or not at all; brackets, minus signs, exponents and digits of any script | units, numbers |
| M18 contradictions | yes: customers at 120 % and it ran | what blocks stops the run, the link and the report, and is settled there: which figure, which share, which currency, per what | with AI |
| M19 shares | yes: one customer at 20 % left the others at nothing | the rest is always somebody; a share that nobody gave shows the value that is simulated, with dots | units |
| M21 more money, fewer years | yes: 46, 32 and 7 years fewer in three of the six examples | the slider only goes through the steps of the core; «any two blows» is a plan apart, with its cost and what it loses | plans |
| M24 «of 0 pairs» | yes: «four of 0 pairs still bring it down», in three plans of the online seller | the triangle and the texts use the same pairs, and a pair that only the plan opens is drawn and said | plans |
| M25 day of the years with a plan | not tried on version 1 (the reviewer's figures were taken). On core version 2, 180 years that run out with and without the plan carry the true day | the ten thousand years living with the plan are drawn from the core, all of them; a test counts them against the figure | plans |
| M30 second search | yes: `ai_p1` was the warehouse of the supermarket and then the closed premises | the id comes from what the blow is; proposals are tried apart and never touch the result until they are accepted | with AI |
| M31 words for who cannot see | by arithmetic: 9,978 of 10,000 was read as 100 in the chart and 99 in the figure | one rule for both: never 100 when one ended. While it runs, the years counted are the ones drawn | plans |
| M32 lessons | yes, with core version 1 | the core writes the lesson from its result; it is hidden when somebody changes a number | - |
| H06 people | yes: null | handed over | with AI |
| H07 set of the example | yes: 0 of 30 questions carried it | it goes in the question; the plan for that very year is shown in step 4 | switches |
| H09 end of the questions | yes: after six, «Nothing left to ask» | enough, limit reached and could not be worked out are three texts | with AI |
| H13 link that swells | yes: 20,000,000 bytes opened at once | it is cut while it is opened | units |
| H15 formula told as real sales | yes | the text follows `sales_from`; step 5 speaks of the library, not of this result | without sales |
| H16 sources with no breaking set | yes: none for two of the six | the whole list of blows with its sources, editable, in every company | numbers |
| H17 doors that do nothing | yes: nobody read `BROWSER_AI` | taken out. The page only speaks of the doors it has | - |
| H18 store of other pages | by reading: `site-` belonged to anybody | the name of the page and its address are in the name of its store, and it only looks in its own | without network |
| R01 cell | yes: B2 for B3 | empty rows keep their place | units, own company |

Found on the way, by the new tests or by looking: a trial of the AI's blows stopped the last part of the result; after a failure half a result stayed as if it were whole; customers given in percent could not be settled by
correcting the sales; a plan for a company that needs no blow said «It was no»; the message about a wrong figure was wiped at once; the pit of the chart joined separate days; after choosing a plan, step 2 kept drawing the years with it; what the build empties was not checked.

The coordinator's look at the photos of version 2, also done: step 2 leaves only what answers «why» and puts the rest one level down; the triangle has the height it needs; when step 4 opens the years come back by themselves, once, in a second and a half;
the hole is the large figure of step 3 and can be filled with its bridge; when a bridge goes first, step 4 opens with it and the slider waits at zero.

## 2. The stranger (an AI reader)

| Id | Reproduced | What was done |
|---|---|---|
| K1 two blows, but 53 with none | seen | «It takes 2 blows to leave it without cash», with «in a year of normal sales» under it, and «Weak sales, no blow» first in the list |
| K2 the price leaves out the loan | seen | there is no borrowed reserve now (core); beside the price: each following year, what is kept apart, and what is still owed |
| K3 «safe, no new credit» on a loan | seen | «gets through any two of these blows, without a new credit line», and that plan borrows nothing |
| K4 Monday is not the plan | seen | core: the reserve is savings, week by week |
| K5 paying late ends richer | the lines were as said; the cause was the core's | in the office-cleaning example now the line with only the late payment ends below the normal year |
| H1 «every blow» | seen | «every blow of the list» |
| H2 a claim of 40 days of sales | seen | cut at a month (core and ai) |
| H3 alone or together | seen | each proposal says first what it does alone |
| H4 two meanings of days of bills | seen | one: everything it pays, suppliers included |
| H5 ten days of bills not offered | seen | step 4 opens with the cheapest plan for that very year |
| H6 the 2 is still a 2 | seen | under it, «1 pair, where there were 7» |
| H7 259 and 229 | seen | «£79,300 of more credit, £239,000 in all» |
| H8 the bank may refuse | seen | «if your bank says yes», and the first warning of each protection |
| H9, H10 alive with a debt | seen | how many of the years that come back end owing, and how much, beside the price; the lowest point says «in cash and unused credit» |
| H11 the insurer pays late | seen | said under the insurance |
| H12 second year | seen | «the first year, then … a year» |
| H13, H14, H15, H18, H19 step 5 | seen | the sentence in front is none against one; «not checked on small companies like yours» beside the 107; what luck does not add, in plain words; «a little kinder than reality»; «how often each points at the right one» |
| H16, H17 whose sales | seen | the group is named (core), headed «Sales borrowed from other companies», with a box to paste twelve months |
| H20 the question | seen | «How many of 10,000 simulated years would this company get through?», with its range |
| H21 the stairs | seen | the two names of a square are written over them |
| H22 «one time in ten» | seen | «Each blow comes strong: nine of every ten are weaker» |
| H23 how often both | seen | counted in the 10,000 years, never multiplied |
| H24 pairs that cannot be | seen | an empty square with a line |
| H25 blows missing from the list | seen | the whole list in step 3 |
| H26 what the line is | seen | «less the bills of the month as they build up», true from its first point |
| H27 when it runs out | seen | the ten days are under the zero line |
| H28 colours | seen | three words with their three colours |
| H29, S11 letters | seen | one for each part of the plan, that asks and does not promise (ai) |
| H30 «Sent», to where | seen | «Our standard text. Nothing was sent anywhere», and before sending, exactly what goes |
| H31 399 and 343 | explained: that photo counted a blow of the AI | step 2 says when one is counted |
| H32 mine or yours | seen | dots under every guess, said beside the numbers; what is partly a guess has them too |
| H33 who has the link | seen | said on the button and after pressing it |
| P1 to P4 telephone | seen | names on the two lines; 0, the reading and «of 100 years» on the tube; a title for the red bars; the name of the company over the question |
| S1 to S4 | seen | each label has the colour of its piece; «some years had two»; «each one alone»; the blows that are in no pair have their names |
| S5 which pair first | seen | «the likeliest of the smallest», or «the one that this example shows» |
| S6 roundings | seen | one rule, the one of the core |
| S7 two plans in a paragraph | seen | core |
| S8 small stairs | seen | they have a title and their two figures |
| S9 cut at the foot | seen | the list fades where it goes on, and the main button of the step came up |
| S10 flags one on the other | seen | they turn away from each other |
| S12, S13 what to press | seen | «Get the letters» is a full button; «Back to the plan» |
| S14 a line that stops in November | no: it was still being drawn | the photo waits |
| S15 per what | seen | four buttons, and the red is kept for what blocks |
| S16 per day | seen | sales per month |
| S17 «EIther» | yes: between 14 and 15 pixels this type joins the dot to the letter | no text of those sizes is left |
| S18 dark tabs | yes, about 3 to 1 | over 4.5 to 1, and they say when they open |
| S19 report | seen | date, names of the lines, what the line in the middle is |
| S20 «Play it again» | seen | over the chart; «on this device» |
| S21 step 5 on the telephone | seen | space, both ends of the ruler, the counts, one name |
| S22 words | seen | «blow» is explained on the first screen; the names of the blows are the core's |

## 3. The finance director (an AI reader)

| Nº | Reproduced | What was done |
|---|---|---|
| 1 to 4, 34, 35 | seen | the same as K1, H23, K3, K2, S6 and H4 |
| 5, 9, 10, 25 | seen | in the form: tax paid last year, taxes still owed, limit and used part of the line, machines, wages «with social security and taxes». And the line «This says that you sell … and earn …. Does it match your last accounts?» |
| 6 | seen | the hole: how much, how many days, whether it recovers, under the zero line. The strong red is for the ones that do not recover |
| 7, 8, 17, 24 | seen | days of stock; wages that go with a customer; a customer that is half replaced, as a switch; customers that pay before, with a minus |
| 12, 14, 15, 30 | seen | first warning, waits and source of the price of each protection; «Good advice that twelve months do not show»; the years that end owing, apart |
| 13 | seen | the interest of the line has dots and can be changed |
| 11, 16, 19, 20, 23, 28, 29, 31, 33 | - | core |
| 18 | seen | the story says when costs are cut and that it is only then (core) |
| 21 | seen | the range under the 95 and in the panel |
| 22 | seen | the same as H16 |
| 26, 27 | seen | step 3 opens with the accountant, the money that is missing every month and four remedies; step 4 says that no protection closes it |
| 32 | seen | «For the owner and the accountant» |
| 36 | seen | ai |
| 37 | seen | what it costs each following year |
| 38, 39 | - | written in step 5 as something that is left out |

## 4. The auditor (an AI reader)

| Finding | What was done |
|---|---|
| Kill 1: another program | the page's own engine was run on the same accounts, once, with the plan sealed before. Step 5, the report and the evidence page speak of it; the first program is told as history |
| Kill 2: two blows against the panel | K1 |
| Kill 3: 29,139 bars | 35,914 stretches, named by place, and what the Texas figure is |
| One average year; bars without a comparison; one case | one average year scores the same, and it is the second line of what it cannot do; a dashed mark with months of cash in groups of the same size; «two» and «more» go together |
| «Caught» | «One it ranked among the riskiest, one it missed» |
| Headline chosen afterwards | in the evidence, as history. With the page's own engine the table was in the plan |
| Sales rivals | the formula of 12 figures is there, and is closer than ours |
| Two programs agree | «agree on the cash of every day», and on what the search for plans was compared |
| Chances from surveys | «most», and the rest are marked |
| The AI writes sizes and days | said over the list of its proposals |
| Exam of the reader; notes and cases; subsidiaries; population | on step 5 and on the evidence page, with the files linked |
| «Safe», «fails», «brings it down», «simulated» | gone, or back; a test looks for them in every step of the six companies |
| Link to the code (18) | the foot of the page, step 5, the evidence page and the report take it from `CODE_URL` in `config.js`; while it is empty none of the four shows it |
| Whose chance it is (23) | «9.9 of 100 years, each customer» on the evidence page; in step 3, «How often, in 100 years, this customer», «this supplier» or «the company» |

## Last round (page 2.2): what was found by looking, and what was done

| What was seen | What was done |
|---|---|
| The hole under zero was a saw, and its three labels were one on the other | one shape on the scale of the money, each label at the foot of its thread, seen in the six examples and on the phone. In a hole too shallow for its scale the words go under it |
| Step 5 was cut at the bottom at 1440x900 | it is seen whole, with the exam of the reader in its own block; a test measures it |
| At 1366x768 step 5, opened before a run, lost «Not checked on small companies like yours» | the room for the note was measured with the old text of the button beside it. A test opens step 5 before a run at three sizes |
| On a slow line, the button pressed at once left an empty chart, and «100 of 100» before any year | it says what it waits for, with how much has arrived, and shows no figure until there are years |
| After watching the year of a blow of the AI, «Count it in the 10,000 years» stopped the page | the new run starts clean; the test now watches it first. The blow that was counted in is always in the triangle, as «The AI’s blow» |
| A blow of the AI made of two events read as two blows | one blow, with one name, and apart from the blow of the library that comes with it |

How long it takes the first time, inside a folder and with the memory of the browser empty (`tests/slow.py`, a busy laptop, one run of each; the button is pressed as soon as it can be):

| | First paint | Normal year drawn | First years after pressing | Whole result after pressing |
|---|---|---|---|---|
| This laptop | 0.5 s | 0.3 s | 0.1 s | 4.3 s |
| 4G, 9 Mbit/s | 0.4 s | 0.8 s | 1.0 s | 5.2 s |
| Slow 4G, 1.6 Mbit/s | 0.6 s | 2.5 s | 4.9 s | 9.2 s |
| Processor slowed four times | 0.5 s | 0.8 s | 0.4 s | 9.5 s |
| 4G and processor slowed four times | 0.4 s | 1.1 s | 1.4 s | 10.9 s |

«Slowed four times» is the page's own thread; the whole browser, with its three workers, was kept in two of the 32 threads of the laptop. Not tried: Safari, Firefox, a real phone.

## Second blind review of the code (an AI of another family, on commit 60f74e0): the findings of the page

Each one has a test in `tests/entry.test.ts` (or `test_page.py`, marked E) that fails on page 2.2 and passes now: `WEB=<copy of page 2.2> node --test web/tests/entry.test.ts`.

| Finding | What was done | Its brothers, found by looking for the same mistake next door |
|---|---|---|
| 26 hidden sheets, rows and columns reach the model (E) | they are not read, the page counts them, and nothing goes to a model until its exact text has been shown and somebody presses «Send it» | rows of no height, columns of no width, cells written with the format «;;;». Comments, names and properties of the workbook are never opened |
| 19 purchases added to the typical ones | a total takes their place, in the same period as the sales | purchases of a year with sales of a month; purchases without sales, which are asked |
| 20 what is owed read as what is paid | whole phrases first; balances apart from payments; a label with another word beside it is shown without a tick | «cash flow», «owner salary», «rent received», «sales manager salary», «overdraft»; a row with several figures; a second sheet, that was dropped in silence; bills that add up and were not added |
| 21 a limit with a minus | a minus stays; only what is paid can have one | cash and taxes with a minus |
| 22 signs and thousands of a pasted month | the whole piece is a figure, or a month and a figure | percentages, two currencies, two columns copied from a sheet, «10 000 11 000» on one line, «Jan 25 100» |
| 23 a gap of two years | months follow one another, with their years | the same months twice, weeks, days, day first and month first, more than 36 months cut in silence |
| 24, 25 a company that the engine refuses | the limits of the engine in one place (`src/limits.js`), checked in the form, in the figures of the page and at both ends of a link. A test gives the 68 bad companies of the engine to both | days with decimals; blows of no kind, on nobody or larger than everything; a blow counted that does not come; months without sales |
| 27 a new company inherits the blows of the one before | it starts clean | the blows of the AI, the switches, and the currency of the last file, that was chosen beforehand |
| 36 a fall of 200% (E) | nothing falls by more than all of it | the credit line; interest of 2,000 points |
| 37 a chance that changes nothing (E) | how often the sales fall is told, with where it comes from, and has no box | |
| 42 a percentage in brackets | a percentage, and its minus is asked | «25％» |
| 43 a figure in another currency | refused, with the figure | cells, headings and number formats of a file, pasted months, a figure typed on the page (E), an answer to a question, «USD 5 EUR», «€5%», «TAX 500» |
| 44 no bills | said in words | |
| 45 shares that do not add up to one | shown as the engine uses them, on the page and in the report | |
| 50 an older file replaces the last one | each read has its turn | its failure, the answer of a model about an older file or about words, going back while it reads |
| 66 a payment term without its customer | asked | the wages that go with that customer |
| 67 separators inside quotes, CR alone | the separator that splits the rows evenly, outside quotes | a quote that never closes, «sep=;», UTF-16 of the other order, our own table when it goes to the AI side |
| 68 rows and letters cut in silence | counted, said, and accepted with a tick before they are used; more words than a model reads are neither cut nor sent | columns, sheets, rows far down, the rows that a model does not get, formulas without their result |
| 71 full-width signs | read | Arabic comma and percentage |

Found besides: an error of Excel (#REF!) became «NaN» and a «yes» became a 1; dates of a workbook with the calendar of 1904 were four years off.
Sentences that changed with the core: «none found on the dates tried» in the place of «it takes more than three blows» and «gets through any two»; «weak sales» only when the core says so; the protections that do harm have their own heading.

Connected with the AI side (tag ai-v3), each with its test: the sentence that says why an answer cannot be taken; a box for what only the person knows (sales of zero, a figure left in doubt), where «It is right» used to accept our estimate; of two figures, the
chosen one is asked again when it cannot be read by itself; a total of purchases keeps its cell.

Found with the core's new texts: **the second page of the report could lose its end on paper.** The test measured it on a screen of 1,440 pixels, and the paper has 673. The report now measures itself with the style of the printer and gets smaller by what is missing (between
0.90 and 1 in the six examples), «How far to trust it» went to the first page, and the test looks for the last line of each page in the real PDF.

## The last look: the path of the video, frame by frame

The page was filmed on the path of the video, 60 frames a second, and a program looked for what changes and comes back. Another one wrote down every text of the chart, in every pair of blows of the six examples and of the ideas of the AI, and looked for two in the same place. What they
found, and the test that now watches it:

| Found | What was done | Test |
|---|---|---|
| an idea of the AI was said to end on 27 September, and its own row played a year that ended on 27 October | the core and the AI side have one judge now. The sentence, the row, the big figure and the year that is played are compared in the six examples | `recorded` |
| for a moment, the result of one company beside the name of another, and its paragraph written twice | a company is drawn once, with its normal year | `one company at a time` |
| the words beside the numbers moved 35 pixels when these arrived | the frame that waits takes the exact place of the number, and «100» waits for the first year that ends | `one company at a time` |
| the count went back a year while a plan was lived again | it only goes towards where it will end | |
| two texts in the same place, in four of the years (three of them on a phone) | each looks for its room | `words apart` |
| the letter opened empty | it is written before the sheet opens | `bridge` |
| the slider ended at €3,800, and its last plan costs €3,700 | the scale ends at the last plan | `slider` |
| the verdict of an idea appeared under the edge of the panel | the panel goes to it | |
| «all that were recorded», when the checks had put some ideas aside | how many did not pass is said | `recorded` |
| the button of «A blow nobody listed» opened the door to connect a model for as long as the kept ideas took to arrive: nothing on a fast line, seconds on a slow one | until they are here it says so, and there is no button | `recorded`, with those ideas 1.5 seconds late |

## Five readers of version 3

Five AI readers who knew nothing: a judge in a hurry (P), a technical judge who ran everything (T), a judge who used the page (J), the owner of a workshop on a phone (O) and an accountant (A). No person has read it yet. What was decided is in `../CHANGES_V4.md` (E1 to E18).
Here is what was the page's; the answers of the calculation are in `../core/REVIEW.md`, those of the letters and the ideas in `../ai/REVIEW.md`. «Test» is the name of the one of `tests/test_page.py` that watches it, unless it says another file.

### Faults
| Id | What happened | What was done | Test |
|---|---|---|---|
| O1 | the example first and then «Use my company» on a phone: the chart was drawn with the size of before. Reproduced: a box of 340 pixels, drawn for 236 | the chart watches its own box and measures itself again whenever it changes, and draws nothing while the box has no size. It fails without the watcher | an owner, phone |
| A1, J15, O5, O27 | with the form open the example went on around it, and the large button ran the example | the form leaves nothing of the example: an empty chart, no figures, and one large button that runs what is written. On a phone the chart does not stay over the form | an owner, phone; an owner, 1440 |
| J9 | the link to the evidence lost the company | it opens in another tab, and so does the code | links |
| T1 | without `model/` the page could not be built | guarded import. Built from a copy without `model/`, and from one with it | tests/build.test.ts |
| T11, J32 | a shared example came back as somebody's own company, with another result, and at step 1 | an example travels by its name; a company, with its label and with which figures were guesses. A link opens at its result | links, switches |
| T15 | the repair button promised remedies that the section did not have | they are counted from the list, and shown whenever there are | plans |
| O8, O32 | it asked again what had been written by hand; a result changed without a word | what is given in any way is not asked. Each answer says what it changed, and after a correction the account says what was left before it | an owner, 1440 |
| J23, J24 | sales of zero kept the old sentence; 95 % became 86 % in silence | sales start at 1 and the account is made again with each figure; a share that does not fit says why | numbers |
| J14 | «Go on without AI» left the visitor where it was; the error of an address did not fit | an owner never sees that sheet. For whoever opens it, «Go on without AI» goes to the form, and the error says the two addresses that serve | with AI |
| J30, A33 | the red month was not the one of the day that was written; the dot of a year above the scale went over the title | the month of that day; the dot stays at the edge | route |
| A34 | each source showed the sign of something open | «+» closed, «−» open | access |

### What was seen and not understood
| Id | What was done | Test |
|---|---|---|
| A4, T10, A27 (E1) | two dates everywhere: the first payday that cannot be paid in full, with what is missing, and ten days in a row. In the line, the note, the list, the report and the summary | route, report |
| J4, O11, A10, P14, O34, J27 (E2) | first one sentence: how many years it gets through, and what is behind the others. Then «With steady sales, it takes 2 blows», smaller, with «a lasting fall in sales counts as one». The range says of what: «with more or fewer blows» | route, words |
| J5, O3, A7, A11, P10 (E3) | beside the price, of the same size, what is usually still owed; under them the credit that has to be asked for and its interest as a figure. Each price says its country | route |
| J21, O17, A12, T2, J17, P6 (E4) | «228 saved, 47 lost: 181 more» and why; the pairs that stay, and the new ones. One count of pairs in the title, the triangle, the plan and the report: the test adds them up in every plan of the six examples | plans |
| J8, A21, T9 (E5) | «counted as if it were agreed today; it takes about 45 days to have it», beside the plan | route |
| A2 (E6) | what the sales of a year did is said first; «nothing unusual» is gone | |
| A5, A16, A26, J16, O21 (E7) | «days until the cash ends» over the numbers of the triangle; a bar in each square, how often the two come together; each strong blow with both chances: of any size, and of that one. On a phone the pairs are sentences | route, words apart |
| T3, P5 (E17) | «no failure found on the dates tried»; never «safe» nor «the best» | words |
| A6, A15 (E8) | what is not paid is told with the hole: the owner, the machines, the tax that is still owed. Whenever it cannot pay: speak to your accountant before that payday, who directs has duties | route |
| O13, A13 | the year of step 3 says why it is that one: «the most frequent we found», or the one that the example shows. The lesson of the example is the core's | |
| O12 | «leaves it €81,200 short», never «short of» | route |
| O22 | step 3 opens as the company is today; «With the plan» is a switch | route, boxes |
| O25, O28, A32 | the day by day says both rises, before and after passing part of it on, and why a bridge is larger than what is missing | |
| J28, J25, O16 | a tick says beside it how many years run out, before and after; what somebody offers and what the plan costs are two lines; what is set aside is «your savings» and not a price | switches |

### Less text, and what an owner needs
| Id | What was done | Test |
|---|---|---|
| J1, J2, J3, O2, O26, A25, P3, T7 (E11) | the AI is offered on the first screen in one line. Its door is the small reader of the browser; where its files are not, or the computer cannot run it, a recorded reading, said, with its miss in sight. Never an address, a model or a key: that is a note for technical people in the evidence. The exam of step 5 begins with the reader that the visitor uses | words of an owner, small reader, words |
| T17, P11 | right, wrong and never said together, in one sentence; before anything is used, the trade, the sales and each loan are confirmed, and every other figure shows its words or that it is a guess | small reader, words of an owner |
| J6, J7, A8, A9, A31, O23, O24, J35 (E12) | an account of six lines that adds up, with the 12 % that was hidden; the year is the month times twelve; the bank, from one day to the other. The chart says what it draws: «money it can still use» | numbers |
| O4 to O7, O9, O10, J22, J29, O30, O31, A19, A23, T18 (E13, E18) | the first screen asks a question and has two buttons. The form asks in three groups, with «needed», «usual» and «none»; the overdraft and the days of everybody are in it; sales without VAT. The season is twelve bars, and says whose it is. A guess says where it comes from in one line. Names in two lines, plural verbs | an owner, own company |
| J13, J20, O14, O18, A14, T13 (E9) | the boxes work: a tick lives the years again with that measure. Plain titles; «Do not cancel cover that the law, a contract or your bank requires»; and for the largest fears, what there is and why it was not chosen | boxes |
| A20 | the bridge first, and «the years below do not count the bridge» | bridge |
| J10, J11, J12, O15, O35, A3, A7, A22, A29, A30, T5 (E10) | the letters are those of `ai/`: only what is true, English and Spanish. Above each one, «check that everything is true»; before one to a customer, a warning. A paragraph of the AI stays apart until somebody adds it. The summary for the owner is on the result | bridge, with AI, recorded |
| J18, A17, A18, T12 (E14) | three pages: the plan of the screen, or that there is none; every figure, given or guessed; the account; the bridge. The report of a real company carries no link | report |
| J19, J33, O19, O20, A24, A28, P9, T18 (E15) | step 5 begins with what it is good for and what it is not. The two tests are told as «times in 100 that each way finds the one that went bankrupt», beside tossing a coin and the usual score of accountants; the rest is folded for the accountant. The evidence begins with half a page; each long report shows its answer and opens with a click; its files are pages with English names | words, evidence |
| J31, J34, O29, O33, O36, O37, A35, A36, A37, T21 (E16) | buttons out of the fade; messages on a line of their own; tabs that say what they answer; a sample file; overdraft for the UK and Ireland, `MX$` beside the large figure; «bridge (a short loan)»; a thin bar where there is more | links, route |
| P7 | the tag of the page stays: it says what it is for. Whose sales they are is beside the result | words |
| T14 | the line of a bridge says «an estimate of the money and of the days» | bridge |

### Named by nobody in the plan of version 4, and answered one by one
| Id | Answer |
|---|---|
| J13 | corrected: a tick puts the measure in the plan and the 10,000 years are lived again |
| J14 | corrected, above |
| J25 | corrected: «You could spend» is the slider, «the first year» is the price of the plan, and when there is money left it says how much the plan uses and that nothing on the list does better with the rest |
| J26 | corrected in what is said: the list shows the most frequent ones, how many more there are, and that the fall of sales goes inside the sales of each year. The rows of step 3 are only the blows that are in some pair |
| J27 | corrected: «87 to 96 with more or fewer blows», under the figure |
| J28 | corrected: beside the box, how many years run out, before and after |
| J29 | corrected: names take two lines; «your suppliers take» |
| J34 | corrected in part: beside the price it says of which country it is, «ask yours». We have no source of our own for a small overdraft in the United Kingdom, so the source is the same and it is said |
| J35, O24 | corrected: «Money it can still use: cash and unused overdraft, less the bills waiting to be paid». What is in the bank is told apart, from the first day to the last |
| O10 | corrected: «Our guess: the usual in your trade. Put yours. From», and the source with its year. The formula is in the evidence |
| O12 | corrected: «One blow leaves it £39,100 short, for 83 days» |
| O13 | corrected: the summary says which blow its figures are of, and the year of step 3 why it is that one. It opens with the set that is seen most often among those that are enough with steady sales; the list of step 2 counts all the years that ran out, also those of weak sales. They are two questions and each one says which |
| O16 | corrected: a measure that is paid with the owner's savings says «your savings» and not a price |
| O21 | corrected: on a phone the five most frequent pairs are sentences, with their days. The small print went to «How this was searched», folded |
| O25 | corrected: «Wages, rent and the other bills of the month, with the loan, the owner and taxes». Beside the people that are let go: that it is our guess, and that it is one of the numbers of step 1 |
| A13 | corrected by the core: the lesson of each example is written from its result |
| A20 | one line, not three figures: «The years below do not count the bridge». The core plays a bridge in the year that it is for, not in the 10,000; the three figures would need another search |
| A27 | corrected on the chart: «From 30 April to 6 October, 149 days under zero» |

### Said and not done
- **P8, an idea of the AI with two events counts as one blow.** What the engine played of each one is told under it, and what can be done about it.
- **P1, T6, small companies and owners.** The engine was tried on 5,818 companies of Poland, most of them small or medium: step 5 begins with them, with the sentence that its plan had written before for that result, whole, and the listed ones beside them, of the same size. What is not tried is in the headline: large customers, suppliers and credit lines. No owner has used it yet, and it is said.
- **T4, T8, T16, T19, T20, P2, P4, P12, P13, P15, P16** are of the calculation, the evidence, the texts and the film.

### While it was done
| Found | What was done | Test |
|---|---|---|
| the search of every pair on every date takes some seconds more | the first round is shown at once and says what is being done, in the place where the count will be; nothing moves when it arrives. It moved 19 and 13 pixels before the test | nothing jumps, two rounds |
| the boxes asked the core for a level that does not exist | levels are counted from one | boxes |
| the test of the bridge had its figures written by hand, and they were of another version | it reads them from the result and looks for them in the sentences, the letter and the chart | bridge |
| a text of the protections showed `{days}` | it is told with its three levels | evidence |

## Five readers of version 4 and two judges (version 5)

Two AI judges (P2, in a hurry; T2, technical) and three AI readers who used the whole page 4: K (somebody who arrives), B (a baker with a notebook), L (a lender). No person. The decisions are `../CHANGES_V5.md` (F1 to F35); the codes are the ones of the findings. One line each: what the page does now, or who answered it.

### The page
| Code | Now |
|---|---|
| K1, B4, K35 | «Run this company» goes to the first box that is missing and marks them all; beside it, before anybody presses, «Four answers missing: the trade, the sales, what the 1,150 is and who «Harbour Press» is». One main button and «See it first» |
| K2, B6, L20, P2 | the first screen says «a small AI marks your figures, and you check each one before it is used»; «never writes one» only beside the text that was read |
| K3, B3, B11 | a danger that rests on a figure of ours says so beside the red number, with «Correct it»; step 3 opens with the set behind most of the years that ran out |
| K4 | the figure of the exam in the language of the text, and «short texts go worse», before anything is read. «In any language» is out |
| K5, K7, K40 | an answer or a number says before and after, in the words of the core, and works the result out again by itself. «The same» only when nothing moved |
| K6 | one scale: an edited company and the same one from its link have the same, and it says how many years go over it |
| K8, L12 | «Only: sales fall, after cutting costs»; «no single blow is enough if costs are cut in time» |
| K9, K14 | with one's own company one line says which model does not run here; what the reader is, is said where it is used |
| K10, K11 | «Playing the next recorded idea in the engine: 3»; at the end nothing that was seen goes away: «6 that it gets through», «16 refused, with the reason» |
| K12 | the title says what they are, «A reason nobody listed», and the linked ideas say «one linked idea, two effects». What the model proposes was not made again |
| K13 | the paragraph of a model in the letters is out |
| K15, B17, L21, K28, B28, L40, P2 | step 5: «How many blows our engine needed to bring it down, and how many really went bankrupt»: falls with none, needs one, needs two or more; «5,567 yearly reports of 2,353» |
| K16, L14, T2 | «Both came, of any size, in 466 of 10,000 years, almost always weaker than here. 122 of those ran out» |
| K17, B9, L28, P2 | the headline of step 4 is the credit that is asked for; under it the fee, the interest and what is left owing; a plan without a debt goes first when there is one |
| K18 | the year is written when the twelve months cross into another one |
| K19 | the text is locked while it is read, and what is shown is what was read |
| K20, L15 | the pair of the chart and the two worst in words; the triangle is one click away; days «after the first blow»; with a plan, only what was lived with the plan |
| K21 | the browser goes back to the step before; leaving with a company of one's own asks first. A reload still starts again: nothing is stored |
| K22 | every figure that no line uses has a list with the places where it can go, and how many are left is said beside the button |
| K23 | the explanation of a number has its own place and pushes nothing |
| K24, B33 | one sign for one currency everywhere |
| K25, B32 | «Download the reader (309 MB)» is the large button too, can be pressed at any time, and it reads by itself when it is here |
| K26, L35 | «A hard year:»; nothing on paper speaks of a screen |
| K27, B29 | the last page of the report fills its two columns by itself; the hole is drawn; names keep their capital letter |
| K29 | «cash ends 209 days after the first blow», and the chart says «Ten days in a row without money» |
| K30, L13, L2, P2 | from what is left to the bank, line by line, adding up to the unit; why the line of the chart ends somewhere else is one click away |
| K33 | «With steady sales, not even 3 blows left it without cash» |
| K34 | the paragraph that was told twice is told once |
| K36 | said by the reader: if the browser did not keep the files, or if they are still in memory |
| K37 | what somebody gave leaves the list; an example put back as it was is not «changed» |
| K38 | the three rows of the exam are in view |
| K39 | «The forty small customers pay 25 days later» |
| B1, B5, L22 | who buys and who sells is asked, with the words of the owner beside it; the form asks for the best and the weakest month |
| B13 | «More than half of the other 5 need no blow» |
| B14 | two lists for the best and the weakest month beside «Its season» |
| B15 | the form asks for the extra pay of December, and it is counted; if not given, step 5 says that it is left out |
| B16, P2 | «A test of order, on past years. It does not check dates, amounts or advice»; before the letters, «This advice has not been tried on real companies» |
| B18 | the days of a hole are counted once; the amount says «and a tenth more» |
| B19, B20 | what we guessed is in a list, ordered by how much it moves the result, each with its question; an answer can be 0 |
| B21 | nothing wider than the screen on a phone and a tablet, in every step of the six examples and of one's own company |
| B22, B31, L37 | the page does not mix languages; the first screen says in Spanish that it can be written in Spanish; the letters begin in the language of each owner; the country says the currency |
| B23 | «Risks» on the phone. The other words stay: they have their explanation the first time |
| B24 | going back keeps every answer |
| B26, B27 | «Some years have two causes…»; «Of 10,000 years: 228 saved…»; the pairs are folded |
| B30 | names are cut before the verb (`model/`), and can be corrected |
| B34, L30 | each country and each price once |
| B35, L19 | «usual» is explained above the first box; the minus is taken in both fields |
| B36 | the stop goes with its number |
| B37 | «Its cash today pays 15 days of all its bills. Its lowest day is…» on the first screen of the result |
| L3, T2 | green only for a year in which every payment is made and something is left; if not, what is missing or what is owed |
| L4 | the report says what it leaves out |
| L5 | «Are you growing, or is this your season?», asked and never supposed |
| L8 | the report tells the same set on every page |
| L24, L25 | twelve months of the normal and of the hard year; what it owes on the first page; from «earned before tax» to «what is left» |
| L32 | after the cuts, «the bills that are still paid» |
| L34, L36 | the loose sentences and the leftovers of our files are out |
| L38 | the reason beside Texas and Taiwan |
| L43 | «Report: preparing» |
| T2 | «37 start days», never «every date»; «that we had not found before», not «new»; both counts always together |

| B10, B11 | the titles of the lists are the ones of `core/`; «cash ends the same day: the blow comes on the day that hurts most», never «0 days» |
| B20 | what somebody skipped stays beside the result, with how much it can move it, and can be answered from there |
| F14, F19 | a letter that would ask for what does not work is not written, and it is said why; under each fear, one free thing to do on Monday |

Found on the way, by the new tests or by looking: with a company of one's own the list of guesses was asked for to the worker that was still looking for the blows, and cut it in half: the result never had its counts, nor its report (now it waits, and the test is `words of an owner`); on a phone step 4 did not have the second count;
the second time that the report was measured it kept the size of the first one and reached the foot; the list of refused ideas closed by itself; names that begin with «A» kept their capital letter in the middle of a sentence; green was given to pairs of which only half was known.
After it was closed, by whoever wrote the texts: with the slider at zero, step 4 said «520years run out of cash», because the rule of its two figures had been taken out of the styles. It is back, with a test, and the text under them is shorter: what the plan does to the years is one click away.

### Answered by the others
`core/`: L9, L10, L16, L17, L18, L26, L27, L31, L33, L41, L42, B8, B10, B25 and the living costs of the owner (T2). `ai/`: B2, B7, B12, K32, L1, L6, L7, L11, L23 (letter), L29, L39. `model/`: B5, B30, K36. Their registers say how.

### Not built, one line each
- K12, P2: harder ideas from the large model would need another recording; the ones there are say what they are.
- K31: the price of a measure in a card of the AI is the one of its own year, and the one of step 4 is another step of the same measure: both say the amount of credit.
- B23: «overdraft», «premises» and «goes bust» stay: other words would not be the ones of the bank or of the sources.
- L24: how many times earnings cover the debt, and who prepared the accounts: the page does not know the second, and the first is a ratio that nobody asked the core for.
- P2: a comparison with other tools on the same case, and a walk with an owner: not in the time that is left.

### Two more, on page 5, who tried again the 29 grave findings
21 were gone, 8 partly, and they found 4 new ones. What was the page's:

| Code | Now |
|---|---|
| N1 a yearly figure placed from the list went in as monthly | the period of its own sentence is chosen beside the place, and it is seen; if the sentence does not say it, «a month or a year?» is asked and the run waits |
| N2, L5 «We are growing» made every month half as large again | the button is out. Twelve months that rise say that this page reads a season and does not simulate growth, and nothing runs until «It is my season» |
| N3 «27% more» was 37% | divided by the total of the months, and it says what to correct |
| K3 the note of the guess was dropped beside a wide number | on a computer it is under the headline, always; on a phone, under the number |
| B3 the red number was not of her main danger | one line says what is most often behind the years that ran out, and whether it is enough alone |
| K4 a poor reading, and the days of a customer had no place | «It placed few of your figures: this reading went badly, and the short form is safer», with the way to it; «when this customer pays me» is in the list |
| L15, T1 with a plan the squares told the figures of today, in green | the figures are of the year with the plan or are not there; the key says «no longer ten days without money» |
| B22 it asked what she had answered | a credit line that the words deny and goods whose share was given are not asked |

### How long it takes now
`tests/slow.py`, version 5, one run of each on 24 December, on a laptop that was making a video at the same time and at low priority; the button is pressed as soon as it can be.

| | First number | First blows | First plans | Every pair | Whole result |
|---|---:|---:|---:|---:|---:|
| This computer | 1.1 s | 1.9 s | 7.5 s | 4.4 s | 20 s |
| 4G | 1.9 s | 2.7 s | 7.4 s | 4.8 s | 18 s |
| Slow 4G | 5.7 s | 6.4 s | 11 s | 8.5 s | 23 s |
| Processor slowed four times | 4.5 s | 6.6 s | 12 s | 43 s | 84 s |
| 4G and processor slowed four times | 4.5 s | 8.4 s | 16 s | 52 s | 100 s |
