// A tiny engine, only to test the AI library: cash runs day by day with money in and out spread evenly.
// It is not the engine of the product and its figures mean nothing.
import { readFileSync } from 'node:fs';
import type { AimedBlow, Company, CompanyContext, EnginePort, Event, ExtraBlow, Judged, LibraryBlow, SimResult, WorstYear } from '../src/engine-port.ts';
import type { SectorsFile } from '../src/draft-to-company.ts';
import type { AskOptions, Message, Provider } from '../src/types.ts';

export const SECTORS_FILE = JSON.parse(readFileSync(new URL('../../data/sectors.json', import.meta.url), 'utf8')) as SectorsFile;

export const LIBRARY: LibraryBlow[] = [
  { id: 'customer_lost', type: 'customer_lost', name: 'a large customer leaves', rate: 0.1, size: { median: 0.1, bad: 0.5, max: 1 }, duration: { median: 365, bad: 365 } },
  { id: 'customer_late', type: 'customer_late', name: 'a customer pays late', rate: 0.4, size: { median: 15, bad: 60, max: 180 }, duration: { median: 90, bad: 180 } },
  { id: 'input_price', type: 'input_price', name: 'an input gets dearer', rate: 0.3, size: { median: 0.1, bad: 0.3, max: 0.8 }, duration: { median: 180, bad: 365 } },
  { id: 'cyberattack', type: 'cyberattack', name: 'computers attacked', rate: 0.05, size: { median: 2, bad: 10, max: 60 }, duration: { median: 7, bad: 24 }, share: 0.4 },
  { id: 'premises_stop', type: 'premises_stop', name: 'premises closed', rate: 0.03, size: { median: 3, bad: 20, max: 90 }, duration: { median: 14, bad: 60 }, share: 0.6 },
  { id: 'demand_fall', type: 'demand_fall', name: 'sales fall', rate: 0.15, size: { median: 0.1, bad: 0.25, max: 0.6 }, duration: { median: 120, bad: 270 } },
];

export function simulate(c: Company, events: Event[]): SimResult {
  let cash = c.cash + c.line.limit - c.line.drawn, min = cash, minDay = 0;
  const inputs = c.suppliers.reduce((t, s) => t + s.cost_rate, 0);
  for (let t = 0; t < 365; t++) {
    let sales = 1, extra = 0, dearer = 1, late = 0;
    for (const e of events) {
      if (t < e.day || (e.type !== 'customer_lost' && t >= e.day + e.duration)) continue;
      const share = c.customers.find((x) => x.id === e.target)?.share ?? 0;
      if (e.type === 'customer_lost') sales -= share;
      if (e.type === 'customer_late' && t < e.day + e.size) late += share;
      if (e.type === 'demand_fall') sales *= 1 - e.size * (c.customers.find((k) => k.id === e.target)?.share ?? 1);
      if (e.type === 'input_price') dearer *= 1 + e.size;
      if (e.type === 'cyberattack' || e.type === 'premises_stop' || e.type === 'key_person') { sales *= 1 - e.share; if (t === e.day) extra += e.size * c.revenue_per_day; }
    }
    sales = Math.max(0, sales);
    cash += c.revenue_per_day * (Math.max(0, sales - late) - sales * (inputs * dearer + c.other_variable_rate)) - extra;
    cash -= (c.payroll_month + c.rent_month + c.other_fixed_month + c.owner_month + c.loans.reduce((s, l) => s + l.payment_month, 0)) / 30.4375;
    if (cash < min) { min = cash; minDay = t; }
    if (cash < 0) return { broke: t, min_room: cash, min_room_day: t };
  }
  return { broke: null, min_room: min, min_room_day: minDay };
}

