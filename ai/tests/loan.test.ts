import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { longer, longerLoans, longerLoanText, rateInside } from '../src/loan.ts';

/** The loan paid month by month, as a bank does it: what is left of a balance, and all that is paid. */
function played(balance: number, payment: number, rate: number): { months: number; paid: number } { let left = balance, paid = 0, months = 0; while (left > 0.005 && months < 1000) { left += (left * rate) / 12; const p = Math.min(payment, left); left -= p; paid += p; months++; } return { months, paid }; }
const near = (a: number, b: number, by: number, what = '') => assert.ok(Math.abs(a - b) <= by, `${what} ${a} and not ${b}`);
const worth = (payment: number, months: number, rate: number) => (payment * (1 - (1 + rate / 12) ** -months)) / (rate / 12);

test('the case of the accountant: 1,150 a month and 30 months left, to 787, at 4, 6 and 8 %', () => {
  for (const [rate, months, more] of [[0.04, 45, 849], [0.06, 46, 1317], [0.08, 47, 1819]] as const) {
    const x = longer({ payment: 1150, months: 30, balance: 34500 }, 787, rate)!, y = played(worth(1150, 30, rate), 787, rate);
    assert.deepEqual([x.months, x.guessed, x.rate], [months, true, rate]); assert.equal(x.months, y.months); near(x.more, y.paid - 34500, 8, 'paid month by month'); near(x.more, more, 1, `${rate}`);
  }
  // his own sum: over 44 months the payment is between 802 and 820, and it costs between 800 and 1,570 more
  for (const [rate, payment, more] of [[0.04, 802, 800], [0.08, 820, 1570]] as const) { const x = longer({ payment: 1150, months: 30, balance: 34500 }, payment, rate)!; near(x.months, 44, 1); near(x.more, more, 40); }
});
test('with the balance given, the rate comes out of the figures of the owner and nothing is guessed', () => {
  for (const rate of [0.03, 0.07, 0.115]) { const balance = worth(3900, 41, rate); near(rateInside(3900, 41, balance)!, rate, 1e-6); const x = longer({ payment: 3900, months: 41, balance }, 2500, 0.5)!, y = played(balance, 2500, rate); assert.equal(x.guessed, false); assert.equal(x.months, y.months); near(x.more, y.paid - 3900 * 41, 10); }
  assert.equal(rateInside(1150, 30, 34500), null, 'payment times months has no interest inside'); assert.equal(rateInside(1150, 30, 40000), null); assert.equal(rateInside(1150, 30, 900), null, 'figures that do not belong together');
});
test('what cannot be is not told: a payment below the interest, more than twenty years, or no loan', () => {
  assert.equal(longer({ payment: 1000, months: 60, balance: 60000 }, 200), null); assert.equal(longer({ payment: 1000, months: 200, balance: 200000 }, 720), null); assert.equal(longer({ payment: 1000, months: 60, balance: 60000 }, 1000), null, 'the same payment is not a longer loan');
  const c: any = { currency: 'EUR', loans: [] }, l = { ...c, loans: [{ payment_month: 1000, months_left: 200, balance: 200000 }] }; assert.equal(longerLoans(c, 100), null);
  assert.equal(longerLoanText(l, 280), 'A longer loan does not bring the payment down by the €280 that is missing each month: with the interest, it would not end in twenty years.');
  assert.equal(longerLoanText({ ...c, loans: [{ payment_month: 1000, months_left: 60, balance: 60000 }] }, 800), 'A longer loan is not enough. Even paying only the interest for a time, about €259 a month at 6% a year, our guess, instead of €1,000, does not close the €800 that is missing each month.');
});
test('the words, in both languages: what is a guess says so, and there is no sum without interest', () => {
  const c = (balance: number): any => ({ currency: 'EUR', loans: [{ payment_month: 1150, months_left: 30, balance }] });
  assert.equal(longerLoanText(c(34500), 363), 'The payment goes from €1,150 to €787 a month, for about 46 months. What it costs depends on your rate: at 6% a year, our guess, about €1,320 more until the end of the loan.');
  assert.equal(longerLoanText(c(34500), 363, 'es'), 'La cuota pasa de €1.150 a €787 al mes, durante unos 46 meses. Lo que cuesta depende de su interés: al 6 % anual, que es una suposición nuestra, unos €1.320 más hasta el final del préstamo.');
  assert.match(longerLoanText(c(31175), 363), /for about 47 months\. At the 8% a year that your own figures say, it costs about €1,8\d0 more until the end of the loan\.$/); assert.doesNotMatch(longerLoanText(c(31175), 363), /guess/);
  const two: any = { currency: 'GBP', loans: [{ payment_month: 620, months_left: 36, balance: 22320 }, { payment_month: 1450, months_left: 24, balance: 34800 }] }, x = longerLoans(two, 300)!; assert.deepEqual([x.from, x.to, x.guessed], [2070, 1770, true]); near(x.more, played(worth(620, 36, 0.06), (620 * 1770) / 2070, 0.06).paid - 22320 + played(worth(1450, 24, 0.06), (1450 * 1770) / 2070, 0.06).paid - 34800, 15); assert.match(longerLoanText(two, 300), /^The payments go from £2,070 to £1,770 a month in all, for up to about/);
});
test('the bookshop, the example with a loan that costs too much: its rate is in its own figures', () => {
  const { company } = JSON.parse(readFileSync(new URL('../../data/examples/bookshop.json', import.meta.url), 'utf8')), rate = rateInside(3900, 41, 142000)!; assert.ok(rate > 0.05 && rate < 0.1, String(rate)); assert.doesNotMatch(longerLoanText(company, 1000), /guess/);
  // its hole is larger than the whole payment
  assert.equal(longerLoanText(company, 7600), 'A longer loan is not enough. Even paying only the interest for a time, about $821 a month at 6.9% a year instead of $3,900, does not close the $7,600 that is missing each month.'); assert.match(longerLoanText(company, 7600, 'es'), /^Un préstamo más largo no alcanza\. Ni pagando solo los intereses por un tiempo, unos \$821 al mes al 6,9 % anual en vez de \$3\.900, se cubren/);
});
