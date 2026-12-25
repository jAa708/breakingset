// Periods and spans in days. A month is 30.4375 days, as in the engine, so that twelve months are a year.

export const DAYS                         = { day: 1, week: 7, month: 30.4375, quarter: 91.3125, year: 365.25 };
export const MONTH = DAYS.month;

export const isPeriod = (u        )              => Object.hasOwn(DAYS, u);
/** Money per period -> money per day. */
export const perDay = (n     )         => (isPeriod(n.unit) ? n.v / DAYS[n.unit] : NaN);
/** A span of time in whole days. */
export const inDays = (n     )         => Math.round(n.unit === 'months' ? n.v * MONTH : n.v);
export const inMonths = (n     )         => Math.max(1, Math.round(n.unit === 'months' ? n.v : n.v / MONTH));
