// What the AI needs from the engine, and nothing else. The real engine is plugged in with an adapter
// (see engine-adapter.ts); tests plug in a tiny fake.

export interface Company {
  name: string; sector: string; currency: string;
  start_day: number;
  revenue_per_day: number;
  season: number[];
  cash: number;
  customers: { id: string; name: string; share: number; pays_in_days: number; crowd: boolean; payroll_share?: number }[];
  suppliers: { id: string; name: string; cost_rate: number; paid_in_days: number; stops_share: number; buffer_days: number; replace_days: number; stock_days?: number }[];
  other_variable_rate: number;
  payroll_month: number; rent_month: number; other_fixed_month: number; owner_month: number;
  tax_month?: number;                     // missing: core works it out from the profit and the country
  loans: { id: string; balance: number; payment_month: number; months_left: number }[];
  line: { limit: number; drawn: number; rate_year: number };
  can_cut: { payroll: number; other: number; lag_days: number };
  insurance: { credit_cover: number; interruption_cover: number; interruption_wait_days: number; cyber_cover: number };
}

/** What the library of blows needs to know and the Company does not hold: the same names as Context in core/src/types.ts.
 *  A missing share takes the library's typical value. */
export interface CompanyContext {
  channels: { id: string; name: string; share: number }[];
  systems_share?: number;
  key_person_share?: number;
  key_person_days?: number;
  premises_share?: number;
  people?: number;                        // people working in it, when the owner says how many
  country?: string;                       // two letters
  taxes_owed?: number;                    // sales tax and wage tax collected and still owed today
  equipment_year?: number;                // machines, vehicles and works bought in a year
  buys?: Record<string, string>;          // what each supplier sells, by its id: only for the letters
  in_place: string[];                     // ids of protections the owner already has
}

export const EVENT_TYPES = [
  'customer_lost', 'customer_late', 'demand_fall', 'supplier_fails', 'input_price', 'cyberattack', 'key_person', 'credit_cut', 'rates_up',
  'premises_stop', 'lawsuit', 'channel_closed', 'staff_cost', 'currency',
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export interface Event { type: EventType; target: string | null; day: number; size: number; duration: number; share: number }

/** One entry of data/blows.json as this library needs it. */
export interface LibraryBlow {
  id: string;
  type: EventType;
  name: string;                                         // plain name for the screen
  rate: number;                                         // chance in one year, 0 to 1, as core gives it: it is not converted again
  size: { median: number; bad: number; max: number };
  duration: { median: number; bad: number };
  share?: number;                                       // typical share of sales that stops, when it applies
}

/** A blow of the library already aimed at this company, at its bad size and duration. */
export interface AimedBlow { id: string; like: string; name: string; event: Event; yearly: number }

/** Room = cash plus what is left of the credit line, at its lowest day. */
export interface SimResult { broke: number | null; min_room: number; min_room_day: number }

/** A blow of the AI as core takes it in `extra_blows`: the form in which it is judged and in which it is accepted. */
export interface ExtraBlow {
  id: string; name: string; sentence: string; type: EventType; target: string | null; per_year: number;
  size: { median: number; bad: number; max: number }; duration: { median: number; bad: number }; share?: number;
}
/** Its worst year, found by the search of the page: the day on which it starts, the day on which cash runs out or null, and the room on the lowest day. */
export interface WorstYear { day: number; ran_out: number | null; min_room: number; min_room_day: number; missing?: number }      // missing: what is short on its worst day
export interface Judged {
  without: { ran_out: number | null; min_room: number; min_room_day: number };
  alone: WorstYear;
  /** With each blow of the library that is not enough alone. `yearly`: the chance of that blow. */
  with_each: (WorstYear & { id: string; name: string; type: EventType; target: string | null; yearly: number })[];
  /** What the engine plays of each event, in words. */
  plays?: string[];
}
/** What the list of protections has against a proposal, looking for its worst dates again with the measure in place. The cheapest one that gets the company
 *  through, or, when none is enough alone, the one that leaves the smallest hole (`got_through` false). */
export interface Answer { protection: string; level: number; name: string; what: string; price: number; got_through: boolean; ran_out: number | null; missing: number; text: string }

export interface EnginePort {
  /** A proposal exactly as if it had been accepted: its one or two events, `later` days apart. The dates are those that the page shows afterwards: this side has
   *  no calendar of its own. `only`: null = just alone; the id of a blow = just with that one. */
  judge(blows: ExtraBlow[], later: number, only?: string | null): Judged;
  /** null: no measure of the list changes anything. */
  answer?(blows: ExtraBlow[], later: number, only: string | null): Answer | null;
  /** Every blow of the library alone, on its worst day. */
  singles(): (WorstYear & { id: string })[];
  /** One company, one future, normal sales (section 3 of the specification). */
  simulate(company: Company, events: Event[], context?: CompanyContext): SimResult;
  /** Share of futures that survive the year, 0 to 1. Same seed, same luck. */
  survival(company: Company, context: CompanyContext, options: { paths: number; seed: number }): number | Promise<number>;
  /** Every blow of the library that applies to this company, at its bad size (section 6, reverse). */
  blows(company: Company, context: CompanyContext): AimedBlow[];
  library: LibraryBlow[];
}
