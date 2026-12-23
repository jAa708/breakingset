# The page, v1

Base: prototype A («instrument»), `WORKSHOP/pantalla/a/` (look at every photo in `shots/` and read its code). Taken from prototype B («editorial»),
`pantalla/b/`: the company told as a paragraph whose numbers can be edited, several example companies, headlines that already say the result, protections that are
«not worth their price here». `CLAIMS.md` rules every word. Working name: **BreakingSet**, in one constant (`web/config.js`), with the line «A stress test for any company».

## What a stranger must get, in order, without scrolling at 1440x900
1. **The company.** An example is loaded. One button: «Run 10,000 years». Tabs with the six examples of `data/examples/`, and «Use my company».
2. **The result**, in the place where the large number lives: «Gets through **73** of 100 years» and right under it, as important as the first, «It takes **two blows** to bring it down».
   The average year is told first when it already ends badly («If nothing changes, cash runs out on 14 August»).
3. **What brings it down.** The triangle of pairs. The smallest breaking set is open by default and its year plays on the scope with the two lines of «only the first» and «only the second».
   Each blow shows where its numbers come from: one click opens the source, the year, and whether it is measured, a survey or an assumption; its yearly chance and size can be changed.
4. **Cheapest protection.** The budget slider; the years that come back in turquoise; the list with price, Monday action and person to talk to; «how many pairs still break it». One mark on the
   slider: the cheapest plan with which **no two blows** bring it down. A button «Get the letters» opens the drafts of the adviser.
5. **How right is it.** The figures of `CLAIMS.md`, good and bad, drawn: the bars of 4.5 / 1.4 / 0.25 / 0.14 %; 0.78 against 0.72 and 0.71, and the model that does better, 0.82; two engines, 1,500 of
   1,500; sales of real businesses, 5.1 against 6.2 %; what it cannot do. Links to the evidence and the code.

The scope (the chart) never leaves the screen in steps 1 to 4. What is drawn is «money left»: cash and unused credit after setting aside the month's bills so far, as in the prototype, computed by the
core from the real engine.

## Use my company
A panel, not another page. Three ways in: write or paste in any language; drop a CSV, XLSX or text file (read in the browser); the short form. Then the paragraph appears with every number marked by its
origin: said (hover shows the words), file (the cell), typical for the sector (dotted underline, with source), changed by you. The interviewer asks, one at a time, the question that moves the result
most, saying how much («this can move your result by 14 of 100 years»), and it can be skipped. A visible line says where the words go: «Read on this computer», «Sent to a hosted model: only this text», or «No AI».

## The adversary
A quiet button in step 3: «Look for a blow nobody listed». It shows its attempts as they happen (proposal, verdict of the engine: got through with 1,900 left / ran out on day 41), up to four rounds, and leaves
the ones that broke the company in the triangle, marked «proposed by the AI, judged by the engine». Never counted in the 100 years unless the person adds it.

## Behaviour
- Everything about the company is computed in workers in the visitor's browser. First curve on screen under 1 second after the button; whole result under 8 seconds with visible progress; slider under
  100 ms once ready; changing a number recomputes a quick version while dragging and the full one on release.
- Works without AI, without network after the first load, at 1366x768, 1440x900, 1920x1080, 390x844 and 768x1024. Keyboard, focus, contrast AA, reduced motion, a text alternative for the chart and the triangle.
- No cookies, no analytics, no storage of the company. A «Copy link» puts the company compressed in the part of the address after `#` (it never reaches a server) and says so.
- «Print or save the report»: two clean pages with the company, the result, the breaking set, the plan, the sources and the limits.
- Not financial advice: one line, always visible at the foot.

## How it is made
`web/` with plain modules, no packages, no framework. `web/build.ts` (Node 26) strips the types of `engine/`, `core/` and `ai/` and leaves everything in `web/dist/`, which can be served from any
static host and from a sub-folder. Fonts and data inside. Total weight without the small model under 4 MB, with the sales library loaded after the first paint.
`web/tests/`: Playwright with the installed Chrome, headless, muted: the whole route of a stranger, the phone, no network, no AI, wrong files, hostile text; photos of every state in `web/shots/`; zero
errors in the console.
