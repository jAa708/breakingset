// Every letter to a lender, for the six examples, the six companies of the judges and the one of a visitor: the year that it names, played again with the money of the letter by another
// door of core (oneSet), with the options of the page. It writes the table of REVIEW.md, and stops with an error if any payment is missed.
//   node ai/letters-table.ts            (a few minutes; one company after the other)
import { readFileSync, writeFileSync } from 'node:fs';
import { lettersFor, notWritten } from './src/letters.ts';
import { nameOfBlow } from './src/words.ts';

const core: any = await import(new URL('../core/src/index.ts', import.meta.url).href), { EXAMPLES, sales }: any = await import(new URL('../core/tests/helpers.ts', import.meta.url).href);
const all = [...EXAMPLES, ...JSON.parse(readFileSync(new URL('./tests/judges-companies.json', import.meta.url), 'utf8'))], rows: string[] = [], bad: string[] = [], n = (x: number) => Math.round(x).toLocaleString('en-US'), LENDERS = ['bank_credit_line', 'bridge_bank', 'invoice_finance'];
let lines = 0, bridges = 0, slow = 0;
for (const e of all) {
  const o = { sales, ...(e.about?.focus ? { focus: e.about.focus } : {}) }, x = e.context ?? {}, r = { ...core.runNow(e.company, x, { ...o, parts: ['average', 'years', 'blows', 'plans', 'why'] }), company: e.company, context: x }, P = r.plans.plans, set = r.blows.main === null ? null : r.blows.sets[r.blows.main], c = e.company.currency, before = rows.length;
  const year = (y: any) => y.events.flatMap((v: any) => { const b = r.library[v.blow], who = [...e.company.customers, ...e.company.suppliers, ...(x.channels ?? [])].find((k: any) => k.id === b.target)?.name ?? null; return [nameOfBlow(b, who, 'en')]; }).join(' + '), days = (y: any) => y.events.map((v: any) => ({ blow: v.blow, day: v.day }));
  const add = (step: string, asks: string, tells: string, today: string, left: string) => rows.push(`| ${e.company.name === 'My company' ? 'Dental laboratory of a visitor (it gave no name)' : e.company.name} | ${step} | ${asks} | ${tells} | ${today} | ${left} |`);
  for (const at of r.plans.slider.includes(0) ? r.plans.slider : [0, ...r.plans.slider]) {
    const p = P[at], step = at === 0 ? 'no plan' : `${at}: ${p.items.map((i: any) => i.name.toLowerCase()).join(', ')}`, letters = lettersFor(r, at).filter((l) => LENDERS.includes(l.task));
    for (const l of letters) {
      if (l.task === 'invoice_finance') { add(step, 'an advance on its invoices', 'names no year', '', 'no amount is asked for'); continue; }
      if (l.task === 'bank_credit_line') {
        const y = p.closes, plan = p.items.map((i: any) => ({ protection: i.protection, level: i.level })), again = core.oneSet(e.company, x, o, days(y), plan), today = core.oneSet(e.company, x, o, days(y)), wanted = p.items.find((i: any) => i.protection === 'credit_line').amount; lines++;
        const letter = lettersFor(r, at, { lang: 'es' }).find((v) => v.task === l.task)!.text + l.text; if (/(?<![\d.,])\d (?:of|de) 10[.,]000|My company/.test(letter) || y.came < 10) bad.push(`${e.file} step ${at}: came ${y.came}, or a name that nobody gave`);
        const short = again.hole.days > 0 || again.hole.deepest > 0 || Math.max(...again.hole.missing) > 0;
        if (short || Math.abs(today.hole.deepest - y.hole.deepest) > 1 || !(y.with_plan.lowest >= 0)) bad.push(`${e.file} step ${at}: ${again.text}`);
        add(step, `credit line of ${c} ${n(wanted)} (today ${n(e.company.line.limit)})`, year(y) + (y.main ? ' (the year of the page)' : '') + `; it came in ${n(y.came)} of ${n(y.came_of)} years`, n(y.hole.deepest), short ? `**MISSES ${n(again.hole.deepest)}**` : `**${n(y.with_plan.lowest)}** left, ${again.hole.days} days short; at the end owes ${n(y.with_plan.owed)}, with ${n(y.with_plan.cash)} in the bank`);
      } else if (at === 0) {                                                                        // the letter of the bridge is the same at every step
        const normal = !!r.average.hole, y = normal ? r.average : set, b = y.bridge, more = { ...e.company, cash: e.company.cash + b.amount }, again = normal ? core.runNow(more, x, { ...o, parts: ['average'] }).average.hole : core.oneSet(more, x, o, days(y)).hole, worst = Math.max(...y.hole.missing); bridges++;
        const waits = again && again.days > 0; if (waits) slow++;
        if (b.amount < worst) bad.push(`${e.file} bridge: ${n(b.amount)} asked for, ${n(worst)} missing`);
        add(step, `bridge of ${c} ${n(b.amount)}${/another/.test(l.title) ? ', to another bank' : ''}`, normal ? 'its normal year' : year(y), n(worst), `**${n(b.amount - worst)}** left, 0 days short with the cuts of that year${waits ? `; if it had the money and cut later, ${n(again.deepest)} short for ${again.days} days` : ', and also if it cuts later'}`);
      }
    }
    for (const w of notWritten(r, at)) add(step, `credit line of ${c} ${n(p.items.find((i: any) => i.protection === 'credit_line').amount)}`, '**not written**', '', w.why.replace(/^There is no letter for this credit: /, '').replace(/\. .*$/, '') + ` (core: ${p.closes_why})`);
  }
  if (rows.length === before) add('', '**no letter to a lender**', '', '', r.average.accounts.profit < 0 ? 'loses money in a normal year, and its hole does not close by itself' : set === null ? 'one or two blows do not leave it without cash' : 'no plan holds a credit line, and its hard year does not recover');
  console.log(`${e.file}: ${rows.length - before} rows${bad.length ? `, ${bad.length} BAD` : ''}`);
}
const file = new URL('./REVIEW.md', import.meta.url), s = readFileSync(file, 'utf8'), from = s.indexOf('### Which year each letter to a bank names'), to = s.indexOf('\n**The exam, scored again on the recorded answers', from);
if (from < 0 || to < 0) throw new Error('REVIEW.md has no place for the table');
writeFileSync(file, `${s.slice(0, from)}### Which year each letter to a bank names, and what is left on its worst day

Written by \`node ai/letters-table.ts\`, with the options of the page: each year was played again with the money of its letter, by another door of core (\`oneSet\`), at every step of the slider. «Missing today»: on the worst day, without the plan, with costs already cut and the tax inside.

| Company | Step of the slider | The letter asks for | The year that it names | Missing today | With the money, on the worst day |
|---|---|---|---|---|---|
${rows.join('\n')}

${bad.length === 0 ? `None of the ${lines} letters for a credit line misses a payment in its year. The amount of each of the ${bridges} bridges covers every day of its year with the cuts of that year${slow ? `; in ${slow} of them a company that had the money and cut its costs later would need more, and the letter says that the amount counts on cutting as early` : ''}.` : `**${bad.length} FAIL**: ${bad.join('; ')}`}
${s.slice(to)}`);
console.log(`${lines} letters for a credit line, ${bridges} bridges, ${slow} that need the cuts as early. ${bad.length ? 'BAD: ' + bad.join(' | ') : 'None misses a payment.'}`); if (bad.length) process.exit(1);
