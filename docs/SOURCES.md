# Where the figures come from

Written by `docs/build_sources.py` from the files in `data/`. Do not edit it by hand. What the source says is shortened and in our words; the link opens the original.

## The 15 blows

How often each one happens is measured in official series for 7, comes from surveys for 5 and is an assumption for 3. Low, typical and high are kinds of company or places. They are not a margin of error. The page lets the person change each one.

| Blow | Typical chance in a year | For | How often | How hard | How long |
|---|---|---|---|---|---|
| A large customer leaves | 9.9 of 100 years | each customer | from surveys | from surveys | **assumption** |
| A large customer goes bust | 0.49 of 100 years | each customer | measured | **assumption** | measured |
| A large customer pays late | 4.2 of 100 years | each customer | measured | measured | measured |
| Sales fall | 24 of 100 years | the company | measured | measured | measured |
| A key supplier fails | 10 of 100 years | the company, split between its key suppliers | **assumption** | **assumption** | **assumption** |
| A main input gets dearer | 20 of 100 years | each supplier | measured | **assumption** | measured |
| A cyberattack stops the operation | 2.3 of 100 years | the company | from surveys | **assumption** | from surveys |
| A key person leaves or falls ill | 8 of 100 years | the company | **assumption** | from surveys | **assumption** |
| The bank cuts or does not renew the credit line | 7 of 100 years | the company | from surveys | **assumption** | **assumption** |
| Interest rates rise | 19 of 100 years | the company | measured | measured | measured |
| The premises or equipment stop | 4.4 of 100 years | the company | from surveys | **assumption** | from surveys |
| A lawsuit or a fine | 11 of 100 years | the company | from surveys | from surveys | from surveys |
| The platform or channel it sells through closes its account | 2.7 of 100 years | each platform | **assumption** | **assumption** | **assumption** |
| Staff cost jumps | 25 of 100 years | the company | measured | **assumption** | measured |
| The currency moves against it | 15 of 100 years | the company | measured | measured | measured |

### A large customer leaves

Low 5.4 of 100 years, typical 9.9 of 100 years, high 34 of 100 years. Turned round from how long relationships last. UK SMEs: 51% of largest contracts were six years old or more (64% of those who knew the age), which gives 11% and 7% a year if the chance is the same every year; US listed suppliers: 7.58 years on average, 13% a year. Typical is the mean of the three. Low is 1 in 17 years (closest relationships, US). High: 34.71% of reported links in US listed firms last a single year.

Assumptions of ours:
- The chance of ending is the same every year of the relationship.
- The lost sales are not replaced in twelve months.

