// Step 5: how right is it. The good and the bad results, in the words of CLAIMS.md. Every figure comes from evidence/ through web/figures.ts, at build time.
import F from './figures.js'
import { CODE_URL } from '../config.js'
import { $, count, el, lower, narrow, rich, tidy, upper, word } from './format.js'

const pc = share => +(share * 100).toFixed(1) + '%', one = v => v.toFixed(1).replace(/\.0$/, v % 1 ? '.0' : '') + '%'
const { tried, not, sales, reader, said, caught, missed } = F, { small, listed } = tried

export const PROOF_DIAL = { before: ['Tried', 'on'], n: count(small.companies + listed.companies), after: ['real', 'companies'], tone: '' }
export const PROOF_NOTE = () => [
  el('p', {}, `${count(small.companies)} of Poland, most of them small or medium: ${count(small.bankrupt)} went bankrupt. ${count(listed.companies)} in the United States, most of them listed: ${count(listed.bankrupt)}.`),
  el('p', {}, rich('**A historical test of order.** It does not check dates, amounts or advice.'))]
/** What is not counted, here and on paper. The extra pay of December counts when somebody gives it. */
export const LEFT_OUT = x => `It leaves out the quarterly payment of VAT and wage taxes${x?.extra_pay ? '' : ', extra pays'} and small customers who never pay.`
/** The report says the same: the small ones first, whole, and never one test without the other. */
export const TRIED = `${small.sample} ${small.says} On companies of the stock market of the United States: ${listed.says[0].toLowerCase()}${listed.says.slice(1)} Neither set names customers, suppliers or credit lines, so those blows could not be tried, and no owner has used it yet.`

const measure = (name, value, shown, of = 7, us = false) => el('div', { class: us ? 'measure us' : 'measure' }, el('span', { title: name }, name), el('i', { style: { '--w': value / of * 100 + '%' } }), el('b', {}, shown))
/** Is there room for the exam under the two tests? */
const roomy = () => $('scope').clientWidth >= 800 && $('scope').clientHeight >= 480
/** The exam of the reader that this page offers, the small one of the browser, first and whole. The others are beside it, with their name. */
const exam = () => {
  const { ours, alone, browser: us } = reader, rows = [['This page’s, small', us], ['Large, with checks', ours], ['Large, no checks', alone]]
  return el('div', { class: 'exam' }, el('h3', {}, 'The AI that reads your words', el('em', {}, 'facts read right')), rows.map(([name, r], i) => measure(name, r.right, one(r.right), 100, !i)),
    el('p', { class: 'small' }, `60 invented businesses, sealed. Of what this page’s wrote, ${one(us.wrong)} was wrong and ${one(us.invented)} the owner never said: you see each line first.`))
}

