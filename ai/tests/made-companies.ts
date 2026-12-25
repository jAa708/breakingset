// Companies made by program, five for each of the twelve trades, by the same way as the one of a visitor: a few answers, and the typical of the trade for the rest.
import { draftToCompany, emptyDraft } from '../src/index.ts';
import type { Company, CompanyContext } from '../src/engine-port.ts';
import { SECTORS_FILE } from './helpers.ts';

/** Who buys, who sells and what: large customers, the crowd, two suppliers (what they weigh and what stops without them), a platform or not, and how much needs the premises. */
type Trade = { names: string[]; large: string[]; crowd: string; suppliers: [string, string, number, number, number][]; channel?: string; premises: number };
const TRADES: Record<string, Trade> = {
  food: { names: ['Oak Street Bakery', 'Corner Bistro'], large: ['Harbour Hotel', 'City Hospital canteen'], crowd: 'Guests', suppliers: [['North Mill', 'flour', 0.17, 0.6, 5], ['Dairy Farm', 'milk and butter', 0.12, 0.3, 3]], channel: 'Food delivery platform', premises: 1 },
  retail: { names: ['Two Rivers Books', 'Lantern Gifts'], large: ['City library', 'School district'], crowd: 'Shop customers', suppliers: [['Main wholesaler', 'books', 0.45, 0.6, 30], ['Toy importer', 'toys from Asia', 0.2, 0.3, 40]], channel: 'Marketplace', premises: 0.7 },
  software: { names: ['Spruce Software', 'Larch Apps'], large: ['Payroll reseller', 'Regional bank'], crowd: 'Monthly subscribers', suppliers: [['Cloud hosting', 'cloud hosting', 0.11, 1, 0], ['Contract developers', 'software', 0.1, 0.2, 0]], channel: 'App store platform', premises: 0 },
  manufacturing: { names: ['Alder Furniture', 'Bright Metal Works'], large: ['National furniture chain', 'Hotel group'], crowd: 'Small shops', suppliers: [['Timber mill', 'wood', 0.35, 0.8, 30], ['Fittings factory', 'metal fittings', 0.12, 0.5, 20]], premises: 1 },
  construction: { names: ['Stone Bridge Builders', 'Fenton Roofing'], large: ['Housing developer', 'City council'], crowd: 'Home owners', suppliers: [['Building materials merchant', 'cement and steel', 0.35, 0.8, 10], ['Scaffolding hire', 'scaffolding', 0.1, 0.4, 0]], premises: 0.1 },
  transport: { names: ['Westway Haulage', 'Coldline Transport'], large: ['Supermarket', 'Fruit cooperative'], crowd: 'Small shippers', suppliers: [['Fuel company', 'diesel', 0.26, 0.9, 2], ['Truck workshop', 'truck repairs', 0.08, 0.3, 10]], premises: 0.2 },
  'health services': { names: ['Riverside Physiotherapy', 'Lakeside Dental Clinic'], large: ['Health insurer', 'Public health service'], crowd: 'Private patients', suppliers: [['Dental laboratory', 'crowns and materials', 0.09, 0.4, 5], ['Medical wholesaler', 'medicines', 0.05, 0.6, 15]], premises: 1 },
  education: { names: ['Maple Language School', 'Bright Steps Nursery'], large: ['City council', 'Car factory staff courses'], crowd: 'Families', suppliers: [['School meals caterer', 'meals', 0.08, 0.4, 0], ['Book publisher', 'textbooks', 0.05, 0.2, 40]], premises: 0.9 },
  tourism: { names: ['Seaside Guesthouse', 'Harbour View Hotel'], large: ['Tour operator', 'Cruise line agency'], crowd: 'Guests', suppliers: [['Laundry company', 'linen', 0.06, 0.5, 2], ['Food wholesaler', 'food', 0.09, 0.2, 5]], channel: 'Booking platform', premises: 1 },
  farming: { names: ['Green Valley Farm', 'Orchard Hill Growers'], large: ['Fruit packer', 'Supermarket buyer'], crowd: 'Market customers', suppliers: [['Farm supplies cooperative', 'fertiliser and feed', 0.2, 0.7, 30], ['Diesel supplier', 'diesel', 0.08, 0.6, 15]], premises: 0.6 },
  'professional services': { names: ['Larkfield Office Cleaning', 'North Survey Partners'], large: ['Hospital group', 'University'], crowd: 'Offices', suppliers: [['Cleaning products supplier', 'cleaning products', 0.1, 0.5, 20], ['Staff agency', 'temporary staff', 0.1, 0.3, 0]], premises: 0.1 },
  repairs: { names: ['Mill Lane Garage', 'City Lift Repairs'], large: ['Taxi fleet', 'Insurance company'], crowd: 'Drivers', suppliers: [['Parts wholesaler', 'car parts', 0.3, 0.8, 10], ['Tyre importer', 'tyres from Asia', 0.08, 0.2, 20]], premises: 0.9 },
};
export const TRADE_NAMES = Object.keys(TRADES);
export interface Made { id: string; trade: string; company: Company; context: CompanyContext }