| Source | Year | Place | What it says |
|---|---|---|---|
| [UK Department for Business, ORC International](https://assets.publishing.service.gov.uk/media/5a79cdb440f0b670a80258a3/12-1196-exploring-how-smes-interact-with-large-businesses.pdf) | 2012 | United Kingdom | share of SMEs whose largest supply contract had been in place six years or more: six or more years (51%) |
| [UK Department for Business, ORC International](https://assets.publishing.service.gov.uk/media/5a79cdb440f0b670a80258a3/12-1196-exploring-how-smes-interact-with-large-businesses.pdf) | 2012 | United Kingdom | share of SMEs with more than half of sales in one contract: largest supply contract (17%) |
| [Universidad Carlos III de Madrid (working paper)](https://e-archivo.uc3m.es/rest/api/core/bitstreams/509f42c1-b797-4242-ac9c-c153d23fc0d6/content) | paper undated in our copy | United States, listed firms | average length of a major customer relationship, ordinary group: 7.58 years |
| [Lancaster University (Review of Finance manuscript)](https://eprints.lancs.ac.uk/id/eprint/74731/1/RoF_MS3411_2_Manuscript_March25.pdf) | 2015 | United States, listed firms | share of reported customer links that last only one year: 34.71% |
| [Munich Personal RePEc Archive](https://mpra.ub.uni-muenchen.de/58435/1/MPRA_paper_58435.pdf) | 2014 | United States, listed firms | share of sales made by the 1.89 major customers an average supplier has: 33 percent |
| [The Adviser, on ScotPac SME Growth Index](https://www.theadviser.com.au/broker/47224-smes-at-risk-from-overdependence-on-one-client-scotpac) | 2025 | Australia | sales SMEs expect to lose with one key client: 22 per cent |

### A large customer goes bust

Low 0.49 of 100 years, typical 0.49 of 100 years, high 1.1 of 100 years. Share of companies of England and Wales that enter insolvency in a year: now, and in 2008-09 (high).

Assumptions of ours:
- Nothing of what it owes is recovered within the year.
- A customer of yours fails as often as any company of England and Wales.

| Source | Year | Place | What it says |
|---|---|---|---|
| [UK Insolvency Service](https://www.gov.uk/government/statistics/company-insolvencies-november-2026/commentary-company-insolvency-statistics-november-2026) | 2026 | England and Wales | share of companies that enter insolvency in a year: 49.3 per 10,000 |

### A large customer pays late

Low 3.2 of 100 years, typical 4.2 of 100 years, high 6.3 of 100 years. Share of large UK payers that in a year became 15 days or more slower: all years (typical), the best one since 2019 (2024, low) and the worst (2020, high).

Assumptions of ours:
- Your customers behave like large UK companies, which have to publish how they pay. Small and foreign ones may be worse.
- The records are averages over all the suppliers of each payer: for one of them the delay can be longer.

| Source | Year | Place | What it says |
|---|---|---|---|
| [UK Department for Business and Trade, Longitudinal Small Business Survey](https://www.gov.uk/government/statistics/small-business-survey-2025-businesses-with-employees/longitudinal-small-business-survey-2025-sme-employers-businesses-with-1-to-249-employees) | 2025 | United Kingdom | share of all SME employers that call late payment a problem: This equates to 28% of all SME employers |
| [UK government, Payment practices reporting (own calculation)](https://check-payment-practices.service.gov.uk/export) | 2017-2026 | United Kingdom | 4.25% of large payers took 15 days or more longer than a year before, 84,714 comparisons; between 3.23% (2024) and 6.34% (2020). Those took 22 days more in the middle case, 47 in one of ten, 133 in one of a hundred. Half were still that slow half a year later, 42% a year later |

### Sales fall

Low 16 of 100 years, typical 24 of 100 years, high 34 of 100 years. Share of firm-years in which sales fell 10% or more against the year before, Polish companies 2000-2013: largest quarter by assets, all, smallest quarter. Cross-check: 31% of UK SME employers sold less in 2025 (any fall).

Assumptions of ours:
- The fall is spread evenly over the year.

| Source | Year | Place | What it says |
|---|---|---|---|
| [UCI repository, Polish companies (EMIS)](https://archive.ics.uci.edu/dataset/365/polish+companies+bankruptcy+data) | 2000-2013 | Poland | share of firm-years with sales down 10% or more: 23.8%, own calculation from the file |
| [UCI repository, Polish companies (EMIS)](https://archive.ics.uci.edu/dataset/365/polish+companies+bankruptcy+data) | 2000-2013 | Poland | size of the fall exceeded in one fall out of ten: 50%, own calculation from the file |
| [UK Department for Business and Trade, Longitudinal Small Business Survey](https://www.gov.uk/government/statistics/small-business-survey-2025-businesses-with-employees/longitudinal-small-business-survey-2025-sme-employers-businesses-with-1-to-249-employees) | 2025 | United Kingdom | share of SME employers that sold less than a year before: 31% of SME employers reported a decrease in turnover |
| [World Bank, World Development Indicators](https://api.worldbank.org/v2/country/all/indicator/NY.GDP.MKTP.KD.ZG?format=json&per_page=20000) | 2000-2025 | 215 economies | share of country-years in which the whole economy shrank: 15.9%, own calculation from the file |

### A key supplier fails

Low 2.4 of 100 years, typical 10 of 100 years, high 41 of 100 years. Low: at least one of five key suppliers becomes insolvent (UK rate). Typical is an ASSUMPTION: 2.4% of UK businesses could not get what they needed in any month, read as spells of about three months. High: 41% of US small employers reported supply chain problems in 2023, most of them short of a stop.

Assumptions of ours:
- The typical chance, one year in ten, is ours, between two published figures.
- How long it lasts has no source.

| Source | Year | Place | What it says |
|---|---|---|---|
| [UK Insolvency Service](https://www.gov.uk/government/statistics/company-insolvencies-november-2026/commentary-company-insolvency-statistics-november-2026) | 2026 | England and Wales | chance that at least one of five suppliers becomes insolvent in a year: 2.4%, own calculation from the file |
| [UK Office for National Statistics, Business Insights and Conditions Survey, wave 170](https://www.ons.gov.uk/file?uri=/economy/economicoutputandproductivity/output/datasets/businessinsightsandimpactontheukeconomy/bicswave170/bicswave170publicationdataset.xlsx) | 2026 | United Kingdom | share of all businesses unable to get goods or services they needed within the UK, November 2026 (another 5.9% had to change supplier): 0.024 |
| [US Federal Reserve Banks, Small Business Credit Survey](https://www.fedsmallbusiness.org/-/media/project/clevelandfedtenant/fsbsite/reports/2024/2024-report-on-employer-firms.pdf) | 2023 | United States | share of small employers with supply chain problems in the year (60% in 2022): Forty-one percent reported supply chain issues in 2023 |
| [Bahal, Jenkins and Lenzo, Reserve Bank of Australia workshop](https://www.rba.gov.au/publications/workshops/research/2025/pdf/rba-workshop-2025-bahal-jenkins-lenzo.pdf) | 2025 | United States, listed firms | fall in sales growth when a disaster hits at least one supplier: approximately three percentage points |
| [Business Continuity Institute](https://www.thebci.org/static/340ffa9b-03b4-4baf-9add7071cbbea758/BCI-Supply-Chain-Resilience-Report-2023.pdf) | 2023 | worldwide, mostly larger organisations | share with NO significant supply disruption in the past 12 months (43.2% had one to five, 21.2% did not know): 13.0% |

### A main input gets dearer

Low 10 of 100 years, typical 20 of 100 years, high 29 of 100 years. Share of years with a rise of 25% or more from one December to the next (electricity: second half against second half). Low: business electricity in Europe. Typical: 68 commodity series of the World Bank. High: its ten energy series, several of them versions of the same crude oil.

Assumptions of ours:
- Half of a rise in world prices reaches your invoice.
- You pass part of it on from the first day, as US firms expect to.

| Source | Year | Place | What it says |
|---|---|---|---|
| [World Bank, Pink Sheet of commodity prices](https://thedocs.worldbank.org/en/doc/18675f1d1639c7a34d463f59263ba0a2-0050012025/related/CMO-Historical-Data-Monthly.xlsx) | 2000-2025 | world | share of series-years with a rise of 25% or more: 20.1%, own calculation from the file |
| [Eurostat, nrg_pc_205](https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/nrg_pc_205/?format=TSV&compressed=false) | 2008-2025 | 41 European countries | share of years with business electricity up 25% or more: 10.3%, own calculation from the file |
| [US Federal Reserve Banks, Small Business Credit Survey](https://www.fedsmallbusiness.org/reports/survey/2026/2026-report-on-employer-firms) | 2025 | United States | share of firms with foreign inputs whose cost rose that passed at least part on to customers: Seventy-six percent |
| [Federal Reserve Bank of Atlanta](https://www.atlantafed.org/research-and-data/publications/policy-hub-macroblog/2025/06/05/worried-about-tariff-passthrough-onto-prices-so-are-business-execs) | 2025 | United States | firms expect to pass on 51.1% of a 10% cost rise and 47.3% of a 25% rise |

### A cyberattack stops the operation

Low 1 of 100 years, typical 2.3 of 100 years, high 7 of 100 years. Share of UK businesses targeted with ransomware in 12 months: 1% in 2025/26, 3% in each of the two years before (typical is the mean of the three), 7% of large businesses. Cross-check: 3.43% of EU enterprises with 10 or more people lost their systems to an attack in 2023.

Assumptions of ours:
- No source gives the share of sales lost while the computers are down.
- Costs are averages of insured incidents in larger firms.

| Source | Year | Place | What it says |
|---|---|---|---|
| [UK government, Cyber security breaches survey](https://www.gov.uk/government/statistics/cyber-security-breaches-survey-20252026/cyber-security-breaches-survey-20252026) | 2026 | United Kingdom | share of businesses hit by ransomware in 12 months: 1% this year down from 3% in both |
| [Eurostat](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=ICT_security_in_enterprises) | 2023 | European Union, 10 or more people | share of enterprises whose systems were unavailable because of an attack: 3.43% of enterprises (Eurostat has this page closed until 4 January 2027) |
| [Coveware](https://www.coveware.com/blog/2022/2/2/law-enforcement-pressure-forces-ransomware-groups-to-refine-tactics-in-q4-2021) | 2021 | worldwide, clients of the firm | average length of the interruption in ransomware cases: 20 Days |
| [NetDiligence Cyber Claims Study](https://risc.nlc.org/wp-content/uploads/2025/09/NetDiligence-Cyber-Claims-Study-2025-Report-.pdf) | 2025 | mostly United States | average cost of an insured incident at SMEs, whose average yearly sales are 108 million dollars; 1.8 million when the business stopped: 264K |

### A key person leaves or falls ill

Low 0.38 of 100 years, typical 8 of 100 years, high 21 of 100 years. Low: death rate at ages 45-54 (381.2 per 100,000 a year). High: a key employee who leaves at the rate of any US worker, 21% a year. Typical is an ASSUMPTION between both, for illness, a departure or a death among one or two key people.

Assumptions of ours:
- The yearly chance, 8%, is ours, between the death rate of people aged 45 to 54 and the rate at which any worker quits.
- How much a larger company depends on one person.

| Source | Year | Place | What it says |
|---|---|---|---|
| [Becker and Hvide, IZA Discussion Paper 7146](https://docs.iza.org/dp7146.pdf) | 2013 | Norway | average fall in sales after the founder dies: about 60 percent |
| [US National Center for Health Statistics](https://www.cdc.gov/nchs/data/databriefs/db581.pdf) | 2025 | United States | deaths a year per 100,000 people aged 45-54: 386.9 to 381.2 |
| [US Bureau of Labor Statistics, JOLTS, via FRED](https://fred.stlouisfed.org/graph/fredgraph.csv?id=JTSQUR) | 2026 | United States | chance that a worker quits within a year, from the monthly rate: 21.4%, own calculation from the file |
| [Financial Planning Today, on a UK business survey](https://financialplanningtoday.co.uk/news/1-in-2-firms-would-fail-if-key-personnel-were-lost-report) | 2012 | United Kingdom | share of firms ever hit by the loss of someone key; 44% of them lost sales: 14 per cent |
| [Legal & General](https://group.legalandgeneral.com/en/newsroom/press-releases/one-in-four-of-uk-smes-would-close-immediately-after-losing-a-key-person) | 2019 | United Kingdom | share of small firms that say they would close at once if a key person died or fell seriously ill: 26% |
| [Washington Center for Equitable Growth](https://equitablegrowth.org/wp-content/uploads/2020/12/122120-turnover-costs-ib.pdf) | 2020 | United States, 31 case studies | replacing a worker costs a median of 23.5% and a mean of 39.6% of yearly pay |

### The bank cuts or does not renew the credit line

Low 2.7 of 100 years, typical 7 of 100 years, high 13 of 100 years. Low: UK banks closed 2.7% of small business accounts in a year. Typical: 7% of euro area firms for which loans matter met obstacles. High: 60% of US small employers asked for finance and 22% of them got nothing. No source counts cut lines directly.

Assumptions of ours:
- Half of the line in the middle case is ours.
- What is owed above the new limit is claimed after 60 days. Banks often turn it into a loan instead; that is not simulated.
- Conditions on the accounts (covenants) are not simulated.

| Source | Year | Place | What it says |
|---|---|---|---|
| [European Central Bank, SAFE survey](https://www.ecb.europa.eu/stats/ecb_surveys/safe/html/ecb.safe202610.en.html) | 2026 | euro area | share of firms for which bank loans matter that met obstacles: 7% faced obstacles |
| [US Federal Reserve Banks, Small Business Credit Survey](https://www.fedsmallbusiness.org/reports/survey/2026/2026-report-on-employer-firms) | 2025 | United States | share of applicants that got no finance: 22% received none |
| [UK House of Commons, debate of 9 May 2024](https://www.theyworkforyou.com/debates/?id=2024-05-09b.710.1) | 2024 | United Kingdom | business accounts closed by banks in 2023: over 140,000 |
| [PYMNTS, on the Treasury Committee release](https://pymnts.com/?p=1866162) | 2024 | United Kingdom | the same closures as a share of small business accounts: 2.7% |
| [Federal Reserve, Senior Loan Officer Survey via FRED](https://fred.stlouisfed.org/graph/fredgraph.csv?id=SUBLPDCISTMOTHNQ) | 1990-2026 | United States | net % of banks cutting the size of small firms' lines in recession quarters (0.6 otherwise): 19.5%, own calculation from the file |

### Interest rates rise

Low 15 of 100 years, typical 19 of 100 years, high 21 of 100 years. Share of country-years in which the central bank rate ended the year at least 1 point higher: rich economies, all 41, the others.

Assumptions of ours:
- Your loans have a fixed payment.

| Source | Year | Place | What it says |
|---|---|---|---|
| [Bank for International Settlements, central bank policy rates](https://data.bis.org/static/bulk/WS_CBPOL_csv_flat.zip) | 2000-2025 | 41 economies | share of years with a rise of 1 point or more: 19.4%, own calculation from the file |
| [Bank for International Settlements, central bank policy rates](https://data.bis.org/static/bulk/WS_CBPOL_csv_flat.zip) | 2000-2025 | 41 economies | points added in one rise out of ten: 5.08, own calculation from the file |
| [European Central Bank, SAFE survey](https://www.ecb.europa.eu/stats/ecb_surveys/safe/html/ecb.safe202610.en.html) | 2026 | euro area | size of the survey in which a net share of firms reported dearer bank loans in the third quarter of 2026: 12,822 enterprises |

### The premises or equipment stop

Low 0.28 of 100 years, typical 4.4 of 100 years, high 8.8 of 100 years. Low: fires alone in business premises of England. Typical and high: share of US small firms with losses from a natural disaster in 12 months (7% in 2019, 14% in 2021) x the 63% of them that had to close.

Assumptions of ours:
- Repairs are paid by the property insurance, so only the lost sales are simulated: a company without it is worse off than shown.
- 30 days as the middle case.
- Share of sales that needs the premises, by sector, when you do not say it.

| Source | Year | Place | What it says |
|---|---|---|---|
| [Federal Reserve Bank of New York, Liberty Street Economics](https://libertystreeteconomics.newyorkfed.org/2022/09/how-do-natural-disasters-affect-u-s-small-business-owners/) | 2021 | United States | share of small firms with disaster losses in 12 months: from 7 percent in 2019 to 14 percent in 2021 |
| [Federal Reserve Bank of New York, Liberty Street Economics](https://libertystreeteconomics.newyorkfed.org/2022/09/small-business-recovery-after-natural-disasters) | 2021 | United States | share of firms with disaster losses that had to close for a time: Sixty-three percent |
| [Federal Reserve Bank of New York, Liberty Street Economics](https://libertystreeteconomics.newyorkfed.org/2023/11/small-business-recovery-after-natural-disasters-in-the-feds-second-district) | 2022 | New York, New Jersey, Connecticut | share of closures over within three months: 90 percent of businesses shut down for three months or less |
| [UK government, table FIRE0301](https://assets.publishing.service.gov.uk/media/6a5f679ec90f6c01420badfa/FIRE0301.xlsx) | 2025-2026 | England | fires in offices, shops, plants, hotels, food and leisure premises in a year: 5,579, own calculation from the file |
| [UK Valuation Office Agency](https://www.gov.uk/government/statistics/non-domestic-rating-stock-of-properties-march-2026/non-domestic-rating-stock-of-properties-statistical-commentary) | 2026 | England | non-domestic properties in England, 31 March 2026: 2.01 million |
| [Eurostat](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=ICT_security_in_enterprises) | 2023 | European Union, 10 or more people | share of enterprises whose systems went down because of a hardware or software breakdown: 17.97% of enterprises (Eurostat has this page closed until 4 January 2027) |

### A lawsuit or a fine

Low 5.9 of 100 years, typical 11 of 100 years, high 15 of 100 years. Typical: 10.5% of US companies get a claim from their staff in a year. Low and high, from the UK survey that gives the sizes: 13% to 33% of small firms had a problem about staff, tax, premises or rules (the four kinds overlap), and 45% of the problems had a cost.

Assumptions of ours:
- A claim costs the same to a larger company, and the same at the exchange rate in countries with lower prices.
- Lawyers are paid with the claim, not along the way.
- When the currency is not known: 0.25% and 4.1% of yearly sales, the same amounts for sales of half a million pounds.

| Source | Year | Place | What it says |
|---|---|---|---|
| [UK Legal Services Board, In Need of Advice](http://legalservicesboard.org.uk/wp-content/media/In-Need-of-Advice-report.pdf) | 2013 | England and Wales | share of small firms with a legal problem in 12 months: 38% of surveyed small businesses |
| [UK Legal Services Board, In Need of Advice](http://legalservicesboard.org.uk/wp-content/media/In-Need-of-Advice-report.pdf) | 2013 | England and Wales | median loss per problem in pounds; the mean is 13,812 without the ten largest: 1,235 |
| [Hiscox Guide to Employee Lawsuits](https://www.hiscox.com/documents/2017-Hiscox-Guide-to-Employee-Lawsuits.pdf) | 2016 | United States | chance that a company gets an employment charge in a year: 10.5% |
| [Hiscox Guide to Employee Lawsuits](https://www.hiscox.com/documents/2017-Hiscox-Guide-to-Employee-Lawsuits.pdf) | 2017 | United States | average cost in dollars of the 24% of claims that ended in payment: $160,000 |

### The platform or channel it sells through closes its account

Low 1 of 100 years, typical 2.7 of 100 years, high 5 of 100 years. No source gives a yearly rate for sellers. Typical borrows the 2.7% of small business bank accounts that UK banks closed in 2023. High: 46% of EU firms on platforms had problems and 11% of those were suspensions, over the whole relationship and not per year. Low is an assumption.

Assumptions of ours:
- No source gives a yearly chance for sellers: 2.7% is the share of small business bank accounts closed by UK banks in a year.
- The length is ours, from «several weeks or months».

| Source | Year | Place | What it says |
|---|---|---|---|
| [European Commission, impact assessment on platforms and businesses](https://www.parlament.gv.at/dokument/XXVI/EU/19200/imfname_10804227.pdf) | 2018 | European Union | share of firms on platforms that had problems with them: nearly half (46%) of business users |
| [European Commission, impact assessment on platforms and businesses](https://www.parlament.gv.at/dokument/XXVI/EU/19200/imfname_10804227.pdf) | 2018 | European Union | share of the firms with problems that named a suspended account: suspension of their account (11%) |
| [PYMNTS, on the UK Treasury Committee release](https://pymnts.com/?p=1866162) | 2024 | United Kingdom | share of small business bank accounts closed by banks in a year, used as the nearest measured rate: 2.7% |
| [Eurostat](https://ec.europa.eu/eurostat/statistics-explained/index.php/E-commerce_statistics) | 2024 | European Union, 10 or more people | share of firms selling on the web that use a marketplace; marketplaces are only 1.30% of all sales: 45% used an e-commerce marketplace (Eurostat has this page closed until 4 January 2027) |

### Staff cost jumps

Low 5 of 100 years, typical 25 of 100 years, high 49 of 100 years. Share of country-years in which the hourly labour cost of business rose 7% or more: Western Europe, all 28 countries, Central and Eastern Europe with Turkey. In 2021-2025 it was 46% for all.

Assumptions of ours:
- Staff cost is passed on like any other cost.

| Source | Year | Place | What it says |
|---|---|---|---|
| [Eurostat, labour cost index lc_lci_r2_q](https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/lc_lci_r2_q/?format=TSV&compressed=false) | 2001-2025 | 28 European countries | share of years with hourly labour cost up 7% or more: 24.7%, own calculation from the file |
| [Eurostat, earn_mw_cur](https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/earn_mw_cur/?format=TSV&compressed=false) | 2000-2026 | 38 European countries | share of years with the minimum wage up 10% or more: 26.6%, own calculation from the file |
| [CIPD](https://www.cipd.org/uk/about/public-policy/our-calls-for-action/response-low-pay-commission/) | 2025 | United Kingdom | share of employers for which the April 2025 minimum wage rise raised wage costs significantly: 22% of employers |
| [Federal Reserve Bank of Atlanta](https://www.atlantafed.org/research-and-data/publications/policy-hub-macroblog/2025/06/05/worried-about-tariff-passthrough-onto-prices-so-are-business-execs) | 2025 | United States | firms expect to pass on 51.1% of a 10% cost rise and 47.3% of a 25% rise |

### The currency moves against it

Low 12 of 100 years, typical 15 of 100 years, high 19 of 100 years. Share of years in which a currency lost 10% or more against the dollar, December to December: ten advanced currencies, all 168, the floating ones of the rest.

Assumptions of ours:
- Only applied when you say you buy abroad. Exporters gain with this blow and that is not simulated.

| Source | Year | Place | What it says |
|---|---|---|---|
| [Bank for International Settlements, US dollar exchange rates](https://data.bis.org/static/bulk/WS_XRU_csv_flat.zip) | 2000-2025 | 168 currencies | share of years with a loss of 10% or more: 14.7%, own calculation from the file |
| [Bank for International Settlements, US dollar exchange rates](https://data.bis.org/static/bulk/WS_XRU_csv_flat.zip) | 2000-2025 | 168 currencies | loss exceeded in one fall out of ten: 42.15%, own calculation from the file |
| [US Federal Reserve Banks, Small Business Credit Survey](https://www.fedsmallbusiness.org/reports/survey/2026/2026-report-on-employer-firms) | 2025 | United States | share of small employers that bought some inputs abroad: Forty-eight percent |
| [Federal Reserve Bank of Atlanta](https://www.atlantafed.org/research-and-data/publications/policy-hub-macroblog/2025/06/05/worried-about-tariff-passthrough-onto-prices-so-are-business-execs) | 2025 | United States | firms expect to pass on 51.1% of a 10% cost rise and 47.3% of a 25% rise |

### Blows that pull other blows

26 links. 9 are measured, 1 comes from a survey and 16 are assumptions. The strength is the extra chance of the second blow once the first has happened: 0 is no link, 1 is certain. Two things that come together are not always cause and effect.

| When this happens | this becomes likelier | Strength | Kind |
|---|---|---|---|
| A large customer leaves | The bank cuts or does not renew the credit line | 0.15 | **assumption** |
| A large customer goes bust | The bank cuts or does not renew the credit line | 0.1 | **assumption** |
| A large customer pays late | The bank cuts or does not renew the credit line | 0.1 | **assumption** |
| A large customer pays late | A key supplier fails | 0.05 | **assumption** |
| Sales fall | The bank cuts or does not renew the credit line | 0.327 | measured |
| Sales fall | A large customer goes bust | 0.121 | measured |
| Sales fall | A large customer leaves | 0.15 | **assumption** |
| A key supplier fails | A large customer leaves | 0.1 | **assumption** |
| A key supplier fails | A main input gets dearer | 0.1 | **assumption** |
| A main input gets dearer | Interest rates rise | 0.154 | measured |
| A main input gets dearer | Staff cost jumps | 0.053 | measured |
| A cyberattack stops the operation | A lawsuit or a fine | 0.05 | **assumption** |
| A cyberattack stops the operation | A large customer leaves | 0.05 | **assumption** |
| A key person leaves or falls ill | A large customer leaves | 0.15 | **assumption** |
| A key person leaves or falls ill | The bank cuts or does not renew the credit line | 0.1 | **assumption** |
| The bank cuts or does not renew the credit line | A key supplier fails | 0.05 | **assumption** |
| Interest rates rise | Staff cost jumps | 0.457 | measured |
| Interest rates rise | Sales fall | 0.04 | measured |
| Interest rates rise | The bank cuts or does not renew the credit line | 0.1 | **assumption** |
| The premises or equipment stop | A key supplier fails | 0.1 | **assumption** |
| The premises or equipment stop | A large customer leaves | 0.1 | **assumption** |
| A lawsuit or a fine | A large customer leaves | 0.071 | from surveys |
| Staff cost jumps | Interest rates rise | 0.127 | measured |
| The currency moves against it | Interest rates rise | 0.238 | measured |
| The currency moves against it | Sales fall | 0.144 | measured |
| The currency moves against it | A main input gets dearer | 0.5 | **assumption** |

A common crisis like the one of 2020 is a switch of the page, off unless you ask for it. Its pace, 5.3 of 100 years, is an assumption: one year like 2020 in the 19 years of the sales data (2007 to 2026). One case says little: switch, off unless asked.

## The 15 protections

How each one works in the calculation, what its price rests on and what we assume. Confidence is ours: high means several sources that agree, low means that the price was measured on something else.

### Cash reserve, from your own savings

Part of what the owners take stays in the company every month, in a separate account, until it covers a number of days of bills. Levels: 10 days of bills; 20 days of bills; 30 days of bills. Confidence: high.

Assumptions of ours:
- The owners can live with less for that time.
- If you already have the money outside the company, putting it in is quicker: change the cash of today.

| Source | Year | Place | What it says |
|---|---|---|---|
| [JPMorgan Chase Institute](https://www.jpmorganchase.com/institute/all-topics/business-growth-and-entrepreneurship/report-cash-flows-balances-and-buffer-days) | 2016 | United States | median 27 cash buffer days; 25th percentile 13; 75th percentile 62 |
| [FDIC](https://www.fdic.gov/national-rates-and-rate-caps) | 2026 | United States | money market 0.64%, interest checking 0.07%, 3-month Treasury 4.32% |
| [Federal Reserve Bank of Kansas City](https://www.kansascityfed.org/surveys/small-business-lending-survey/small-business-lending-q3-2026/) | 2026 | United States | median variable rate on new small-business term loans at urban banks 7.2% |
| [Wells Fargo](https://wellsfargo.com/biz/business-credit/lines-of-credit/unsecured-business-line) | 2026 | United States | unsecured line as low as prime + 1.75%; prime 7.25% on 10 December 2026 |

### Credit line agreed in advance

A bank agrees to lend up to a limit when you ask, before you need it. Levels: A third of what a bank may give; Two thirds of what a bank may give; All that a bank may give. Confidence: high.

Assumptions of ours:
- The bank says yes. Many will offer less, will look at two or three years of accounts, and will review it every year.
- 80% of what customers owe is what lenders advance on invoices (British Business Bank: 80% to 90%); 10% of sales as a ceiling is ours.
- The marks «no blow» and «no two blows» do not count on it: three in four credit lines of small US firms last a year or less, and the bank keeps the last word (New York Fed, Staff Report 942).

| Source | Year | Place | What it says |
|---|---|---|---|
| [JPMorgan Chase](https://www.chase.com/business/banking/loans/business-line-of-credit) | 2026 | United States | annual fee 0.25% of the line, minimum 200 and maximum 750 dollars; no origination fee |
| [Wells Fargo](https://www.wellsfargo.com/biz/business-credit/lines-of-credit/prime-line-of-credit/) | 2026 | United States | 0.25% annual fee; from prime + 0.10%; limits 100,000 to 3,000,000 dollars |
| [US Securities and Exchange Commission (ACCO Brands annual report)](https://www.sec.gov/Archives/edgar/data/712034/000071203422000009/abd-20211231.htm) | 2021 | United States | commitment fee on undrawn amounts 0.20% to 0.50% a year |
| [Wall Street Prep](https://www.wallstreetprep.com/knowledge/commitment-fee/) | 2026 | International | 0.25% to 1.0% a year on the unused part |
| [NerdWallet](https://nerdwallet.com/business/loans/learn/sba-loan-rates) | 2026 | United States | ceiling prime + 6.5% for variable loans up to 50,000 dollars |
| [Federal Reserve Bank of New York](https://www.newyorkfed.org/medialibrary/media/research/staff_reports/sr942.pdf) | 2020 | United States | small and medium firms get much shorter maturity lines and have expiring credit more often |

### Cap on the weight of the largest customer

No single customer is allowed to be more than a set share of your sales; growth is pointed at the others. Levels: Ceiling of 40%; Ceiling of 30%; Ceiling of 20%. Confidence: low.

Measured on something else: The yearly cost is an ordinary marketing budget; it was not measured as the cost of replacing a large customer.

Assumptions of ours:
- The new customers are found, and pay like the small ones you have.

| Source | Year | Place | What it says |
|---|---|---|---|
| [Office of the Comptroller of the Currency](https://occ.gov/publications-and-resources/publications/comptrollers-handbook/files/asset-based-lending/pub-ch-asset-based-lending.pdf) | 2014 | United States | one account of 10% or more counts as concentrated; limit it to 10% to 20% of the borrowing base |
| [Business Development Bank of Canada](https://www.bdc.ca/en/articles-tools/marketing-sales-export/marketing/marketing-budget) | 2023 | Canada | 2% to 5% of sales (sells to firms); 5% to 10% (sells to people) |
| [US Small Business Administration](https://www.sba.gov/blog/how-get-most-your-marketing-budget) | 2019 | United States | 6.3% and 6.9% of sales (sells to firms); 9.6% and 11.8% (sells to people): figures of 2018, citing Web Strategies |
| [Irvine, Park and Yildizhan](https://mpra.ub.uni-muenchen.de/53886/1/MPRA_paper_53886.pdf) | 2013 | United States, listed companies 1977-2007 | concentration lowers profit and raises distress risk in young firms, the opposite in mature ones |

### Second supplier for the critical input

A second company, already approved and already delivering something, for the input you cannot work without. Levels: 10% of the purchases; 30% of the purchases; 50% of the purchases. Confidence: medium.

Measured on something else: The price rise comes from US import prices when purchases changed country, not from firms that added a supplier at home.

Assumptions of ours:
- It takes 14 days for the second supplier to raise its volume.

| Source | Year | Place | What it says |
|---|---|---|---|
| [Alfaro and Chor, Federal Reserve Bank of Kansas City symposium](https://kansascityfed.org/Jackson%20Hole/documents/9747/JH_Paper_Alfaro.pdf) | 2023 | United States imports 2017-2022 | unit prices +9.8% (Vietnam) and +3.2% (Mexico) for a 5-point fall in China's share |
| [Tacto](https://www.tacto.ai/en/procurement-glossary/supplier-qualification) | 2026 | Germany, European Union | 2,000 to 15,000 euros and 4 to 12 weeks per supplier |
| [LeanSupplAI](https://leansupplai.com/blog/single-source-risk-economics) | 2026 | International | 10,000 to 50,000 dollars to approve a second source for a standard component |
| [Barrot and Sauvagnat (later in the Quarterly Journal of Economics, 2016)](https://finance.unibocconi.eu/sites/default/files/files/media/attachments/JMP-JulienSauvagnat20150109105100.pdf) | 2015 | United States, listed companies | sales growth falls 2 points on average when one supplier is hit by a major disaster |

### Longer payment terms with suppliers

Suppliers agree in writing that you pay them some days later than today. Levels: 7 days more; 15 days more; 30 days more. Confidence: medium.

Measured on something else: The typical cost is the early-payment discount given up; it is zero for a company that never took one.

Assumptions of ours:
- The large suppliers say yes. Ask while you pay on time.

| Source | Year | Place | What it says |
|---|---|---|---|
| [Boston Consulting Group](https://www.bcg.com/publications/2024/avoid-hidden-costs-of-extending-supplier-payment-terms) | 2024 | International, one client's industry | price rise of 5% to 8% for 15 to 30 days beyond the norm; none inside the norm for most; 2% to 3% discount for paying early |
| [Atradius](https://atradius.de/dam/jcr:e0cf0c92-7d73-46dd-a302-6c4792752249/payment-practices-barometer-western-europe-2025-the-netherlands-en.pdf) | 2025 | Netherlands | average terms 45 days from invoice; 35% of invoices paid late |

### Faster collection: early-payment discount or invoice finance

You get paid sooner, either by giving a small discount or by handing invoices to a finance company that pays you most of the value at once. Levels: 2% discount for paying in 10 days; Invoice finance; Invoice finance without recourse. Confidence: high.

Assumptions of ours:
- Half of the invoices take the discount: no source gives the share.
- The advance is given back 30 days after a customer goes bust.

| Source | Year | Place | What it says |
|---|---|---|---|
| [altLINE, The Southern Bank Company](https://altline.sobanco.com/invoice-factoring-rates/) | 2026 | United States | 1% to 5% of the invoice |
| [Invest Northern Ireland (nibusinessinfo.co.uk)](https://www.nibusinessinfo.co.uk/content/cost-factoring-and-invoice-discounting) | 2026 | United Kingdom | factoring 0.75% to 2.5% of turnover; discounting 0.2% to 0.5%; non-recourse 0.5% to 2% more; interest 1.5% to 3% over base |
| [British Business Bank](https://www.british-business-bank.co.uk/business-guidance/guidance-articles/finance/invoice-finance) | 2026 | United Kingdom | 80% to 90% of the invoice is available almost at once |
| [Shopify](https://www.shopify.com/blog/2-10-net-30) | 2026 | United States | 2% discount for paying within 10 days instead of 30; 55% of firms on 30-day terms had overdue invoices, citing the 2026 late payments report of Intuit QuickBooks |
| [Startups.co.uk](https://startups.co.uk/finance/invoice-factoring/invoice-factoring-costs/) | 2026 | United Kingdom | advance usually paid within a day or two |

### Trade credit insurance

An insurer pays you most of an invoice when an approved customer goes bust or does not pay. Levels: 80% of each invoice; 90% of each invoice; 95% of each invoice. Confidence: high.

Assumptions of ours:
- The wait is that of the US export agency; private insurers may differ.
- 0.35% is the usual price when all customers are insured. For one, ask: it usually costs more, or they say no.

| Source | Year | Place | What it says |
|---|---|---|---|
| [Atradius](https://group.atradius.com/our-solutions/credit-insurance) | 2026 | International | 0.1% to 0.5% of insured sales; up to 95% of the loss covered |
| [iwoca](https://www.iwoca.co.uk/trade-credit/trade-credit-insurance-cost) | 2026 | United Kingdom | 0.1% to just over 1%; about 3,500 pounds for 1 million; from 3,000 a year; 80% to 90% paid in practice |
| [Export-Import Bank of the United States](https://grow.exim.gov/hubfs/resources/EXIM-ECI-Policy-Comparison-Chart-2026-PRINT.pdf) | 2026 | United States | 0.55 dollars per 100 up to 60 days, 0.90 up to 120, 1.15 up to 180; 95% covered; no deductible |
| [Export-Import Bank of the United States](https://grow.exim.gov/hubfs/resources/EXIM-short-term-multi-buyer.pdf) | 2026 | United States | claims from 90 days after the due date, paid within 60 days of complete papers |

### Business interruption insurance

If fire, water or storm damage closes your premises, the insurer pays the income you lose and the bills that keep coming. Levels: Half of the income; 80% of the income; All the income. Confidence: medium.

Measured on something else: Two package quotes for very small shops, used for all sizes.

Assumptions of ours:
- The money arrives 45 days after each day closed: no source gives this time.

| Source | Year | Place | What it says |
|---|---|---|---|
| [Simply Business](https://www.simplybusiness.co.uk/business-insurance/business-interruption-insurance/) | 2026 | United Kingdom | 211.26 pounds a year with 25,000 of income insured; 209.55 with 50,000 |
| [Small Business Trends](https://smallbiztrends.com/2022/04/business-interruption-insurance.html) | 2022 | United States | 480 to 1,560 dollars a year |
| [The Hartford](https://www.thehartford.com/business-insurance/business-interruption-insurance) | 2026 | United States | wait of 48 to 72 hours in most cases |
| [Insureon](https://www.insureon.com/small-business-insurance/business-interruption) | 2026 | United States | closure must usually last 72 hours; diseases and property outside the claim excluded |
| [FMIC](https://www.fmic.com/sites/default/files/2020-12/businessowners-manual-202101.pdf) | 2021 | United States | actual loss for up to one year, no deductible; 5,000 dollars for other companies' premises |

### Cyber insurance and tested backups

A copy of your data that attackers cannot reach, tried out regularly, plus a policy that pays for recovery and lost income. Levels: Backups and two-step login; Backups and basic cover; Backups and full cover. Confidence: medium.

Measured on something else: Premiums are printed in dollars; the share of sales comes from one reference profile of 500,000 dollars in sales.

Assumptions of ours:
- The days shrink as much as the share of firms still down after a week.
- One computer per person; eight when you do not say how many people work there.

| Source | Year | Place | What it says |
|---|---|---|---|
| [MoneyGeek](https://www.moneygeek.com/insurance/business/cyber/cost/) | 2026 | United States | 999 dollars a year for 1 million of cover, 1,000 deductible |
| [Insureon](https://www.insureon.com/business-insurance/cyber-liability/cost) | 2026 | United States | 1,552 dollars a year; range 400 to over 8,000; deductible 1,000 to 2,500 |
| [The Hartford](https://www.thehartford.com/cyber-insurance/cost) | 2026 | United States | 320 dollars a year for data breach cover |
| [Sophos](https://www.sophos.com/en-us/blog/the-impact-of-compromised-backups-on-ransomware-outcomes) | 2024 | International | recovery 3 million against 375,000 dollars; back within a week 26% against 46% |
| [Meyer and others, Microsoft](https://arxiv.org/abs/2305.00945) | 2023 | International | two-step login cuts the risk of a stolen account by 99.22% |
| [Insureon](https://www.insureon.com/small-business-insurance/cyber-liability/waiting-period) | 2026 | United States | 6 to 12 hours |
| [Backblaze](https://www.backblaze.com/cloud-backup/pricing) | 2026 | International | 99 dollars per computer and year |
| [CrashPlan](https://www.crashplan.com/pricing/) | 2026 | International | 88 dollars per user and 189 per server a year |
| [UK Government](https://assets.publishing.service.gov.uk/media/6891e704f15b237bf6610956/Insuring_Resilience_-_The_state_of_SME_cyber_insurance.pdf) | 2025 | United Kingdom | median 11,500 pounds for cover up to 1 million |

### Fixed-price or indexed contracts

You fix the price of what you buy, or you write into what you sell that the price follows a public index. Levels: 30% of purchases; 60% of purchases; 90% of purchases. Confidence: low.

Measured on something else: The cost of a fixed price was measured on household electricity, not on business purchases.

Assumptions of ours:
- The supplier keeps its word at a loss.
- An index clause in your own sales contracts costs nothing and does the same; it is not offered because your customers have to accept it.

| Source | Year | Place | What it says |
|---|---|---|---|
| [US Federal Acquisition Regulation](https://www.acquisition.gov/far/52.216-4) | 2017 | United States | starts at 3% of the contract price; rises capped at 10% of the unit price |
| [Federal Reserve Bank of Atlanta](https://www.atlantafed.org/research-and-data/publications/policy-hub-macroblog/2025/06/05/worried-about-tariff-passthrough-onto-prices-so-are-business-execs) | 2025 | United States | firms expect to pass on 51.1% of a 10% cost rise and 47.3% of a 25% rise |
| [Euronews, with Household Energy Price Index data](https://www.euronews.com/business/2025/02/20/fixed-vs-variable-electricity-prices-across-europe-whats-your-best-option-for-2025) | 2025 | 14 European capitals, households | variable 3.3% dearer on average; fixed dearer in five capitals; Helsinki 18.29 against 17.02 cents |
| [European Systemic Risk Board](https://www.esrb.europa.eu/pub/pdf/wp/esrb.wp61.en.pdf) | 2017 | Euro area, company clients | forward spread over mid-price: mean 18.1 pips; 25th, 50th, 75th percentile 2.0, 14.3, 33.9 |
| [US International Trade Administration](https://www.trade.gov/foreign-exchange-risk) | 2026 | United States | forward contracts fix a rate for 3 days to 1 year |

### Turn fixed costs into variable ones

Some costs you pay every month whatever happens become costs you pay only when you sell. Levels: 10% of fixed costs; 20% of fixed costs; 40% of fixed costs. Confidence: low.

Measured on something else: The extra was measured on agency staff only; space, machines and production have no source here.

Assumptions of ours:
- The change itself costs nothing: ending contracts or jobs depends on national law.

| Source | Year | Place | What it says |
|---|---|---|---|
| [UK Crown Commercial Service (now Government Commercial Agency)](https://crowncommercial.gov.uk/news/agency-mark-up-and-the-impact-on-temporary-worker-pay) | 2020 | United Kingdom | mark-ups of 15% and below are achievable; example at 38% |
| [altLINE, The Southern Bank Company](https://altline.sobanco.com/staffing-agency-markup/) | 2026 | United States | 25% to 40% of the worker's pay for temporary roles |

### A trained second person for the key role

Someone else can do the job that today only one person can do, because they have practised it and it is written down. Levels: 20 hours; 40 hours and a course; 120 hours and a course. Confidence: low.

Assumptions of ours:
- How much a trained second person saves (30, 50 or 80%) has no source.
- The key person earns 1.5 times the average pay.

| Source | Year | Place | What it says |
|---|---|---|---|
| [Association for Talent Development](https://assets.td.org/m/483691e33fbdf4db/original/State_of_the_Industry_PDF_Download_2025.pdf) | 2025 | International, mostly United States; 2024 data | 1,965 dollars per employee in organisations under 100 people; 13.7 hours a year (17.4 in 2023); 165 dollars per learning hour |
| [Bennedsen, Perez-Gonzalez and Wolfenzon, Journal of Finance 75(4)](https://law-journals-books.vlex.com/vid/do-ceos-matter-evidence-855612166) | 2020 | Denmark, 12,753 firms, 1996-2012 | a 10-day hospital stay cuts operating profit by 5.8% of its mean (0.5 points); no similar effect for other senior executives |
| [Washington Center for Equitable Growth](https://equitablegrowth.org/wp-content/uploads/2020/12/122120-turnover-costs-ib.pdf) | 2020 | United States, 31 case studies | replacing a worker costs a median of 23.5% and a mean of 39.6% of yearly pay |
| [Center for American Progress](https://www.americanprogress.org/article/there-are-significant-business-costs-to-replacing-employees/) | 2012 | United States, 30 case studies | 5.8% up to 213% of yearly pay |

### Maintenance contract or spare for the critical machine

Someone is obliged to service and repair the machine that would stop you, or a second one is ready. Levels: Serviced in house; Service contract; A second machine. Confidence: medium.

Measured on something else: Contract prices were measured on medical imaging and printing machines.

Assumptions of ours:
- A third of closures come from the machine itself: ours. No source tells how often a small company's machine stops it.

| Source | Year | Place | What it says |
|---|---|---|---|
| [Radiology Business](https://radiologybusiness.com/node/56715) | 2012 | United States, medical imaging | maker's contract 10% to 14% of price; independent 8.3%; in-house 4% to 6% |
| [Printing Impressions](https://www.piworld.com/article/before-you-go-24927/5/) | 2001 | United States, printing | 3% to 4% of price for repairs; contracts at 8% and 12% |
| [National Institute of Standards and Technology](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9890517/) | 2021 | United States, manufacturers | 52.7% less unplanned downtime; 81.7% more spent on maintenance; 18.5% between closer groups |
| [Pacific Northwest National Laboratory, US Department of Energy](https://www.pnnl.gov/projects/om-best-practices/maintenance-approaches) | 2021 | United States | planned maintenance costs 12% to 18% less than repair after failure |
| [Material Handling Wholesaler](https://www.mhwmag.com/features/featured/mheda-rental-strategies-1/) | 2026 | United States | monthly rent of 4% to 6% of the purchase price |

### Second sales channel

A second way for customers to buy from you, open and selling before the first one closes. Levels: 10% of the platform's sales; 20% of the platform's sales; Half of the platform's sales. Confidence: medium.

Assumptions of ours:
- What moves saves the commission of the first platform, but those customers have to be won again: both are taken as equal, so the price is one commission.

| Source | Year | Place | What it says |
|---|---|---|---|
| [Amazon](https://sell.amazon.com/ai-information) | 2026 | United States | most categories 8% to 15%; 39.99 dollars a month; identity check three business days or less |
| [Amazon](https://sell.amazon.com/pricing) | 2026 | United States | 39.99 dollars a month; home and kitchen 15%, automotive 12%, large appliances 8% |
| [Shopify](https://www.shopify.com/pricing) | 2026 | International | Basic 19 dollars a month paid yearly, 25 monthly; no set-up fee |

### General liability insurance

If your work, your product or your premises hurt someone or damage their property, the insurer pays the claim and the lawyer. Levels: Basic policy; Average policy; High limits. Confidence: low.

Measured on something else: One seller's average price in the United States, for all kinds of small firms.

Assumptions of ours:
- Which part of the claims it answers (30, 50 or 70%) is ours: the published chance is about claims by staff, which this policy does not pay.

| Source | Year | Place | What it says |
|---|---|---|---|
| [Insureon](https://www.insureon.com/small-business-insurance/general-liability/cost) | 2026 | United States | 45 dollars a month on average; 250 to over 3,000 a year |

Prices printed in dollars or pounds are turned into other currencies with the rates of [Bank for International Settlements, US dollar exchange rates, monthly average](https://data.bis.org/static/bulk/WS_XRU_csv_flat.zip), 2026. They are prices of the United States or the United Kingdom: ask for a local quote.

## Typical figures of 12 sectors

Used only for what the person does not say. They are always shown as typical and can always be changed. Tax and bank data of the United States and turnover of the European Union: averages of many firms, not of yours. In other countries wages and terms differ.

Sectors with at least one figure that has no source and is marked as an assumption in `data/sectors.json`: 12 of 12. The span that the questions try around each figure is an assumption in most of them.

| Source | Year | Place | What it covers |
|---|---|---|---|
| [Internal Revenue Service, Statistics of Income: Corporation Income Tax Returns Complete Report, Table 6.1: balance sheet and income statement items by major industry, Form 1120-S](https://www.irs.gov/pub/irs-soi/23co61ccr.xlsx) | 2023 | United States | 5.4 million active S corporations, most of them small; about 2 million dollars of receipts each on average |
| [Internal Revenue Service, Statistics of Income: Corporation Income Tax Returns Complete Report, Table 5.1: balance sheet and income statement items by minor industry](https://www.irs.gov/pub/irs-soi/23co51ccr.xlsx) | 2023 | United States | all active corporations, large ones included |
| [Internal Revenue Service, Statistics of Income: Corporation Income Tax Returns Complete Report, Table 12: Form 1125-A, cost of goods sold by sector](https://www.irs.gov/pub/irs-soi/23co12ccr.xlsx) | 2023 | United States | all active corporations; used only for the labour inside cost of goods sold |
| [JPMorgan Chase Institute: Cash is King: Flows, Balances, and Buffer Days](https://www.jpmorganchase.com/institute/all-topics/business-growth-and-entrepreneurship/report-cash-flows-balances-and-buffer-days) | 2015 | United States | 597,000 small businesses, February to October 2015 |
| [Eurostat: Short-term business statistics: monthly turnover in services, trade and industry, and production in construction (sts_setu_m, sts_trtu_m, sts_intv_m, sts_copr_m)](https://ec.europa.eu/eurostat/databrowser/view/sts_setu_m/default/table) | 2025 | European Union (27) | 2023 to 2025, calendar adjusted, 2021 = 100 |
| [Eurostat: Structural business statistics: enterprises by detailed NACE activity (sbs_ovw_act)](https://ec.europa.eu/eurostat/databrowser/view/sbs_ovw_act/default/table) | 2024 | European Union (27) | all enterprises; shown next to the payroll share as a second look |
| [Tax Foundation, from the OECD corporate income tax statutory rates, PwC and Bloomberg Tax: Corporate Tax Rates around the World, 2025, table of statutory rates](https://taxfoundation.org/data/all/global/corporate-tax-rates-by-country-2025/) | 2025 | world | top statutory rates, national and local together |
| [Eurostat: EU hourly labour costs ranged from €12 to €57 in 2025](https://ec.europa.eu/eurostat/product?code=ddn-20260331-2) | 2025 | European Union | share of non-wage costs in labour costs |
| [US Bureau of Labor Statistics: Employer Costs for Employee Compensation, September 2026](https://www.bls.gov/news.release/ecec.nr0.htm) | 2026 | United States | private industry |
| [European Union (legislation.gov.uk copy): Directive 2011/7/EU on combating late payment, article 3](https://www.legislation.gov.uk/eudr/2011/7/article/3) | 2011 | European Union | 30 days when the contract sets no date; 60 at most unless agreed |

How much the sales of one company move from one year to the next, by sector:

| Sector | Kind | From |
|---|---|---|
| food | measured | median of 26,785 bars and restaurants of Texas |
| retail | measured | mean of 283 liquor stores of Oregon and 18 listed shop chains of Taiwan |
| software | measured | mean of 45 information services and 31 digital companies of Taiwan |
| manufacturing | measured | mean of seven groups of listed manufacturers of Taiwan |
| construction | **assumption** | lower quarter of 88 listed builders of Taiwan: they book whole buildings on one date, which a small contractor does not |
| transport | measured | mean of 33 listed carriers of Taiwan and 547 car services of New York |
| health services | **assumption** | no company data for this sector: between the calm and the typical preset |
| education | **assumption** | no company data for this sector: between the calm and the typical preset |
| tourism | measured | 45 listed hotels and restaurants of Taiwan |
| farming | **assumption** | no company data for this sector: upper quarter of listed food companies of Taiwan |
| professional services | **assumption** | no company data for this sector: the typical preset |
| repairs | **assumption** | no company data for this sector: the typical preset |

## Sales of real businesses

`data/sales/library.json` holds 35,914 stretches of 24 months of sales, and 4,430 more that start in March 2020. It holds no name, address or number of any business.

| Source | Place | What it is |
|---|---|---|
| [Texas Comptroller, mixed beverage receipts](https://data.texas.gov/resource/naix-2893) | Texas | Monthly receipts of each place with a permit for mixed drinks: mostly bars and restaurants, also hotels and clubs. Liquor, wine, beer and cover charge; food is not in them |
| [Taiwan stock exchanges, monthly revenue](https://mopsov.twse.com.tw/nas/t21/) | Taiwan | Monthly sales that each company of the main market and of the over-the-counter market has to publish. The main market is also [open data](https://data.gov.tw/dataset/18420) |
| [New York City taxi commission](https://data.cityofnewyork.us/resource/2v9c-2k7f) | New York | Monthly trips, not money, of each car service |
| [Oregon liquor commission](https://data.oregon.gov/resource/gyqr-vac8) | Oregon | Monthly sales of each liquor store |

## Facts used in the README

| Source | Year | Place | What it says |
|---|---|---|---|
| [US Federal Reserve Board, 2026 stress test results](https://www.federalreserve.gov/publications/files/2026-dfast-results-20260624.pdf) | 2026 | United States | 32 large banks tested against 708 billion dollars of losses |
| [JPMorgan Chase Institute, Cash is King](https://www.jpmorganchase.com/institute/all-topics/business-growth-and-entrepreneurship/report-cash-flows-balances-and-buffer-days) | 2016 | United States | half of 597,000 small businesses hold 27 days of cash or less, one in four 13 or less; February to October 2015 |
| [Financial Reporting Council, review of going concern and viability statements, page 20](https://media.frc.org.uk/documents/Going_Concern_and_Viability_Statements.pdf) | 2021 | United Kingdom | encourages all companies to consider reverse stress tests |

## Licences

The companies of Poland are the set «Polish companies bankruptcy» of S. Tomczak, UCI repository 365, with licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Every other source keeps its own terms.