export const NO_BALANCE = 'When you do not give the balance of a loan, its interest is not counted in the year.'
export function drawProof(app) {
  $('p5').replaceChildren(...[
    el('h2', { class: 'answer' }, 'Good for seeing what would hurt, and when. Not for telling whether you will go bankrupt'),
    el('p', {}, 'A formula trained on past bankruptcies does that better.'),
    // the two tests, with their own sentences and of the same size, whatever each one says
    el('h3', {}, 'On companies mostly small or medium'), el('p', { class: 'small says_' }, `${small.sample} ${small.says}`), el('p', { class: 'small says_' }, `Among the ones that get through an ordinary year the Altman score does better: ${small.harder.altman} times in 100, against ${small.harder.us}.`),
    el('h3', {}, 'On companies of the stock market'), el('p', { class: 'small says_' }, listed.says),
    el('h3', {}, 'What is missing'),
    el('ul', { class: 'limits' }, [
      'Neither set names customers, suppliers or credit lines: those blows are not tried.',
      'No owner has used it yet, and only AI has reviewed it.',
      LEFT_OUT(app?.run?.context),
      'Most prices are of the United States or the United Kingdom. Some frequencies are assumptions, marked.'
    ].map(t => el('li', {}, t))),
    roomy() ? null : exam(),
    el('div', { class: 'more' },
      el('details', { class: 'all', id: 'scores' }, el('summary', {}, 'The scores, for your accountant'), el('div', { class: 'in' },
        el('p', {}, NO_BALANCE),
        el('p', {}, 'One average year tells you if you are weak. The 10,000 tell you when, why, and what a measure changes.'),
        el('p', {}, `On the small and medium ones: ${lower(tidy(small.chance))} On the listed ones: ${lower(tidy(listed.chance))}`),
        el('p', {}, `Of the listed companies already on course to run out of cash, ${pc(not.ran_out_and_did_not)} did not go bankrupt within a year. The share of simulated years is not the chance of going bankrupt.`))),
      el('details', { class: 'all', id: 'realSales' }, el('summary', {}, 'Do its sales move like real ones?'), el('div', { class: 'in' }, el('p', {}, 'Years in which sales go down more than 30%:'),
        el('div', {}, measure('Real businesses', sales.real, one(sales.real)), measure('A formula, 12 figures', sales.formula, one(sales.formula)), measure('The simulated years', sales.ours, one(sales.ours), 7, true), measure('Repeating this year', sales.repeat, one(sales.repeat))),
        el('p', {}, `A little kinder than reality, on ${sales.businesses} businesses never seen. Every year follows one of ${said.stretches} stretches that real businesses lived: seven of every ten, the drinks of bars and restaurants of Texas; the rest, listed firms of Taiwan, car services of New York and liquor stores of Oregon. We use how much they go up and down, not what they sell. Why those: the ones of Texas alone gave ${sales.travels.ours}% of such years for ${count(sales.travels.companies)} companies of Taiwan that they had never seen, and the real figure was ${sales.travels.real}%.`))),
      el('details', { class: 'all', id: 'twoPrograms' }, el('summary', {}, 'Two programs that agree, and two real cases'), el('div', { class: 'in' },
        el('p', {}, rich(`Two programs written separately from the same text agree on the cash of every day in **${said.programs}** random companies. The searches (${said.searches}) were compared on **${said.searched}** companies.`)),
        CODE_URL ? el('p', {}, el('a', { href: CODE_URL, target: '_blank', rel: 'noopener' }, 'The code of both')) : null,
        el('p', {}, rich(`**${caught.name}**, frozen food, was in the riskiest tenth: on course to run out with no blow at all, and bankrupt ${caught.days} days after its accounts were public.`)),
        el('p', {}, rich(`**${missed.name}**, medical implants, it missed: more than two blows, said the engine. Its decisive trial failed eight days after the accounts, and it was bankrupt within the year.`)))))
  ].filter(Boolean))
}

