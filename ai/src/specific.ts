// What makes a proposal of the adversary worth showing: it is about THIS company and it is not in the library with other words.
// Everything here is code: the words that describe the company, the causes that any company could have, and how two texts look alike.

import { TIME } from './number-rule.ts';
import { fold } from './quotes.ts';
import type { EventType } from './engine-port.ts';

const W = (words: string, flags = 'u') => new RegExp(`(?<![\\p{L}\\p{M}])(?:${words})(?![\\p{L}\\p{M}])`, flags);

// ---- names inside a sentence ----------------------------------------------------------------------------------------------

const LEAD = /^(?:the|a|an|our|my|its|their|main|largest|el|la|los|las|un|una|mi|nuestr[oa]s?|o|os|as|um|uma|le|les|une|notre|mon|ma|der|die|das|ein|eine|unser|unsere|mein|meine)$/i;
const COUNTS = W('two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|dozens?|many|some|several|dos|tres|cuatro|cinco|diez|veinte|cien|muchos|varios|cem|muitos|deux|trois|cent|zwei|drei|hundert|viele');

/** «The supermarket» in the middle of a sentence is «the supermarket»; «Harbour Hotel» stays. */
export function inside(name: string): string {
  const [first, ...rest] = name.split(' ');
  return rest.length > 0 && rest.some((w) => /^\p{Ll}/u.test(w)) && (LEAD.test(first) || COUNTS.test(fold(first).s) || rest.every((w) => /^\p{Ll}/u.test(w))) ? first.charAt(0).toLowerCase() + first.slice(1) + ' ' + rest.join(' ') : name;
}

/** A crowd in the plural: «forty small customers». */
export const isPlural = (name: string): boolean => /[^s]s$/i.test(name.trim()) && (/^(?:the|our|its|my|los|las|os|as|les|die)$/i.test(name.split(' ')[0]) || COUNTS.test(fold(name.split(' ')[0]).s));
/** «C3 buys less» with a name in the plural: «seventy offices buy less». */
export const manyDo = (verb: string): string => ({ is: 'are', was: 'were', has: 'have', does: 'do', goes: 'go' })[verb] ?? (/ies$/.test(verb) ? verb.slice(0, -3) + 'y' : /(?:ch|sh|ss|x|zz)es$/.test(verb) ? verb.slice(0, -2) : verb.slice(0, -1));

// ---- words of a story -----------------------------------------------------------------------------------------------------

const EMPTY = new Set(('about after again against also because been before being between both business businesses closes company companies could during each every from gets goes have here into itself just keep keeps leads leaving less long make makes many more most much ' +
  'must near need needs only other over same some stops such takes than that their them then there these they this those through until used very what when where which while will with within without would your ours customer customers supplier suppliers sales sell sells orders order pays paid ' +
  'para pero como cuando donde desde hasta sobre entre porque empresa cliente clientes proveedor ventas pedidos mais quando onde entre porque empresa cliente fornecedor vendas avec pour dans quand entreprise clients fournisseur ventes und oder wenn weil dass eine einen einem firma kunden lieferant umsatz').split(' '));
/** Content words, cut to their first letters so that «floods» and «flooding» are the same. */
export function stems(text: string): Set<string> {
  const plain = fold(text.replace(/(?<![\p{L}\p{N}])(?:C|S|CH)\d{1,2}(?![\p{L}\p{N}])/gu, ' ')).s;
  return new Set((plain.match(/[\p{L}\p{M}]{4,}/gu) ?? []).filter((w) => !EMPTY.has(w)).map((w) => w.replace(/(?:ing|ed|es|s|e)$/, '').slice(0, 6)));
}
export function overlap(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let n = 0; for (const x of a) if (b.has(x)) n++;
  return n / Math.min(a.size, b.size);
}

