# What the AI does, what it may not do, and how it is measured, v1

The engine (`ENGINE_SPEC.md`) does every calculation. The AI does three jobs that a formula cannot do, and none of them can put a number on the
screen by itself.

## 1. Reader: from messy words and files to a company model
Input: what the owner writes or says in any language, and files (CSV, XLSX, text of a PDF) turned into text tables by code.
Output: `Draft`, never a `Company`:

```ts
type Num  = { v: number; unit: 'day'|'week'|'month'|'quarter'|'year'|'percent'|'days'|'months'|'times'|'money'; quote: string };
interface Draft {
  sector?: string;            // one of data/sectors.json
  currency?: string;          // ISO code, only if said or shown
  sales?: Num;                // money per period
  best_months?: number[]; worst_months?: number[];       // 1..12
  customers: { name: string; amount: Num; pays_in?: Num }[];      // amount: money per period or percent of sales
  small_customers?: { amount?: Num; pays_in?: Num };
  suppliers: { name: string; what?: string; amount: Num; paid_in?: Num; only_source?: boolean; replace_in?: Num }[];
  payroll?: Num; rent?: Num; other_fixed?: Num; owner?: Num;
  loans: { name?: string; payment: Num; months_left?: Num; balance?: Num }[];
  line?: { limit?: Num; drawn?: Num; rate?: Num };
  cash?: Num;
  key_person?: { role: string; share?: Num; replace_in?: Num };
  systems_share?: Num; premises_share?: Num;             // share of sales that stops without computers / without the premises
  channels: { name: string; share: Num }[];
  existing_protections: { id: string; quote: string }[]; // ids of data/protections.json already in place
}
```

**The quote rule.** Every `quote` is a literal piece of what the owner wrote or of a cell of the file. Code, not the AI, checks it: it must be found in the
source (spaces and case apart), and the number must be readable in it (digits, thousands separators, words such as «half», «two dozen», «40k», «1,2 millones»).
A field whose quote fails is thrown away and shown as missing. The AI may not fill a field from general knowledge.

**From Draft to Company** is code: converts periods to days, shares to fractions, builds the crowd, checks that customers do not add up to more than the sales
(then it asks), and fills what is missing with the typical value of the sector (`data/sectors.json`, each with its source). Every number of the Company carries
its origin: `said` (with quote), `file` (with cell), `typical` (with source), `edited` (by the person). The person sees and can change all of them before running.

## 2. Adversary: looks for the blow nobody listed
The library has the common blows. The adversary knows the particular business, so it proposes what is specific («the hotel closes four months for works»).
- It returns proposals `{ story, type, target, size, duration_days, like, why_plausible }`: `type` is one of the engine's types, `like` the id of the library blow it
  resembles, from which its yearly chance is taken; size and duration are cut to the range of that library blow. A proposal outside the types or without `like` is refused.
- The engine is the referee: it runs each proposal alone and together with the library's blows. The adversary gets the results back (survived with this lowest cash,
  broke on this day) and tries again, up to four rounds, aiming at the most plausible combination that breaks the company.
- What it finds is shown apart, labelled «proposed by the AI, judged by the engine», and never enters the survival percentage unless the person accepts it.
- Under each one that ends without cash goes what the engine played, in its words, and which measure of `data/protections.json` answers it: the cheapest with which that idea gets through on its worst dates
  tried again, or, when none is enough alone, the one that leaves the smallest hole. An idea ends in something to do.

## 3. Suggests a paragraph for a letter
The letters and the summary are written by code (`ai/src/letters.ts`), in English and Spanish, from the result: money, dates and reasons. They are whole without a model. The model may suggest one paragraph.
It receives the kind of letter, the language and the sector, and no fact of the company. What it writes is shown apart, and goes in the letter only when the person presses the button after reading it.
**What a paragraph may do** is a list: describe how a business of this kind works, give the reason for asking, or ask. Any other sentence is refused, and so is any with a figure, a promise, a guarantee, collateral,
a personal surety, an admission («we cannot pay»), a deadline or the language of a contract. A refused text is asked for once more with the reason; if it fails again, there is no suggestion.

## 4. What is asked, without a model
Code picks the question and words it. For each field that is `typical`, the engine runs the stress test with the low and the high value of that field (same luck, 400 paths) and measures how much the survival
moves. The field that moves it most is asked first. It stops when the largest movement left is under two points or after six questions. The screen says why it asks: «This answer can move your result by 14 points».

## 5. Where it runs
One interface, `ask(messages, schema?) -> text`, and several doors, tried in this order, always visible to the person:
1. **On this computer**: a small open model trained for job 1, running in the browser. Nothing leaves the machine.
2. **Hosted model** through one small function with a capped key (per visitor and per day). Only the text the person typed is sent, after saying so.
3. **Your own key**, kept in the page's memory only.
4. **No AI**: the form, the questions, the letters and the summary. The whole product works without AI except for reading words and for new ideas.

## 6. Limits said on the screen
It is not financial advice and does not rate companies. It never names a company of today as fragile. The chances of the blows are averages of surveys: they are shown with their source
and can be changed. The person decides which protection to take.

## 7. Exam (sealed before the reader is tuned)
60 invented businesses in messy words, 12 sectors, 6 languages, with their true model; 20 of them with a small table; 15 with contradictions, 15 with something important missing.
Written by an author of another family who does not see the prompts. Measures, for the reader: share of the true fields found and right (2 % tolerance), share of fields **invented**
(present without being said), contradictions noticed. Compared with the same model asked directly for the JSON without the quote rule, and with asking a chatbot directly
«how many days would this company last if…» against the engine's answer. Adversary: share of proposals that are plausible for a blind reader, and how often it finds a lethal set the
library alone did not have. Paragraph: 80 sentences written before the rule, half of them bad: how many bad ones go through (must be 0) and how many good ones are lost.
