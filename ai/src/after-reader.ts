// A step after the reader. The reader proves that a quote is in the text and that the figure is in the quote; it does not prove that the
// quote speaks of that field («We have no credit insurance», «Monthly sales are 50,000» as cash). This step reads the sentence around each
// fact and can only do two things: take the fact away, or leave it marked for the person to confirm. It never adds or changes a figure.
// The reader is frozen since its sealed exam; the published figure is the one of the reader alone.
// It also looks at how the figure is written: a sign, an exponent, a scale or a second currency that the reader does not see becomes a question.

import { currencyAt, currencyNamed, meets, sayCurrency } from './currency.ts';
import { clauseAround, decimalStyle, detectLang, findQuote, fold, numbersIn, sentenceAround } from './quotes.ts';
import type { Doubt, Draft, Evidence, Num, ReadResult, Source } from './types.ts';
import { allInThousands, endOfRange, flawOf, saysThousands, type Look } from './whole.ts';

const W = (...lists: string[]) => new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(?:${lists.join('|')})(?![\\p{L}\\p{M}\\p{N}])`, 'u');

// ---- protections: denied, only planned, or something that is not a policy ---------------------------------------------------

const DENIED = W(
  "no|not|never|none|without|n't|don'?t|doesn'?t|haven'?t|lack|lacks|cancelled|canceled|lapsed|expired|dropped|used to|stopped paying",
  'sin|nunca|ningun|ninguna|tampoco|cancelamos|cancele|vencio|vencida|vencido|caduco|dejamos de|ya no', 'nao|sem|nenhum|nenhuma|cancelamos|cancelei|venceu|vencida|vencido|deixamos de',
  "ne|n|pas|sans|jamais|aucun|aucune|resilie\\w*|expire\\w*", 'kein|keine|keinen|keinem|keiner|nicht|nie|ohne|gekundigt|abgelaufen', 'nahi|nahin|bina|band kar\\p{L}*|\u0928\u0939\u0940\u0902|\u092c\u093f\u0928\u093e|\u0928\u0939\u0940');
const PLANNED = W(
  "want|wants|would like|should|could|might|may|plan|plans|planning|thinking|think about|consider\\w*|looking (?:at|for)|asked for|quote|quotes|next year|next month|soon|need|needs|offered",
  'quiero|queremos|quisiera\\w*|deberia\\w*|podria\\w*|pensamos|pensando|estamos (?:viendo|mirando)|cotiza\\w*|el proximo|la proxima|pronto|necesit\\w*|si tuvieramos|ofrecio|ofrecieron',
  'queremos|quero|gostaria\\w*|deveria\\w*|poderia\\w*|pensamos|pensando|cotacao|proximo|proxima|em breve|precis\\w*|ofereceu|ofereceram',
  "voudrai\\w*|voudrions|aimerai\\w*|devrai\\w*|devrions|pourrai\\w*|pensons|envisage\\w*|devis|prochain|prochaine|bientot|besoin|propose\\w*",
  'mochte\\w*|wollen|will ein\\w*|sollte\\w*|konnte\\w*|uberleg\\w*|planen|plane|geplant|angebot|nachste\\w*|bald|brauch\\w*',
  'chahte|chahiye|chahta|chahti|soch|lena hai|\u091a\u093e\u0939\u093f\u090f|\u091a\u093e\u0939\u0924\u0947|\u0938\u094b\u091a');
const POLICY = W(
  'insur\\w*|polic(?:y|ies)|covered|cover|underwrit\\w*', 'segur[oa]s?|asegurad\\w*|aseguradora|poliza\\w*|cobertura|amparo', 'seguro\\w*|segurad\\w*|apolice\\w*|cobertura',
  'assur\\w*|police|couvert\\w*|couverture|garantie', '\\p{L}*versicher\\p{L}*|police|gedeckt|deckung|\\p{L}*schutzbrief', 'beema|bima|insurance|policy|\u092c\u0940\u092e\u093e|\u092a\u0949\u0932\u093f\u0938\u0940');
/** Those that make somebody pay: without a policy there is no payment. */
const NEEDS_POLICY = new Set(['credit_insurance', 'business_interruption', 'cyber_cover', 'liability_insurance']);

// ---- figures: which words belong to which field -----------------------------------------------------------------------------------

type Field = 'sales' | 'cash' | 'payroll' | 'rent' | 'owner';
const OWN: Record<Field, RegExp> = {
  sales: W('sales|sells?|sold|selling|turnover|revenues?|takings?|bills? (?:about|around)|invoiced?|income|earns?|makes?|made|bring in|brings in|comes in|tuition|fees|bookings?|orders',
    'ventas?|vende\\w*|vendi\\w*|factura\\w*|ingres\\w*|movimiento|entra\\w*|recauda\\w*|matriculas?', 'vendas?|vende\\w*|fatura\\w*|receita\\w*|propinas|entra\\w*|movimento',
    "ventes?|vend\\w*|chiffre d'affaires|recettes?|factur\\w*|encaiss\\w*|rentre\\w*|produit", 'umsatz\\w*|umsatze|verkauf\\w*|einnahmen|erlos\\w*|setzen|einnehmen|nehmen',
    'sales?|bikri|bikree|turnover|kamai|aamdani|bechte|billing|\u092c\u093f\u0915\u094d\u0930\u0940|\u0915\u092e\u093e\u0908|\u0906\u092e\u0926\u0928\u0940|\u0915\u093e\u0930\u094b\u092c\u093e\u0930'),
  cash: W('cash|bank|account|accounts|till|available|on hand|at hand|savings?|saved|in the (?:drawer|safe|box)|balance|reserve|liquid|ready money|to spend|free money',
    'caja|banco|cuentas?|disponibles?|ahorr\\w*|efectivo|saldo|fondo|liquid\\w*|a la mano', 'caixa|banco|contas?|dispo\\w*|poupan\\w*|saldo|dinheiro|fundo',
    'tresorerie|caisse|banque|comptes?|dispo\\w*|epargne|liquidites|solde|argent|cote', 'kasse|bank|konto|\\p{L}*konto|\\p{L}*konten|verfug\\w*|bargeld|guthaben|rucklage\\w*|rucklagen|gespart|flussig\\w*',
    'cash|bank|khate|khata|khaate|account|nakad|jama|pade|bachat|balance|galle|\u0916\u093e\u0924\u0947|\u0916\u093e\u0924\u093e|\u0928\u0915\u0926|\u092c\u0948\u0902\u0915|\u091c\u092e\u093e|\u092a\u0921\u0947|\u092c\u091a\u0924'),
  payroll: W('wages?|salar\\w*|payroll|staff|pay ?roll|crew|team|people|employees|workers|paid to (?:them|staff)|payslips?|earnings', 'nomina|sueldos?|salarios?|planilla|personal|jornales|empleados|trabajadores|pagas?',
    'folha|salarios?|ordenados?|vencimentos?|pessoal|equipa|equipe|funcionarios', 'salaires?|paies?|paye|paies|personnel|remunerations?|equipe|salaries', 'lohn\\w*|lohne|loehne|gehalt\\w*|gehalter\\w*|personal\\w*|\\p{L}*lohne|mitarbeiter\\w*',
    'staff|salary|salaries|tankhwah?|tankha|vetan|pagaar|majdoori|mazdoori|wages|\u0935\u0947\u0924\u0928|\u0924\u0928\u0916\u094d\u0935\u093e\u0939|\u092a\u0917\u093e\u0930|\u092e\u091c\u0926\u0942\u0930\u0940|\u0938\u094d\u091f\u093e\u092b'),
  rent: W('rent|rents|rental|lease|landlord|premises|\\w* ?space', 'alquiler\\w*|arriendo\\w*|renta|arrendamiento|canon|local', 'alugue\\w*|renda|arrendamento|locacao', 'loyers?|bail|location|louons', '\\p{L}*miete\\w*|miete|pacht\\w*|mieten',
    'rent|kiraya|kiraaya|kiraye|kiraaye|bhada|bhaada|\u0915\u093f\u0930\u093e\u092f\u093e|\u0915\u093f\u0930\u093e\u090f|\u092d\u093e\u0921\u093e'),
  owner: W('owner|myself|for me|my own|i take|i draw|we take|drawings?|dividends?|partners', 'dueno|duena|socios?|para mi|me pago|retir\\w*|saco|dividendos?', 'dono|dona|socios?|para mim|retir\\w*|tiro|pro-labore|dividendos?',
    'gerant\\w*|patron\\w*|moi|me verse|preleve\\w*|associes?|dividendes?', 'inhaber\\w*|ich|mir|selbst|privatentnahme\\w*|entnehm\\w*|entnahme\\w*|gesellschafter', 'malik|apne liye|khud|main|mujhe|\u092e\u093e\u0932\u093f\u0915|\u0905\u092a\u0928\u0947 \u0932\u093f\u090f|\u0916\u0941\u0926'),
};
/** Words that name another field and nothing else: only these can send a figure away. */
const NAMES_IT: Record<Field, RegExp> = {
  sales: W("sales|turnover|revenues?", 'ventas|facturacion|facturamos', 'vendas|faturacao|faturamento', "ventes|chiffre d'affaires", 'umsatz|umsatze|jahresumsatz|monatsumsatz', 'bikri|\u092c\u093f\u0915\u094d\u0930\u0940'),
  cash: W('cash|in the bank|bank account', 'en caja|en el banco|cuenta del banco|efectivo', 'em caixa|no banco|conta bancaria', 'tresorerie|en banque|en caisse', 'bankkonto|geschaftskonto|auf dem konto|in der kasse', 'khate mein|khaate mein|\u0916\u093e\u0924\u0947 \u092e\u0947\u0902'),
  payroll: W('wages|salaries|payroll', 'nomina|sueldos', 'folha de salarios|salarios|ordenados', 'salaires|paie', 'lohne|gehalter|lohnkosten|personalkosten', 'vetan|tankhwah|tankhwa|\u0935\u0947\u0924\u0928|\u0924\u0928\u0916\u094d\u0935\u093e\u0939'),
  rent: W('rent', 'alquiler|arriendo', 'aluguer|aluguel|renda', 'loyer', 'miete', 'kiraya|kiraaya|\u0915\u093f\u0930\u093e\u092f\u093e'),
  owner: W("owner's (?:pay|drawings?)|drawings", 'retiro del dueno|retiros del socio', 'pro-labore|retirada do dono', 'prelevements?', 'privatentnahme\\w*'),
};
const FIELDS = Object.keys(OWN) as Field[];
const OLD = W('no longer|not any ?more|used to|formerly|years ago|before we moved|old rent', 'ya no|antes pagab\\w*|antes era\\w*|hace anos', 'ja nao|antes pagav\\w*|antigamente', "ne \\p{L}+ plus|autrefois|avant on", 'nicht mehr|fruher', 'pehle|\u092a\u0939\u0932\u0947');

const get = (d: Draft, path: string): unknown => path.split('.').reduce<unknown>((o, k) => (o === null || typeof o !== 'object' ? undefined : (o as Record<string, unknown>)[k]), d);

export function afterReader(r: ReadResult, sources: Source[]): ReadResult {
  const draft = structuredClone(r.draft), evidence = { ...r.evidence }, doubts: Doubt[] = [];
  const note = (d: Doubt) => { doubts.push(d); };
  const drop = (path: string) => take(draft, evidence, path);
  const words = sources.filter((s) => s.kind === 'words').map((s) => s.text).join('\n'), lang = detectLang(words.trim() === '' ? sources.map((s) => s.text).join('\n') : words);

  // Protections: what was denied, is only planned, or is a copy and not a policy does not count.
  draft.existing_protections = draft.existing_protections.filter((p) => {
    // the clause of the quote; a short sentence is read whole («Insurance: none.»)
    const words = sentenceOf(p.quote, sources), own = words.split(' ').length <= 12 ? words : fold(p.quote).s;
    const why: Doubt['why'] | null = DENIED.test(own) ? 'denied' : PLANNED.test(own) ? 'not-in-force' : NEEDS_POLICY.has(p.id) && !POLICY.test(words) ? 'copies-are-not-a-policy' : null;
    if (why) note({ path: 'existing_protections', field: p.id, quote: p.quote, why, out: true });
    return why === null;
  });

  // Figures: one that is not written whole, and words of another field in the same clause with none of its own.
  for (const [path, e] of Object.entries(r.evidence)) {
    const near = around(e, sources);
    if (!near) continue;
    const unit = (get(draft, path) as Num | undefined)?.unit, kind: Look['kind'] = unit === 'percent' ? 'share' : unit === 'days' || unit === 'months' ? 'span' : 'money';
    const look: Look = { kind, lang, alone: e.cell !== undefined, below: path === 'cash', named: /^(?:customers|suppliers|loans|channels)\./.test(path), product: e.how === 'product' };
    const flaw = path === 'people' ? null : flawOf(near.text, e.start, e.end, look) ?? (kind === 'money' && near.thousands ? 'in-thousands' : null);
    if (flaw) { note({ path, field: path, quote: e.quote, why: flaw, out: true }); drop(path); continue; }
    if (kind === 'money' && path !== 'people') { const c = currencyAt(near.text, e.start, e.end) ?? near.currency; if (c) evidence[path] = { ...e, currency: c }; }
    if (path !== 'people' && e.how !== 'product' && endOfRange(near.text, e.start, e.end)) note({ path, field: path, quote: e.quote, why: 'range', out: false });
    if (!FIELDS.includes(path as Field)) continue;
    const own = OWN[path as Field].test(near.clause);
    const other = own ? undefined : FIELDS.find((f) => f !== path && NAMES_IT[f].test(near.clause));
    // The clause names another thing: the wider sentence may still name this one («rent and wages: 900 and 8,000»), then it is only marked.
    if (other) {
      const out = !OWN[path as Field].test(near.sentence);
      note({ path, field: path, quote: e.quote, why: 'speaks-of-something-else', out, about: other });
      if (out) { drop(path); continue; }
    }
    if (OLD.test(near.clause)) note({ path, field: path, quote: e.quote, why: 'old', out: false });
  }
  // A figure that the reader refused because of its sign or its exponent would be missing without a word.
  for (const x of r.refused) if (x.reason === 'number-differs' && x.quote && (FIELDS.includes(x.path as Field) || x.path === 'other_fixed') && get(draft, x.path) === undefined && !doubts.some((d) => d.path === x.path)) {
    const flaw = flawIn(x.quote, x.path, sources, lang);
    if (flaw) note({ path: x.path, field: x.path, quote: x.quote, why: flaw, out: true });
  }
  // Two figures to choose from: one that is not written whole cannot be offered as it was read, so the person writes the right one.
  const conflicts = r.conflicts.filter((c) => {
    if (doubts.some((d) => d.path === c.field && d.out)) return false;
    const bad = c.quotes.map((q) => ({ q, flaw: flawIn(q, c.field, sources, lang) })).find((x) => x.flaw);
    if (bad && c.settled === undefined) note({ path: c.field, field: c.field, quote: c.quotes.join(' \u00b7 '), why: bad.flaw!, out: true });
    return !bad || c.settled !== undefined;
  });
  cleanLists(draft, evidence);
  // Two currencies: nobody can add them up. The person says which one is of the company, and build-company.ts asks for the figures of the other.
  const told = Object.entries(evidence).filter(([, e]) => e.currency), own = draft.currency ? [draft.currency] : null;
  const [first, second] = told.flatMap(([, a], i) => told.slice(i + 1).filter(([, b]) => !meets(a.currency!, b.currency!)).map(([, b]) => [a, b]))[0] ?? (own ? told.filter(([, e]) => !meets(e.currency!, own)).map(([, e]) => [e, null])[0] : undefined) ?? [];
  if (first) {
    note({ path: 'currency', field: 'currency', quote: second ? `${first.quote} \u00b7 ${second.quote}` : first.quote, why: 'two-currencies', out: true, about: `${sayCurrency(first.currency!)} and ${second ? sayCurrency(second.currency!) : draft.currency}` });
    delete draft.currency;
  }
  // The page hands over the evidence but not always the rest: how many people work there goes with it.
  if (r.people) evidence.people = { source: 'words', start: 0, end: 0, number: String(r.people.v), quote: r.people.quote, how: 'digits', period: 'none', v: r.people.v };
  return { ...r, draft, evidence, conflicts, doubts };
}

/** Takes one figure out of a Draft, with its evidence. */
function take(d: Draft, evidence: Record<string, Evidence>, path: string): void {
  delete evidence[path];
  const keys = path.split('.'), last = keys.pop()!, o = keys.length === 0 ? d : get(d, keys.join('.'));
  if (o !== null && typeof o === 'object') delete (o as Record<string, unknown>)[last];
}
/** A copy of the Draft without some of its figures; a row that loses its amount goes whole, and the evidence of the others keeps its place. */
export function leaveOut(d: Draft, evidence: Record<string, Evidence>, paths: string[]): { draft: Draft; evidence: Record<string, Evidence> } {
  const out = { draft: structuredClone(d), evidence: { ...evidence } };
  for (const p of paths) take(out.draft, out.evidence, p);
  cleanLists(out.draft, out.evidence);
  return out;
}
/** What is wrong with the figure that a refused quote points at. */
function flawIn(quote: string, path: string, sources: Source[], lang: ReturnType<typeof detectLang>): Doubt['why'] | null {
  for (const s of sources) for (const text of s.kind === 'words' ? [s.text] : (s.rows ?? []).flat()) for (const at of findQuote(text, quote)) {
    const read = numbersIn(text, lang === 'en' ? ['en'] : [lang, 'en'], decimalStyle(text, lang)).filter((x) => !x.weak && !x.people && !x.percent && !x.span && x.start < at.end && x.end > at.start);
    const flaws = read.map((x) => flawOf(text, x.start, x.end, { kind: 'money', lang, alone: s.kind === 'table', below: path === 'cash' })).filter((x) => x !== null);
    if (flaws.length > 0) return flaws[0];
  }
  return null;
}

/** A customer without its amount is not a customer of the Draft: it goes, and so does the evidence of its row. */
function cleanLists(d: Draft, evidence: Record<string, Evidence>): void {
  const whole: [keyof Draft, string][] = [['customers', 'amount'], ['suppliers', 'amount'], ['loans', 'payment'], ['channels', 'share']];
  for (const [list, needed] of whole) {
    const rows = d[list] as unknown as Record<string, unknown>[];
    const kept = rows.map((row, i) => ({ row, i })).filter(({ row }) => row[needed] !== undefined);
    if (kept.length === rows.length) continue;
    const moved = Object.entries(evidence).filter(([p]) => p.startsWith(list + '.'));
    for (const [p] of moved) delete evidence[p];
    for (const [p, e] of moved) { const [, i, ...rest] = p.split('.'); const at = kept.findIndex((k) => k.i === Number(i)); if (at >= 0) evidence[[list, at, ...rest].join('.')] = e; }
    (d as unknown as Record<string, unknown>)[list] = kept.map((k) => k.row);
  }
  for (const k of ['line', 'small_customers'] as const) if (d[k] && Object.keys(d[k]!).length === 0) delete d[k];
  if (d.key_person && !d.key_person.share && !d.key_person.replace_in) delete d.key_person;
}

function sentenceOf(quote: string, sources: Source[]): string {
  for (const s of sources) if (s.kind === 'words') {
    const at = s.text.indexOf(quote);
    if (at >= 0) { const w = sentenceAround(s.text, at, at + quote.length); return fold(s.text.slice(w.start, w.end)).s; }
  } else for (const row of s.rows ?? []) if (row.includes(quote)) return fold(row.join(' ')).s;
  return fold(quote).s;
}

/** The words around a figure: its clause and its sentence, or its row and the heading of its column. */
function around(e: Evidence, sources: Source[]): { clause: string; sentence: string; text: string; thousands: boolean; currency: string[] | null } | null {
  const s = sources.find((x) => x.id === e.source);
  if (!s) return null;
  if (e.cell && s.rows) {
    const m = /^([A-Z]+)(\d+)$/.exec(e.cell);
    if (!m) return null;
    const row = Number(m[2]) - 1, col = [...m[1]].reduce((t, ch) => t * 26 + ch.charCodeAt(0) - 64, 0) - 1, cells = s.rows[row] ?? [];
    const label = fold(cells.filter((_, i) => i !== col).join(' ')).s;
    // the label of the row says what it is; the heading helps when the label is not enough
    const heading = s.rows[0]?.[col] ?? '', others = cells.filter((_, i) => i !== col);
    // a title above the table («Amounts in thousands of euros») stands alone in its row
    const titles = s.rows.slice(0, row).filter((r) => r.filter((c) => c.trim() !== '').length === 1).map((r) => r.join(' '));
    return {
      clause: label.trim() === '' ? fold(heading).s : label, sentence: fold([...cells, heading].join(' ')).s, text: cells[col] ?? '', thousands: [heading, ...others, ...titles].some((c) => saysThousands(c) || allInThousands(c)),
      currency: others.map((c) => (c.trim().length <= 4 ? currencyNamed(c) : null)).find((c) => c !== null) ?? currencyNamed(heading) ?? others.map(currencyNamed).find((c) => c !== null) ?? titles.map(currencyNamed).find((c) => c !== null) ?? null,
    };
  }
  const c = clauseAround(s.text, e.start, e.end), w = sentenceAround(s.text, e.start, e.end);
  const words = s.text.slice(c.start, e.start) + ' ' + s.text.slice(e.end, c.end), bare = (words.match(/\p{L}{2,}/gu) ?? []).length === 0;      // «Sales: 50,000»
  return { clause: fold(bare ? s.text.slice(w.start, w.end) : s.text.slice(c.start, c.end)).s, sentence: fold(s.text.slice(w.start, w.end)).s, text: s.text, thousands: allInThousands(s.text), currency: null };
}