/** Durations and sizes in words: the engine says how long and how much, never the story. Months of the calendar are allowed, and so is «the weekly order». */
const SPANS = W(`${TIME.replace('|ans?|', '|ans|').replace('|din|', '|')}|(?:for|several|few|many|within) (?:\\w+ )?hours|decades?|half|halves|halv\\w*|double[sd]?|doubling|triple[sd]?|tripling|twice|thrice|third|quarter|quarters|most of|percent\\w*|mitad|doble|triple|tercio|metade|dobro|terco|moitie|tiers|halfte|doppelt\\w*|drittel|aadha|aadhi|dugna`);
/** «…closes for a week, so» stands without «for a week». Anything more tangled is refused. */
const HOW_LONG = /\s(?:for|over|during|within)(?: (?:up to|about|at least|the next|the following|the|a|an|one|two|several|many|some|few|a few|whole|entire))* (?:days?|weeks?|months?|years?|hours?)(?: at a time| on end)?(?=[,.]|$| (?:so|and|while|until|because|as|just)\s)/gi;
export const withoutSpans = (story: string): string => story.replace(HOW_LONG, '');
/** «Every week» and «that same month» say when, not how long. */
const MOMENT = /\b(?:the|its|their) (?:best|worst|busiest|quietest|peak) (?:day|week|month)\b|(?<!(?:for|over|during|within|all|whole|entire) (?:the )?(?:\w+ )?)\b(?:each|every|that|this|the|its) (?:same |best |worst |busiest |exact |first |last |very )?(?:day|week|month|year)\b(?! or)/g;
export const saysHowLong = (story: string): string | null => SPANS.exec(fold(story).s.replace(MOMENT, ' '))?.[0] ?? null;

/** Names of authorities, firms or programmes: the model makes them up, or puts them in the wrong country. Diseases, places and months have one capital letter at most. */
const NAMES_OF = /(?<![\p{L}\p{N}])(?!EU\b|UK\b|US\b|TB\b)\p{Lu}{2,}(?![\p{L}\p{N}])|(?<=\s)\p{Lu}[\p{Ll}']+(?: (?:of|for|and|na|de|do|da|des|für))*[ -]\p{Lu}[\p{L}']+/u;
export const namesSomebody = (story: string): boolean => NAMES_OF.test(story.replace(/(?<![\p{L}\p{N}])(?:C|S|CH)\d{1,2}(?![\p{L}\p{N}])/gu, 'it').replace(/\b(?:El|La) Ni(?:ñ|n)[oa]\b|\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\b|\b(?:New|South|North|Northern|West|East|United|Czech|Costa|Puerto|Sri|Saudi) (?:Zealand|Kingdom|Ireland|States|Republic|Rica|Lanka|Arabia|Africa|Korea|America|Island|Sea|Coast|Asia|Europe)\b/gu, 'there'));

/** Causes that any company of any trade could have: they are the library, or a filler. */
const STOCK = W([
  'ransomware|malware|hack\\w*|cyber\\w*|phishing|data breach|encrypt\\w*', 'accounts payable|finance (?:team|department|director|system)|erp|payment (?:system|platform|terms|process\\w*)|billing (?:system|platform|process\\w*)|invoicing (?:system|platform)|procurement (?:process|system|review|policy)|internal (?:audit|review|reorgani\\w*)',
  'restructur\\w*|reorgani[sz]\\w*|merg(?:er|es|ed)|acqui(?:red|sition|res)|takeover|new owner\\w*|change of owner\\w*|consolidat\\w*|bankrupt\\w*|insolven\\w*', 'competitors?|rival\\w*|cheaper (?:provider|supplier|offer)|poach\\w*|recession|downturn|inflation|economic (?:slowdown|crisis)|interest rates?|supply chain|geopolitic\\w*|pandemic|the bank|lender|credit line',
  'collective bargaining|wage agreement|minimum wage|pay rise|raises? wages|key (?:person|employee|manager)|senior partner|resign\\w*|retire[sd]?|falls? ill',
  'ciberataque\\w*|hacker\\w*|secuestro de datos|reestructur\\w*|fusion|adquisicion|nuevo dueno|competidor\\w*|recesion|inflacion|tasas? de interes|cadena de suministro|convenio colectivo|salario minimo|renuncia\\w*|se jubila|el banco',
  'reestrutur\\w*|aquisicao|novo dono|concorrente\\w*|recessao|inflacao|juros|cadeia de abastecimento|salario minimo|demite|o banco', 'cyberattaque\\w*|restructur\\w*|fusion|rachat|nouveau proprietaire|concurrent\\w*|recession|inflation|taux d\'interet|chaine d\'approvisionnement|smic|demission\\w*|la banque',
  'cyberangriff\\w*|umstrukturier\\w*|fusion\\w*|ubernahme|neuer eigentumer|wettbewerber|konkurren\\w*|rezession|inflation|zinsen|lieferkette\\w*|tarifvertrag|mindestlohn|kundigt|die bank',
].join('|'));
export const stockCause = (story: string): string | null => STOCK.exec(fold(story).s)?.[0] ?? null;