export function blows(c: Company, x: CompanyContext): AimedBlow[] {
  const out: AimedBlow[] = [];
  for (const b of LIBRARY) {
    const targets = b.type.startsWith('customer') ? c.customers.filter((k) => !k.crowd && k.share >= 0.05) : b.type === 'input_price' ? c.suppliers.filter((s) => s.cost_rate >= 0.05) : [null];
    for (const t of targets) {
      const share = b.type === 'cyberattack' ? x.systems_share ?? b.share! : b.type === 'premises_stop' ? x.premises_share ?? b.share! : b.share ?? 0;
      out.push({ id: `${b.id}${t ? ':' + t.id : ''}`, like: b.id, name: b.name + (t ? ` (${t.name})` : ''), event: { type: b.type, target: t?.id ?? null, day: 0, size: b.size.bad, duration: b.duration.bad, share }, yearly: b.rate });
    }
  }
  return out;
}

// The search of core in small, for a company fixed beforehand: every 30 days, and the other blow up to 90 days before or after.
const DAYS = Array.from({ length: 12 }, (_, i) => 30 * i), worst = (all: (SimResult & { day: number })[]): WorstYear => { const b = all.reduce((x, y) => ((y.broke ?? 999) < (x.broke ?? 999) || (y.broke === x.broke && y.min_room < x.min_room) ? y : x)); return { day: b.day, ran_out: b.broke, min_room: b.min_room, min_room_day: b.min_room_day }; };
/** An engine for one company, as core's port is. `dates`: the only days on which a proposal can start, to choose the worst one in a test. */
export function engineOf(c: Company, x: CompanyContext, dates = DAYS): EnginePort {
  const alone = blows(c, x).map((b) => ({ b, y: worst(DAYS.map((day) => ({ ...simulate(c, [{ ...b.event, day }]), day }))) })), none = simulate(c, []);
  const events = (all: ExtraBlow[], later: number, day: number): Event[] => all.map((e, i) => ({ type: e.type, target: e.target, day: day + (i ? later : 0), size: e.size.bad, duration: e.duration.bad, share: e.share ?? 0 }));
  return {
    library: LIBRARY, simulate, blows, survival: fakeEngine.survival, singles: () => alone.map(({ b, y }) => ({ id: b.id, ...y })),
    judge(all, later, only): Judged {
      const me = worst(dates.map((day) => ({ ...simulate(c, events(all, later, day)), day })));
      return {
        without: { ran_out: none.broke, min_room: none.min_room, min_room_day: none.min_room_day }, alone: me,
        with_each: none.broke !== null || me.ran_out !== null || only === null ? [] : alone.filter(({ b, y }) => y.ran_out === null && (only === undefined || b.id === only))
          .map(({ b }) => ({ ...worst(dates.flatMap((day) => [-90, -60, -30, 0, 30, 60, 90].filter((g) => day + g >= 0).map((g) => ({ ...simulate(c, [...events(all, later, day), { ...b.event, day: day + g }]), day })))), id: b.id, name: b.name, type: b.event.type, target: b.event.target, yearly: b.yearly })),
      };
    },
  };
}

/** Survival = share of a fixed grid of shocks to sales that the company gets through. No luck involved. */
export const fakeEngine: EnginePort = {
  library: LIBRARY, simulate, blows,
  // the referee needs to know the company: see engineOf()
  judge() { throw new Error('use engineOf(company, context)'); }, singles() { throw new Error('use engineOf(company, context)'); },
  survival(c, x) {
    let ok = 0, n = 0;
    for (let f = 0; f <= 0.5; f += 0.05) for (const b of [null, ...blows(c, x)]) {
      n++;
      const fall: Event = { type: 'demand_fall', target: null, day: 60, size: f, duration: 180, share: 0 };
      if (simulate(c, b ? [fall, { ...b.event, day: 90 }] : [fall]).broke === null) ok++;
    }
    return ok / n;
  },
};

/** A model that answers what it is told to and remembers what it was asked. */
export function scripted(...answers: (string | Error)[]): Provider & { asked: Message[][] } {
  const asked: Message[][] = [];
  let i = 0;
  return {
    id: 'scripted', where: 'this-computer', says: '', asked,
    ask(messages: Message[], _o?: AskOptions) {
      asked.push(messages);
      const a = answers[Math.min(i++, answers.length - 1)];
      return a instanceof Error ? Promise.reject(a) : Promise.resolve(a);
    },
  };
}
