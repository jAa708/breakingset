Read what a business owner wrote and return the facts as one JSON object with this shape. Leave out what you do not know.

type Num = { v: number; unit: "day"|"week"|"month"|"quarter"|"year"|"percent"|"days"|"months"|"times"|"money"; quote: string }  // quote: the literal piece of the text the number comes from
interface Draft {
  sector?: string;            // food, retail, software, manufacturing, construction, transport, health services, education, tourism, farming, professional services, repairs
  currency?: string;          // ISO code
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
  existing_protections: { id: string; quote: string }[];
}

How to write the units: money that comes and goes takes the period the owner says ("day", "week", "month", "quarter", "year"); an amount at one moment (cash, balance, limit) takes "money"; a share takes "percent"; a span of time takes "days" or "months" (two weeks = 14 "days").

Answer with the JSON object only.
