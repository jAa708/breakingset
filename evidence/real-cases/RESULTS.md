# Twelve real companies that ran into insolvency: ten closed, two reorganised (25-Dec-2026)

Six small ones of the United Kingdom, and six of the United States drawn by lot. **Ten have no name here: some of these businesses go on under other owners.** The two with a name are public companies that told it themselves to the regulator; what is told is about the old company, not about who runs its businesses today. How they were chosen, and what was known before, is in [PLAN.md](PLAN.md). Every sentence is in [cases.json](cases.json).

| Company | What came after its last accounts, and whether our list has it | Reason, in the papers that we read |
|---|---|---|
| A machine shop, about 20 people, United Kingdom, 2023 | A lender put in an administrator (roughly) | None: the paper does not say what the judgments against it were for |
| An engineering firm, about 20, United Kingdom, 2010s | There was trouble with the materials (roughly); the job left no profit (not) | **One**: a single chain, on one contract |
| A road haulier, about 60, United Kingdom, 2010s | Two contracts were lost (ours); fuel got dearer (ours) | **Two**, and an uncertainty that is not an event |
| A maker of electrical parts, about 120, United Kingdom, 2020s | A contract was lost (ours); its owner put in no more money (not) | **Two**, and new work that did not come |
| A group of bakeries, about 220, United Kingdom, 2020s | Several large contracts were lost; sales fell in the lockdowns; ingredients and energy got dearer; wages went up (all ours) | **Four** |
| A bakery, about 240, United Kingdom, 2010s | A sister company closed owing it money (roughly); a new range left little margin (roughly); suppliers asked to be paid first (not) | **Three** |
| A maker of materials, about 260, United States, 2020s | Sales fell by a fifth (ours); its credit line was called in (roughly); two larger loans were called in (not) | None. The court's papers were not read |
| Lightning eMotors, electric vans and buses, 269, United States, 2023 | It called back vehicles (not); a battery supplier went bankrupt (roughly); its shares were suspended (not) | None. Its lender's complaint to the court was not read |
| AppHarvest, indoor farms, about 500, United States, 2023 | A lender called in its loan (not); a landlord gave notice (not); a second lender called in its loan (not) | None. In court, by the press: smaller crops than expected and high running costs. That paper was not read |
| A maker of parts for cars, more than 500, United States, 2020s | It did not pay interest (not); a customer ended its contract (roughly) | Two states, no event |
| A company that reorganised, United States | A lender moved to sell its security (not) | **One** |
| Another that reorganised, United States | Nothing after its last report | Several, all older than that report |

## What it adds up to
- **Of the twelve, four name several events as the reason, two name one, and in six we found no later event as the reason in the papers that we read.** For four of those six, the court's papers were not read.
- **26 events:** this page plays 8, plays 7 only roughly, and does not have 11. In the six small ones, 7, 4 and 3. In the six of the United States, 1, 3 and 8.
- **A lender called in its money or took over in five of the twelve.** Our list has that only roughly, for a credit line. It is what we lack most.
- **Also not in our list:** suppliers that ask to be paid first, a landlord that ends the lease, an owner that puts in no more money, a job that stops leaving profit, a product called back, shares suspended by an exchange.
- In ten of the twelve, the papers from before already showed losses or large debts. The two bakery cases had shown a profit.

## Beside them, a larger count that is not ours
In the United States, 781 businesses that filed for bankruptcy in 1994 told researchers why. 58% of them gave two or more reasons ([study of 1998](https://web.archive.org/web/20121019084727id_/http://archive.sba.gov/ADVO/research/rs188tot.pdf), page 22). These are their own reasons, only one in four could be reached, and it does not prove that one alone would have been survived. Taxes, illness and bad management count as reasons. The sample took similar numbers of each kind of bankruptcy, so it is not the figure of the country.

## What it does not say
- Twelve are not a sample. No percentage can be taken from them, nor that companies usually fall by two blows together.
- What the directors expected is what they wrote when they signed. No paper read here says that they knew otherwise.
- Our engine finds the six of the United States out of cash with **no blow at all**. It says the same of 1,853 of 5,460 reports of companies that did not fail. The two figures go together. None of the twelve was tried in the page before it closed.
- Administrators often repeat what the directors said, and a date in a paper is not a cause.

## How it was checked
An AI read the papers. Three other AI readers checked the first version against them, a fourth checked the correction, and this one has what they asked for. `python check_quotes.py --papers FOLDER` finds the 4 quotations of the two companies with a name letter by letter, and counts everything again. How each company is today was looked up on 25 December 2026. What the press says of one paper of the court was read in [an article of Food Dive](https://www.fooddive.com/news/appharvest-bankruptcy-indoor-farming-martha-stewart-jd-vance/689040/) of 26 July 2023, through a tool that summarises the page, and not in that paper.

Five more were looked at and left out: three with no public paper from before, one with about 280 people, and one whose papers do not say how many. Two of them gave one single reason, Covid.