/** What the library says of each kind of blow, with its usual words. A story that adds almost nothing to them is the library. */
const LISTED: Record<EventType, string> = {
  customer_lost: 'customer leaves stops buying cancels contract ends relationship goes bust closes fails moves another provider', customer_late: 'customer pays late delays payment invoices slow unpaid', demand_fall: 'sales fall drop demand weak fewer visitors orders market slow',
  supplier_fails: 'supplier fails cannot deliver stops delivering shortage delivery interrupted production halted', input_price: 'price rises dearer expensive costs increase main input energy raw material', cyberattack: 'computers attack systems stop data', key_person: 'person leaves falls ill missing absent',
  credit_cut: 'bank cuts credit line renew', rates_up: 'interest rates rise', premises_stop: 'premises equipment stop closed fire flood breakdown machine cannot used repairs damage', lawsuit: 'lawsuit fine claim compensation dispute court settlement', channel_closed: 'platform channel closes account suspended marketplace',
  staff_cost: 'staff cost wages rise payroll increase salary', currency: 'currency moves weak exchange rate imports dearer',
};
const listed = Object.fromEntries(Object.entries(LISTED).map(([t, words]) => [t, stems(words)])) as Record<EventType, Set<string>>;
/** How many words of the story are its own: not of the library for these events, not empty. */
export function ownWords(story: string, types: EventType[]): number {
  let n = 0;
  for (const w of stems(story)) if (!types.some((t) => listed[t].has(w))) n++;
  return n;
}

/** Words of a trade that its name does not hold. */
const ALSO: Record<string, string> = {
  'laboratory analyses': 'lab labs samples sampling testing tests accreditation accredited', 'road transport': 'trucks drivers loads routes fleet refrigerated trailers', 'refrigerated goods': 'cold chilled temperature refrigerated', 'cooked meals': 'kitchen menu dishes diners cooks dining', 'restaurant or café': 'kitchen menu dishes diners cooks dining',
  'cleaning of buildings': 'cleaning cleaners cleaned', books: 'titles reading authors publishers bookshop', lamps: 'lighting lamps bulbs', fuel: 'diesel fuel', freight: 'containers ports shipping customs', meat: 'cattle beef pork butcher', dairy: 'milk herds', fruit: 'orchards harvest crops', vegetables: 'harvest crops tomatoes', water: 'water rivers lakes wells',
};
/** The story is about this company: it names one of its customers, suppliers or channels, or a thing the company told about itself. */
export function isAbout(story: string, words: string[]): boolean {
  if (/(?<![\p{L}\p{N}])(?:C|S|CH)\d{1,2}(?![\p{L}\p{N}])/u.test(story)) return true;
  const own = stems([...words, ...words.map((w) => ALSO[w] ?? '')].join(' '));
  for (const w of ['street', 'food', 'public', 'body', 'goods', 'shop', 'another', 'air']) own.delete(w);      // of any town
  return [...stems(story)].some((w) => own.has(w));
}

// ---- the story tells what is run ---------------------------------------------------------------------------------------------
// Only for English, the language of the page: in the others the labels and the rest of the rules still hold.