/** How often each way points at the right one of the two, from the worst to the best: the order is of the result, not ours. */
const NAMES = { coin: 'Tossing a coin', bills: 'Months of bills it has in cash', cash: 'Months its cash lasts', altman: 'Accountants’ Altman score', formula: 'A formula trained on past ones', us: 'This page' }
const block = (title, where, t) => {
  const ways = Object.entries({ coin: 50, ...t.ways }).filter(([, v]) => v > 0).sort((a, b) => a[1] - b[1]), tallest = Math.max(...t.steps.flatMap(s => [s.share, s.cash]))
  return el('section', { class: 'tried' }, el('h3', {}, title, el('em', {}, where)),
    el('div', { class: 'ways' }, ways.map(([id, v]) => el('p', { class: id === 'us' ? 'us' : id }, el('span', {}, NAMES[id]), el('i', { style: { '--w': `${v}%` } }), el('b', {}, String(v))))),
    el('h4', {}, 'How many blows our engine needed to bring it down, ', el('span', {}, 'and how many really went bankrupt')),
    el('div', { class: 'took' }, t.steps.map((s, i) => el('div', {}, el('div', { class: 'col' }, el('i', { style: { '--h': `${s.share / tallest * 100}%` } }), el('b', { style: { '--t': `${Math.max(s.share, s.cash) / tallest * 100}%` } }, pc(s.share)), el('u', { style: { '--m': `${s.cash / tallest * 100}%` }, title: `Counting only months of cash: ${pc(s.cash)}` })), el('strong', {}, ['Falls with none', 'Needs one', 'Needs two or more'][i]), el('small', {}, `${count(s.bankruptcies)} of ${count(s.of)}`)))),
    el('p', { class: 'small key_' }, el('u', {}), `counting only months of cash: ${t.steps.map(s => pc(s.cash)).join(', ')}`), el('p', { class: 'small' }, t.one_in ? `A set with one bankrupt in ${t.one_in}: look at the steps, not at the size.` : `Of the ones that fall with none, ${pc(1 - t.steps[0].share)} did not go bankrupt.`))
}
const REAL = F.real
/** One real case for each kind of blow, by its id. */
export const KNOWN = F.known ?? {}
/** The test of the causes, with every answer, when it is written. */
export const CAUSE_STUDY = F.cause_study ?? ''
/** The real companies, one line each, all of them ending on the day they fell: what they had said, what came after, and what is not in our list. Their papers are in a page of their own. */
const realChart = () => el('section', { class: 'real_', id: 'realOnes' }, el('div', { class: 'rows_' }, REAL.rows.map(r => el('a', { href: `real-companies.html#${r.id}` },
  el('span', { class: 'who_' }, el('b', { title: r.name }, r.brief), el('small', {}, [r.size, r.what].filter(Boolean).join(', '))),
  el('span', { class: `strip ${r.line}`, 'aria-hidden': 'true' }, r.places.map(p => el('i', { class: `${p.kind} ${p.fit}`, style: { left: `${p.at}%` } }))),
  el('span', { class: 'hit_' }, r.hit.length ? r.hit.map((h, i) => el('em', { class: `${h.fit}${h.reason ? '' : ' dated'}` }, `${i ? h.text : upper(h.text)}${i < r.hit.length - 1 ? ' · ' : ''}`)) : el('em', { class: 'dated' }, 'Nothing later in its papers')))),
  el('p', { class: 'axis_', 'aria-hidden': 'true' }, el('span', {}), el('span', { class: 'strip' }, [['0', '3 years'], ['33.3', '2 years'], ['66.7', '1 year'], ['100', 'the end']].map(([at, t]) => el('b', { style: { left: `${at}%` } }, t))), el('span', {}))),
  el('p', { class: 'small keys', 'aria-hidden': 'true' }, [['said', 'what it said before'], ['came ours', 'a later event: this page plays it'], ['came roughly', 'only roughly'], ['came not', 'not in our list'], ['closed', 'the end']].map(([c, t]) => el('span', {}, el('i', { class: c }), t))),
  el('div', { class: 'under_' }, el('p', { class: 'small' }, `${REAL.lacks} Dotted lines: only the order. In grey, not given as the reason in the papers that we read. It is not a test of this page.`), el('a', { class: 'plain', id: 'papers', href: 'real-companies.html' }, 'See each one')))
const realTitle = () => el('h2', {}, REAL.title, el('span', { class: 'said_' }, REAL.says))

let view = 'tests'
/** The chart of this step: the two tests, of the same size and with the same scale, and the exam of the reader where there is room. The real companies take the same place when they are asked for; on a phone they come after. */
export function drawProofChart() {
  const tests = () => [el('div', { class: 'both_' }, block('Mostly small or medium', `${count(small.companies)} companies of Poland`, small), block('Listed companies', `${count(listed.reports)} yearly reports of ${count(listed.companies)}`, listed)), roomy() ? exam() : null], title = el('h2', {}, 'Of two companies, which one went bankrupt? ', el('span', {}, 'Times in 100 that each way finds it'))
  if (!REAL) { $('proof').replaceChildren(...[title, ...tests()].filter(Boolean)); return }
  if (narrow()) { $('proof').replaceChildren(...[title, ...tests(), realTitle(), realChart()].filter(Boolean)); return }
  const other = el('button', { class: 'plain', id: 'otherView', onclick: () => { view = view === 'tests' ? 'real' : 'tests'; drawProofChart(); $('otherView').focus() } }, view === 'tests' ? `What came before in ${word(REAL.cases)} real ones` : 'Back to the two tests')
  $('proof').replaceChildren(...[el('div', { class: 'views_' }, view === 'tests' ? title : realTitle(), other), ...(view === 'tests' ? tests() : [realChart()])].filter(Boolean))
}