function random(seed: number): () => number { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Always the same ones for the same seed. */
export function madeCompanies(each = 5, seed = 20261225): Made[] {
  const out: Made[] = [], num = (v: number, unit: any) => ({ v: Number(v.toPrecision(3)), unit, quote: '' });
  TRADE_NAMES.forEach((trade, t) => { for (let i = 0; i < each; i++) {
    const r = random(seed + t * 100 + i), x = TRADES[trade], between = (a: number, b: number) => a + (b - a) * r(), sales = between(25_000, 260_000), first = between(0.15, 0.4), second = between(0.06, 0.2), channel = x.channel && i % 2 === 0 ? between(0.15, 0.5) : 0;
    const typical = (SECTORS_FILE as any).sectors[trade], tight = between(0.86, 0.97);      // what is left of the sales after a normal month
    const built = draftToCompany({
      ...emptyDraft(), sector: trade, currency: ['EUR', 'USD', 'GBP'][i % 3], sales: num(sales, 'month'), cash: num(sales * between(0.25, 1.1), 'money'),
      customers: [{ name: x.large[0], amount: num(first * 100, 'percent'), pays_in: num(between(30, 75), 'days') }, { name: x.large[1], amount: num(second * 100, 'percent'), pays_in: num(between(20, 60), 'days') }] as any,
      suppliers: x.suppliers.map(([name, what, cost]) => ({ name, what, amount: num(sales * cost, 'month') })) as any,
      payroll: num(sales * typical.payroll.typical * tight, 'month'), rent: num(sales * typical.rent.typical * tight, 'month'),
      ...(i % 3 !== 1 ? { line: { limit: num(sales * between(0.3, 0.9), 'money'), drawn: num(sales * between(0.05, 0.3), 'money') } } : {}),
      channels: channel ? [{ name: x.channel!, share: num(channel * 100, 'percent') }] : [], premises_share: num(x.premises * 100, 'percent'),
    } as any, { sectors: SECTORS_FILE, today: new Date(2026, 0, 1) });
    const company = { ...built.company, name: `${x.names[i % 2]} ${i + 1}` }, context = { ...built.context, channels: built.context.channels ?? [], in_place: built.context.in_place ?? [] } as CompanyContext;
    x.suppliers.forEach(([name, , , stops, stock]) => { const s = company.suppliers.find((y) => y.name === name); if (s) Object.assign(s, { stops_share: stops, stock_days: Math.max(s.stock_days ?? 0, stock) }); });
    out.push({ id: `${trade} ${i + 1}`, trade, company, context });
  } });
  return out;
}

/** The part of a result of the engine that the causes need. */
export const found = (r: any) => ({ blows: { sets: r.blows.sets.filter((s: any) => s.blows.length === 2).map((s: any) => ({ blows: s.blows })) }, library: r.library.map(({ key, type, target, name }: any) => ({ key, type, target, name })) });
export async function visitors(): Promise<Made[]> { const { readFileSync } = await import('node:fs'); return JSON.parse(readFileSync(new URL('./judges-companies.json', import.meta.url), 'utf8')).map((x: any) => ({ id: x.file.replace('.json', ''), trade: x.company.sector, company: x.company, context: { channels: [], in_place: [], ...x.context } })); }
/** Forty-eight more, that nobody looked at while the library was being written: its reach is measured on them. */
export const freshCompanies = (): Made[] => madeCompanies(4, 71).map((m) => ({ ...m, id: 'fresh ' + m.id }));
// node ai/tests/made-companies.ts [--fresh] [--from 0 --to 24]   what the engine finds in each one, in made-pairs.json (or fresh-pairs.json): about five seconds each.
// Each company is written when it ends, so a cut loses nothing. --from and --to: only those of the list, first the two first of every trade. A test plays one of them now, to know when the file is old.
if (import.meta.main) {
  const { existsSync, readFileSync, writeFileSync } = await import('node:fs'), core: any = await import(new URL('../../core/src/index.ts', import.meta.url).href), { sales }: any = await import(new URL('../../core/tests/helpers.ts', import.meta.url).href);
  const fresh = process.argv.includes('--fresh'), value = (name: string, normal: number) => { const i = process.argv.indexOf(name); return i < 0 ? normal : Number(process.argv[i + 1]); }, file = new URL(fresh ? './fresh-pairs.json' : './made-pairs.json', import.meta.url);
  const order = (m: Made) => (/ [12]$/.test(m.id) ? 0 : 1), list = fresh ? freshCompanies().sort((a, b) => order(a) - order(b)) : [...madeCompanies(4), ...(await visitors())], from = value('--from', 0), to = value('--to', list.length);
  for (const m of list.slice(from, to)) { const pairs = found(core.runNow(m.company, m.context, { sales, years: 1, parts: ['blows'] })), kept = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}; kept[m.id] = pairs; writeFileSync(file, JSON.stringify(kept) + '\n'); }
  console.log(Object.keys(JSON.parse(readFileSync(file, 'utf8'))).length, 'companies in the file');
}