const E = (words: string) => W(words);
const EFFECT: Record<EventType, RegExp> = {
  customer_lost: E('stops? (?:buying|ordering|using|sending|selling)|leaves?|leaving|cancel\\w*|ends?|closes?|closed|switch\\w*|no longer|goes elsewhere|drops?|terminat\\w*|moves?|withdraw\\w*|pulls?|does not renew|tak(?:es|ing) .* in[- ]house|replaces?'),
  customer_late: E('pays? (?:\\w+ ){0,4}(?:late|later|slower|slowly)|late payments?|delay\\w*|holds?(?: back)?|held|withh\\w+|postpon\\w*|waits?|unpaid|freez\\w*|frozen|slow\\w*|stops? paying|suspends? payments?|settles? later|keeps? (?:\\w+ ){0,3}invoices?|disputes?'),
  demand_fall: E('fewer|less|cancel\\w*|stay(?:s|ing)? (?:away|home|at home)|empt(?:y|ies|ied)|cut(?:s|ting)?|stops?|stopped|reduc\\w*|postpon\\w*|paus\\w*|los(?:e|es|ing|s)|falls?|falling|drops?|dropp\\w*|returns?|no longer|shrinks?|skips?|avoid\\w*|clos(?:es?|ed|ing|ure)|suspend\\w*|no (?:orders?|guests|visitors|sales|work)|nobody|sends? back|turn(?:s|ed)? away|deters?|keeps? .* away|disappear\\w*|vanish\\w*|hides?|hidden|delist\\w*|block\\w*|wip(?:es?|ed|ing)|freez\\w*|cannot|unreachable|idle|dark|pulls?|withdraw\\w*|remov\\w*|dries|loses?|halt(?:s|ed|ing)?|slump\\w*|orders? no|smaller|delay\\w*|shuts?|sales? (?:go|vanish)'),
  supplier_fails: E('cannot|can\\s?not|unable|stops?|stopped|halt\\w*|ration\\w*|runs? (?:out|short)|no (?:deliver\\w*|stock)|interrupt\\w*|shortages?|short|delay\\w*|block\\w*|held|stuck|suspend\\w*|miss\\w*|closes?|closed|shuts?|recall\\w*|destroy\\w*|withdraw\\w*|quarantin\\w*|empt\\w*|bans?|banned|stranded|fails? to|strikes?|grounded'),
  input_price: E('pric\\w*|dear(?:er|ly)?|expensive|costs?|costly|asks? more|charg\\w*|surcharg\\w*|fees?|tariff\\w*|dut(?:y|ies)|tax(?:es)?|raises?'),
  cyberattack: E('computers?|systems?|till|software|data|screens?|network'), key_person: E('missing|absent|without|injur\\w*|leaves?|lost'), credit_cut: E('credit|bank|line'), rates_up: E('interest|rates?'),
  premises_stop: E('clos(?:es?|ed|ing|ure)|shuts?|shut(?:ting|down)|stops?|cannot|flood\\w*|fires?|burn\\w*|seals? (?:off )?|sealed|evacuat\\w*|block\\w*|standstill|suspend\\w*|out of use|inspect\\w*|quarantin\\w*|unusable|halts?|loses? its (?:licen[cs]e|permit|accreditation)|revok\\w*|withdraw\\w*|grounded'),
  lawsuit: E('claims?|compensat\\w*|damages|fines?|fined|penalt\\w*|refunds?|reimburs\\w*|replac\\w*|charges? (?:us|the business|for)|charged|bills? (?:us|the business)|pays? for|liab\\w*|demands?'),
  channel_closed: E('suspend\\w*|block\\w*|clos(?:es?|ed|ing)|remov\\w*|delist\\w*|stops? selling|bans?|banned|locks?|locked|takes? down|freez\\w*|hides?|hidden|pulls?'),
  staff_cost: E('wages?|overtime|shifts?|hours|hir(?:e|es|ing)|labou?r|staff|temps?|temporary|agency|crews?|drivers?|cleaners?|cooks?|technicians?|bonus\\w*|workers?'), currency: E('currenc\\w*|exchange|dollars?|euros?|pounds?|pesos?|yuan|zloty|weaker'),
};
export const notTold = (story: string, type: EventType, lang: string): boolean => lang === 'en' && !EFFECT[type].test(fold(story).s);

/** Money that the story brings and no event runs: a claim, a dearer purchase, extra wages, a late payment. */
const BRINGS: [RegExp, EventType[]][] = [
  [E('fines?|fined|penalt\\w*|compensat\\w*|claims?|refunds?|reimburs\\w*|lawsuit'), ['lawsuit']],
  [E('dearer|(?:higher|rising|raises?|soaring) (?:\\w+ )?(?:prices?|costs?|fees?)|(?:prices?|costs?) (?:\\w+ )?(?:ris\\w*|jump\\w*|soar\\w*|spik\\w*|climb\\w*|go(?:es)? up|doubl\\w*)|surcharg\\w*|tariff\\w*|asks? more|more expensive|pays? more'), ['input_price', 'currency', 'staff_cost']],
  [E('overtime|extra (?:\\w+ )?(?:staff|shifts?|hours|crews?|drivers?|cleaners?|workers?)|temporary (?:staff|workers?|drivers?|cleaners?)'), ['staff_cost']],
  [E('pays? (?:\\w+ ){0,3}(?:late|later)|late payments?|(?:holds?|held|delays?|withholds?|freez\\w+) (?:back )?(?:\\w+ ){0,3}(?:payments?|invoices?)'), ['customer_late']],
];
export const saysMore = (story: string, types: EventType[], lang: string): boolean => lang === 'en' && BRINGS.some(([re, any]) => re.test(fold(story).s) && !types.some((t) => any.includes(t)));
