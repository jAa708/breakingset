// From the lines the model writes to the Draft of AI_SPEC.md. Code does everything that can be checked:
// each quote must be in the source, the number is read from the quote (the model never writes one), names must be in the source,
// two different figures for the same field are taken out and asked. Nothing here guesses.
import { readNumber, readNumbers, readMonths, detectLanguage, PERIODS, LENGTHS } from './numbers.js';
import { SECTORS, PROTECTIONS } from './prompt.js';

const MONEY = PERIODS, SHARE = [...PERIODS, 'percent'];
const SCALAR = { sales: MONEY, payroll: MONEY, rent: MONEY, other_fixed: MONEY, owner: MONEY, cash: ['money'], systems_share: ['percent'], premises_share: ['percent'] };
const GROUP = {
  customer: { list: 'customers', key: 'name', need: 'amount', f: { amount: SHARE, pays_in: LENGTHS } },
  small_customers: { one: 'small_customers', f: { amount: SHARE, pays_in: LENGTHS } },
  supplier: { list: 'suppliers', key: 'name', need: 'amount', f: { amount: SHARE, paid_in: LENGTHS, replace_in: LENGTHS, what: 'text', only_source: 'yesno' } },
  loan: { list: 'loans', key: 'name', need: 'payment', f: { payment: MONEY, months_left: LENGTHS, balance: ['money'] } },
  line: { one: 'line', f: { limit: ['money'], drawn: ['money'], rate: ['percent'] } },
  key_person: { one: 'key_person', key: 'role', f: { share: ['percent'], replace_in: LENGTHS } },
  channel: { list: 'channels', key: 'name', need: 'share', f: { share: ['percent'] } },
};
const squash = s => s.normalize('NFC').replace(/[\s\u00a0\u202f]+/g, ' ').replace(/[’‘`´]/g, "'").replace(/[“”«»]/g, '"').toLowerCase();

export function parseCsv(text) {                       // cells with their place; accepts comma, semicolon, tab or |
  const rows = []; if (!text || !text.trim()) return rows;
  const first = text.split('\n').find(l => l.trim()) || '', sep = ['\t', '|', ';', ','].map(c => [first.split(c).length, c]).sort((a, b) => b[0] - a[0])[0][1];
  let row = [], cell = '', q = false; const push = () => { row.push(cell.trim()); cell = ''; };
  for (let i = 0; i < text.length; i++) { const c = text[i]; if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; } else if (c === '"' && !cell.trim()) { q = true; cell = ''; } else if (c === sep) push(); else if (c === '\n') { push(); rows.push(row); row = []; } else if (c !== '\r') cell += c; }
  push(); rows.push(row); return rows.filter(r => r.some(Boolean));
}

// one text squashed (spaces, quotes, case) with a map back to the original places
function index(text) {
  let flat = ''; const at = []; let space = true;
  for (let i = 0; i < text.length; i++) { const c = text[i], s = squash(c); if (s === ' ') { if (space) continue; space = true; } else space = false; for (const x of s) { flat += x; at.push(i); } }
  return { flat, at, text };
}
const edge = (s, a, b) => !(/[\p{L}\p{M}\d]/u.test(s[a - 1] || ' ') && /[\p{L}\p{M}\d]/u.test(s[a])) && !(/[\p{L}\p{M}\d]/u.test(s[b] || ' ') && /[\p{L}\p{M}\d]/u.test(s[b - 1]));
function places(ix, quote) {
  const q = squash(quote).trim().replace(/^["'.,;:]+|["'.,;:]+$/g, ''); if (!q) return []; const r = [];
  for (let p = ix.flat.indexOf(q); p >= 0; p = ix.flat.indexOf(q, p + 1)) if (edge(ix.flat, p, p + q.length)) r.push([ix.at[p], (ix.at[p + q.length - 1] ?? ix.text.length - 1) + 1]);
  return r;
}
const ABBR = /(?:\b(?:mio|mrd|tsd|approx|aprox|env|ca|nr|no|sr|sra|dr|mr|mrs|ms|st|ste|av|z\.b|bzw|inkl|excl|p\.ej|etc|vs|rs|no)|\b\p{L})\.$/iu;
export function sentenceAround(text, a, b) {           // the sentence that holds [a, b)
  let s = a, e = b;
  while (s > 0) { const p = text[s - 1]; if (p === '\n') break; if (/\s/.test(p) && /[.!?।؟]["»”)]?$/.test(text.slice(Math.max(0, s - 3), s - 1)) && !ABBR.test(text.slice(Math.max(0, s - 8), s - 1)) && !/^\p{Ll}/u.test(text.slice(s, s + 1))) break; s--; }
  while (e < text.length) { const c = text[e]; if (c === '\n') break; if (/[!?।؟]/.test(c)) { e++; break; } if (c === '.' && /^\.["»”)]?(?:\s+(?!\p{Ll})|$)/u.test(text.slice(e, e + 6)) && !ABBR.test(text.slice(Math.max(0, e - 7), e + 1))) { e++; break; } e++; }
  while (/\s/.test(text[s])) s++; while (/\s/.test(text[e - 1])) e--; return [s, e];
}

// «is it the only source?» has no figure to check, so code looks for the sentence that says it, near the name of the supplier
const ONLY = { true: /nobody else|no one else|only (?:one|source|supplier|place|they|from)|nowhere else|sole |exclusiv|impossible to (?:get|find)|nadie m[aá]s|[uú]nic[oa]|no hay otr|solo (?:ell|él|se)|mais ningu[eé]m|s[oó] (?:el[ea]|a|o|lá)|não há outr|em mais lado nenhum|personne d.autre|seule?s? |pas d.autre|nulle part|niemand sonst|einzige|nur (?:bei|von|er|sie|die|der)|nirgend|कोई और|और कोई|सिर्फ|केवल|इकलौत|एकमात्र|कहीं और|koi aur|aur koi|sirf|akela|kahin aur|\bonly\b/i,
  false: /another|second|others?\b|elsewhere|alternativ|somewhere else|otr[oa]s?\b|segund|outr[oa]s?\b|noutr|autres?\b|ailleurs|deuxi[eè]me|ander(?:e|er|en|swo)|zweite|woanders|दूसर|और भी|और जगह|कहीं और|do+sr|dusr|aur bhi|kahin aur|aur jagah/i };
// things, jobs and ways of selling are named without the article: «les pots» -> «pots». Names of companies keep it.
const ARTICLE = { en: /^(?:the|a|an|our|my)\s+/i, es: /^(?:el|la|los|las|un|una|nuestr[oa]s?)\s+/i, pt: /^(?:o|a|os|as|um|uma|noss[oa]s?)\s+/i, fr: /^(?:(?:les?|la|une?|des|du|notre|nos)\s+|l['’]\s*)/i, de: /^(?:der|die|das|den|dem|eine?[nmr]?|unsere?[nmr]?)\s+/i, hg: /^(?:hamar[aie]|humar[aie]|the)\s+/i, hi: /^हमार[ाीे]\s+/ };
export const bare = (t, lang) => { const b = t.replace(ARTICLE[lang] || ARTICLE.en, ''); return b.length > 2 ? b : t; };

// a protection is only taken if the sentence quoted talks about one: a literal quote about something else proves nothing
const COVER = 'insur|assur|polic|p[oó]li[zc]a|ap[oó]lice|segur|versicher|cover|contrat|बीमा|be+ma|bima';
const PROTECTS = { credit_insurance: new RegExp(COVER, 'i'), business_interruption: new RegExp(COVER, 'i'), cyber_cover: new RegExp(COVER + '|back-?ups?|copias?|c[oó]pias?|sauvegard|sicherung|बैकअप|cyber|cib|साइबर', 'i'),
  price_contracts: /contra[ct]t?|vertrag|vertr[äa]g|fix|fij|fech|amarr|bloqu|करार|तय|rate/i, cross_training: /train|deputy|step in|entren|prepar|suplent|reemplaz|trein|substitu|form[ée]|relais|angelernt|eingearbeitet|vertret|सिखा|संभाल|तैयार|backup|banda/i,
  spare_equipment: /spare|maintenance|second machine|repuesto|mantenim|reserva|manuten|suplente|entretien|secours|rechange|ersatz|wartung|reserve|रखरखाव|अतिरिक्त/i };
function onlySaid(words, names, yes) {
  const S = []; for (let a = 0; a < words.length;) { const [x, y] = sentenceAround(words, a, Math.min(words.length, a + 1)); if (y > x) S.push([x, y]); a = Math.max(y, a) + 1; }
  const at = names.length ? names.map(n => S.findIndex(([x, y]) => n[0] >= x && n[0] < y)) : [0]; const order = S.map((_, i) => [Math.min(...at.map(k => i >= k ? i - k : 1.5 * (k - i))), i]).sort((p, q) => p[0] - q[0]);
  for (const [d, i] of order) if (d <= 4 && ONLY[yes].test(words.slice(...S[i]))) return words.slice(...S[i]); return null;
}

// Other models know the fields but not the exact layout: bold marks, the figure where the unit goes, «(not stated)». That is forgiven, for every model
// alike, because it says nothing about reading. What is never forgiven is a quote or a name that is not in the text. strict = the layout as asked.
const NOTHING = /^(?:[-—–]+|n\/?a|none|null|[-—–]*\s*\(?(?:not (?:stated|said|given|mentioned|specified|named|known|available|applicable|written)|none (?:named|stated|given|mentioned)|name not (?:stated|given|mentioned)|unknown|nothing said)\b[^)]*\)?)$/i, UNITS = [...PERIODS, ...LENGTHS, 'percent', 'money', 'times'];
const asUnit = u => { u = (u || '').toLowerCase().replace(/^(?:per|a|an)\s+/, '').trim(); const m = { daily: 'day', weekly: 'week', monthly: 'month', quarterly: 'quarter', yearly: 'year', annual: 'year', annually: 'year', '%': 'percent' }[u] || u; return UNITS.includes(m) ? m : null; };
// «- sales: period: month, quote: "90,000"» is the same line written with colons
const FIELD = new Set(['sector', 'currency', 'best_months', 'worst_months', 'protection', ...Object.keys(SCALAR), ...Object.keys(GROUP), ...Object.values(GROUP).flatMap(g => Object.keys(g.f))]);
function colons(l) {
  const m = l.match(/^([-*•]\s+)?([a-z_ ]+?)\s*:\s*(.*)$/i), k = m && m[2].toLowerCase().trim().replace(/\s+/g, '_'); if (!m || !FIELD.has(k)) return l;
  const v = m[3].split(/,?\s*\b(?:period|unit|quote|month numbers|months?|name|role|what is bought|yes or no)\s*:\s*/i).map(x => x.trim()).filter(Boolean);
  const sub = m[1] && !(k in SCALAR) && !(k in GROUP) && !['sector', 'currency', 'best_months', 'worst_months', 'protection'].includes(k); return (sub ? '- ' : '') + [k, ...v].join(' | ');
}
export function parseLines(output, strict = false) {
  if (!strict) output = output.replace(/\*\*|`/g, '').replace(/^#+\s*/gm, '');
  const items = []; let group = null;
  for (const raw of output.replace(/<think>[\s\S]*?<\/think>/g, '').split('\n')) {
    let l = raw.trim(); if (!strict && !l.includes('|')) l = colons(l); if (!l || /^(end|```.*)$/i.test(l)) continue;
    const p = l.replace(/^[-*•]\s+/, '').split('|').map(x => x.trim()); let k = p[0].toLowerCase().replace(/\s+/g, '_').replace(/:$/, '');
    const sub = /^[-*•]\s/.test(l);
    if (!strict && sub && k === 'share' && (group?.kind === 'customer' || group?.kind === 'supplier' || group?.kind === 'small_customers')) k = 'amount';
    if (!strict && p.length > 1 && p.slice(1).every(x => NOTHING.test(x)) && !(k === 'loan' && p[1] === '-')) { if (k in GROUP && !sub) group = null; continue; }   // «rent | (not stated)» says nothing
    if (!strict && p.length > 3) { const i = p.findIndex((x, j) => j > 0 && asUnit(x)); if (i > 1) p.splice(1, i - 1); }                                              // «amount | 150m shillings | month | quote»
    if (!sub && k in GROUP) { group = { kind: k, name: p[1] || '', sub: [] }; items.push(group); continue; }
    if (group && k in GROUP[group.kind].f && (sub || !(k in SCALAR))) { group.sub.push({ field: k, unit: p[1] || '', quote: p.slice(2).join(' | ') }); continue; }
    if (k in SCALAR || ['sector', 'currency', 'best_months', 'worst_months', 'protection'].includes(k)) { items.push({ kind: k, unit: p[1] || '', quote: p.slice(2).join(' | ') }); group = null; }
    else items.push({ kind: '?', raw: l });
  }
  return items;
}

export function toDraft(output, source, { wide = true, strict = false } = {}) {
  const words = source.words || '', cells = parseCsv(source.table).flatMap((r, i) => r.map((c, j) => ({ c, i, j }))).filter(x => x.c), W = index(words), C = cells.map(x => ({ ...x, ix: index(x.c) }));
  const lang = detectLanguage(words + ' ' + cells.map(x => x.c).join(' ')), rejected = [], conflicts = [], origin = {}, mentioned = [];
  const no = (field, why, quote) => { rejected.push({ field, why, quote }); return null; };
  const inSource = s => places(W, s).length > 0 || C.some(x => places(x.ix, s).length);
  const num = (field, units, it, near) => {
    let quote = (it.quote || '').replace(/^["'«“]+|["'»”]+$/g, ''); let unit = (it.unit || '').toLowerCase().trim();
    if (unit.endsWith('s') && !units.includes(unit) && units.includes(unit.slice(0, -1))) unit = unit.slice(0, -1); if (!units.includes(unit) && units.includes(unit + 's')) unit += 's';
    let q0 = quote;
    if (!units.includes(unit)) {
      const u = strict ? null : asUnit(unit);
      if (u && units.includes(u)) unit = u; else if (units.length === 1) unit = units[0];
      else if (!strict && q0) {                             // no unit given: the words of the quote say it
        const n = readNumbers(q0, lang).filter(x => !x.weak || x.percent || x.time), g = units === LENGTHS ? n.find(x => x.time && x.time !== 'quarter') : n.find(x => x.percent && units.includes('percent')) || n.find(x => x.time && !x.percent);
        if (!g) return no(field, 'unit not understood: ' + it.unit, quote); unit = units === LENGTHS ? g.time + 's' : g.percent ? 'percent' : g.time;
      } else return no(field, 'unit not understood: ' + it.unit, quote);
    }
    if (!quote) return no(field, 'no quote');
    if (!strict && !places(W, quote).length && !C.some(x => places(x.ix, quote).length)) {   // a whole row of the table quoted: the cell with the figure
      const parts = quote.split(/[,;|\t]/).map(x => squash(x).trim()).filter(Boolean), row = parts.length > 1 && [...new Set(C.map(x => x.i))].find(i => parts.every(t => C.some(x => x.i === i && squash(x.c).includes(t))));
      if (row !== false && row !== undefined) { const c = C.find(x => x.i === row && x.j > 0 && readNumber(x.c, unit, lang)); if (c) it = { ...it, quote: c.c }; }
    }
    quote = (it.quote || '').replace(/^["'«“]+|["'»”]+$/g, '');
    const here = places(W, quote), cell = C.find(x => squash(x.c) === squash(quote)) || (!here.length && C.find(x => places(x.ix, quote).length));
    if (!here.length && !cell) return no(field, 'the quote is not in the text', quote);
    const n = readNumber(quote, unit, lang) || (cell && !here.length ? readNumber(cell.c, unit, lang) : null);
    if (!n) return no(field, 'no number can be read in the quote', quote);
    if (units === LENGTHS && !['days', 'months'].includes(n.unit)) return no(field, 'length not understood', quote);
    if (!units.includes(n.unit) && !(units === LENGTHS)) n.unit = unit;
    let shown = quote, place;
    if (here.length && !(cell && squash(cell.c) === squash(quote) && !near)) {
      const mid = near?.length ? near[0][0] : 0, best = [...here].sort((a, b) => Math.min(...(near?.length ? near : [[0]]).map(x => Math.abs(x[0] - a[0]))) - Math.min(...(near?.length ? near : [[0]]).map(x => Math.abs(x[0] - b[0]))))[0]; void mid;
      const [a, b] = wide ? sentenceAround(words, ...best) : best; shown = words.slice(a, b); place = { in: 'words', start: best[0], end: best[1] };
    } else { shown = cell.c; place = { in: 'table', row: cell.i, column: cell.j }; }
    origin[field] = { exact: quote, ...place };
    return { v: n.v, unit: n.unit, quote: shown };
  };
  const same = (a, b) => a && b && a.unit === b.unit && Math.abs(a.v - b.v) <= 1e-9 * Math.max(1, Math.abs(a.v));
  const put = (obj, key, val, path) => { if (!val) return; if (obj[key] === undefined && !conflicts.some(c => c.field === path)) obj[key] = val; else if (!same(obj[key], val)) { const c = conflicts.find(c => c.field === path); if (c) c.options.push(val); else { conflicts.push({ field: path, options: [obj[key], val] }); delete obj[key]; } } };
  const d = { customers: [], suppliers: [], loans: [], channels: [], existing_protections: [] };
  for (const it of parseLines(output, strict)) {
    if (it.kind === '?') { rejected.push({ field: '?', why: 'line not understood', quote: it.raw }); continue; }
    if (it.kind === 'sector') { const s = it.unit.toLowerCase(); if (SECTORS.includes(s)) d.sector ??= s; else no('sector', 'not in the list', it.unit); continue; }
    if (it.kind === 'currency') { const c = it.unit.toUpperCase().slice(0, 3); if (/^[A-Z]{3}$/.test(c) && new RegExp(`(?<![A-Za-z])${c}(?![A-Za-z])`).test(words + ' ' + (source.table || ''))) d.currency ??= c; else no('currency', 'the code is not written in the text', it.unit); continue; }
    if (it.kind === 'best_months' || it.kind === 'worst_months') {
      if (!it.quote || !inSource(it.quote)) { no(it.kind, 'the quote is not in the text', it.quote); continue; }
      const read = readMonths(it.quote), said = [...new Set((it.unit.match(/\d+/g) || []).map(Number).filter(m => m >= 1 && m <= 12))].sort((a, b) => a - b), m = read.length ? read : said;
      if (m.length) d[it.kind] ??= m; continue;
    }
    if (it.kind === 'protection') { const id = it.unit.toLowerCase(); if (!PROTECTIONS.includes(id)) no('protection', 'not in the list', it.unit); else if (!it.quote || !inSource(it.quote)) no('protection', 'the quote is not in the text', it.quote); else if (!d.existing_protections.some(p => p.id === id)) { const p = places(W, it.quote)[0], q = p ? words.slice(...sentenceAround(words, ...p)) : it.quote; if (!PROTECTS[id].test(q)) no('protection', 'the sentence does not speak of it', it.quote); else d.existing_protections.push({ id, quote: wide ? q : it.quote }); } continue; }
    if (it.kind in SCALAR) { put(d, it.kind, num(it.kind, SCALAR[it.kind], it), it.kind); continue; }
    const g = GROUP[it.kind], row = {}; let name = it.name.replace(/^["'«“]+|["'»”]+$/g, ''); if (!strict && name && !inSource(name) && / \(/.test(name)) name = name.replace(/ \(.*$/, ''); let path = g.one || g.list, near = null;
    if (g.key) {
      if (it.kind === 'loan' && (!name || name === '-')) path += '/-';
      else if (!name || !inSource(name)) { no(path, 'the name is not in the text', name); continue; }
      else { row[g.key] = it.kind === 'channel' || it.kind === 'key_person' ? bare(name, lang) : name; near = places(W, name); path += g.list ? '/' + name : ''; }
    }
    for (const s of it.sub) {
      const kind = g.f[s.field], p = path + '/' + s.field;
      if (kind === 'text') { if (!strict) s.unit = s.unit.replace(/^["'«“]+|["'»”]+$/g, ''); if (s.unit && inSource(s.unit)) row[s.field] ??= bare(s.unit, lang); else no(p, 'not in the text', s.unit); }
      else if (kind === 'yesno') { if (/^(yes|no)$/i.test(s.unit)) { const y = /^yes$/i.test(s.unit), q = onlySaid(words, near || [], y); if (q) origin[p] = { exact: q, in: 'words' }; row[s.field] ??= y; } else no(p, 'neither yes nor no', s.unit); }
      else put(row, s.field, num(p, kind, s, near), p);
    }
    if (g.need && !row[g.need]) { mentioned.push({ kind: it.kind, name, lacks: g.need, ...row }); continue; }                // named without the figure that lets us use it: worth a question
    if (g.one) { if (Object.keys(row).length > 0) d[g.one] ??= row; }
    else { const old = row[g.key] !== undefined && d[g.list].find(x => squash(x[g.key] || '') === squash(row[g.key])); if (old) { for (const k in row) if (k !== g.key) { if (typeof row[k] === 'object') put(old, k, row[k], path + '/' + k); else old[k] ??= row[k]; } } else d[g.list].push(row); }
  }
  return { draft: d, rejected, conflicts, mentioned, origin, language: lang };
}
