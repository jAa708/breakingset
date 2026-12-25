// What goes after the small reader and before the person: afterReading(read, words) → { read, sides, left, language }, and place(read, left, choices).
// Nothing here reads a new figure as a fact. Three things are done to what the model wrote: a name is cut before its verb, «cash» is 0 days, and a line whose own words say that somebody
// buys or sells is put where the page asks about it (the model files some customers as sales channels, as wages or as loans). Everything else is said beside the choice, or left for the person.
import { detectLanguage, readNumbers } from './numbers.js';
import { bare } from './draft.js';
import { AND, THIS, familyOf, flat, placesOf, sentence, sideOf, signsIn, signsWithName } from './signs.js';
import { periodOf } from './period.js';
import { PLACES } from './texts.js';

// ---------- names ----------------------------------------------------------------------------------------------------------------------------------------
// Words that are never part of a name when they are written in small letters: the name ends before them.
const VERB = {
  es: 'me|nos|le|les|se|que|quien|cuyo|cuya|paga|pagan|compra|compran|vende|venden|debe|deben|encarga|encargan|contrata|es|son|tiene|trae|traen|gira|abona|liquida|surte|representa|supone',
  en: 'buys?|pays?|orders?|takes?|owes?|sells?|supplies(?= (?:us|me|our|the|it|all)\\b)|sends|gives|brings|is|are|who|which|that|has|runs|places|placed|makes|accounts|represents|settles?|rents|charges|delivers',
  pt: 'me|nos|lhes?|que|quem|paga|pagam|compra|compram|vende|vendem|deve|devem|encomenda|são|é|representa|fornece', fr: "nous|me|m'|qui|achète|achètent|paie|paient|paye|payent|commande|vend|vendent|livre|livrent|est|sont|doit|règle|représente",
  de: 'kauft|kaufen|zahlt|zahlen|bezahlt|bezahlen|liefert|liefern|verkauft|schuldet|ist|sind|macht|bringt|nimmt|uns|bestellt|bestellen', hg: 'hamse|humse|hamein|humein|mujhse|mujhe|se|ko|hai|hain|jo|woh|kharid\\p{L}*|khareed\\p{L}*|leta|lete|deta|dete', hi: 'से|को|हमसे|हमें|है|हैं|जो|वह|वे|लेता|लेते|देता|देते' };
const REST = { es: 'y (?:todo )?lo demás|y demás|y otras cosas', en: 'and (?:all )?the rest|and so on|and the like', pt: 'e o resto|e tudo o resto', fr: 'et le reste|et tout le reste', de: 'und der rest|und so weiter', hg: 'aur baaki sab|vagairah|wagairah', hi: 'वगैरह|और बाकी' };
const ARTICLE = { es: 'el|la|los|las|un|una|unos|unas', en: 'the|a|an|one', pt: 'o|a|os|as|um|uma', fr: 'les?|la|une?|des', de: 'der|die|das|den|dem|eine?[nmr]?', hg: 'ek|the', hi: 'एक' };
// «Holanda» in «un importador de Holanda»: the name is what stands before the place
const HOUSE = 'importador\\w*|exportador\\w*|cooperativ\\w*|mayorista|minorista|boutique|tienda|cadena|grupo|hotel|empresa|distribuidor\\w*|fabrica|compania|banco|molino|wholesaler|retailer|importer|distributor|chain|group|company|factory|shop|store|mill|co-?op\\w*|grossiste|importateur|chaine|groupe|entreprise|magasin|usine|grosshandler|importeur|kette|gruppe|firma|laden|atacadista|grossista|rede|loja';

export function cutName(name, lang) {
  let n = name.replace(/^[^:]{2,18}:\s+(?=\p{Lu})/u, '').trim();                            // «Sugar: Central Mill»
  const at = n.search(new RegExp(`(?<=[\\p{L}\\p{M}\\d.)&"”»]\\s+)(?:${VERB[lang] ?? VERB.en})(?![\\p{L}\\p{M}])`, 'u')); if (at > 2) n = n.slice(0, at).trim();
  n = n.replace(new RegExp(`[\\s,]+(?:${REST[lang] ?? REST.en})$`, 'iu'), '').replace(/[\s,;:.]+$/, '').trim();
  const own = bare(n, lang); if (/^\p{Ll}/u.test(own) || /^[\u0900-\u097f]/.test(own)) n = own;           // «The university», and never «The Weathered Lantern»
  return n.replace(/[^\p{L}\p{M}\d]/gu, '').length > 1 ? n : name;
}
function whole(name, words, at, lang) {                                                                 // more of the name, when what the model took is its last word
  const folded = flat(words), spot = placesOf(folded, name).sort((a, b) => Math.abs(a[0] - at) - Math.abs(b[0] - at))[0]; if (!spot) return name;
  const small = /^\p{Ll}/u.test(name), m = new RegExp(`(?<![\\p{L}\\p{M}])((?:${HOUSE})(?:\\s+(?!(?:${ARTICLE[lang] ?? ARTICLE.en})\\s)\\p{L}+){0,2}?\\s+${small ? '' : "(?:de|del|do|da|du|of|in|en|from|aus|von|d')\\s*"})$`, 'u').exec(folded.slice(Math.max(0, spot[0] - 60), spot[0]));
  return m ? words.slice(spot[0] - m[1].length, spot[1]) : name;
}
/** Who the sentence speaks of, by its first words: «Un ayuntamiento» in «Un ayuntamiento se lleva el 45%». */
function subject(text, lang) {
  const m = new RegExp(`^(.{2,60}?)\\s+(?:${VERB[lang] ?? VERB.en})(?![\\p{L}\\p{M}])`, 'u').exec(text), n = m?.[1].trim(); if (!n || /[\d,;:%]/.test(n) || n.split(/\s+/).length > 6 || !new RegExp(`^(?:${ARTICLE[lang] ?? ARTICLE.en}|dos|tres|two|three|dois|duas|deux|trois|zwei|drei)\\s|\\s\\p{Lu}`, 'iu').test(n)) return '';
  if (word(familyOf(lang).map(l => OTHERS[l]).join('|')).test(flat(n))) return '';
  return /^(?:me|nos|le|les|y|and|et|e|und|aur|pero|but|(?:mi|mis|nuestr[oa]s?|my|our|meu|minha|noss[oa]|mon|ma|notre|mein|meine|unser|unsere|hamar[aei]|humar[aei])\s.*)$/iu.test(n) ? '' : cutName(n.replace(lang === 'es' ? /^al?\s+/iu : /^$/, ''), lang);
}
/** Who comes after the verb: «las telas nos las trae Textiles Abad», «los frascos me cuestan 300 al mes en Vidrios Luna», «mi proveedor es Ruedas Norte». */
function behind(text, sign, lang) {
  if (lang !== 'es' && lang !== 'pt') return '';
  const said = text.slice(sign.start, sign.end), rest = text.slice(sign.end), name = `(?:(?:${ARTICLE[lang]})\\s+)?(\\p{L}[\\p{L}\\p{M}&'’.-]*(?:\\s+(?!(?:${VERB[lang]}|y|e|a|por|en)(?![\\p{L}\\p{M}]))\\p{L}[\\p{L}\\p{M}&'’.-]*){0,4})`;
  const m = /(?<!\p{L})(?:me|nos)\s+(?:lo|la|los|las)\s/iu.test(said) ? new RegExp(`^\\s+${name}`, 'u').exec(rest) : /cuesta|custa/i.test(said) ? new RegExp(`(?<!\\p{L})(?:en|con|em|com|na|no)\\s+${name}(?=\\s*[,.;]|\\s*$)`, 'u').exec(rest) : null;
  return m && !/^(?:al?|por|cada|en|de)$/iu.test(m[1]) ? cutName(m[1], lang) : '';
}

// ---------- 0 days -----------------------------------------------------------------------------------------------------------------------------------------
const NOW = {
  es: 'al contado|de contado|en el acto|en efectivo|al instante|contra entrega|por adelantado|(?:el )?mismo dia|al recibir|(?:en|al) (?:el )?momento|cash', en: 'cash(?! (?:in|flow|at|on hand|reserve|left))(?: on delivery)?|on the spot|on delivery|up ?front|in advance|straight away|immediately|at once|there and then|then and there|(?:the )?same day|on receipt|right away',
  pt: 'a vista|na hora|na entrega|em dinheiro|adiantado|(?:no )?mesmo dia|a pronto|a contado', fr: "comptant|en especes|a la livraison|tout de suite|d'avance|(?:le )?jour meme|immediatement|cash", de: 'bar|sofort|vorkasse|bei lieferung|im voraus|am selben tag', hg: 'nakad|nagad|cash|turant|usi waqt|usi din|haath ke haath', hi: 'नकद|नगद|तुरंत|हाथों ?हाथ|उसी समय|उसी दिन|कैश' };
const OTHERS = {
  es: 'los demas|lo demas|el resto|los otros|todo el mundo|todos|cada cliente|gente|mostrador|(?:los|mis) clientes|publico|particulares', en: 'everyone(?: else)?|everybody(?: else)?|the rest|the others|all (?:our |my )?customers|walk-?ins?|the public|people', pt: 'os outros|o resto|os demais|todos|toda a gente|todo (?:o )?mundo|balcao|os clientes|particulares',
  fr: 'les autres|le reste|tout le monde|tous|les particuliers|les clients|comptoir', de: 'die anderen|der rest|alle|jeder|laufkundschaft|die kunden|die ubrigen', hg: 'ba+ki|sab|sabhi|dusre', hi: 'बाकी|बाक़ी|सब|सभी|दूसरे' };
/** Money that is there, and not a way to pay: «tenemos 6.000 en efectivo». */
const HOLDS = /(?<!\p{L})(?:tengo|tenemos|hay|quedan?|disponemos|we have|i have|we hold|we keep|there is|tenho|temos|ha|j'ai|nous avons|on a|wir haben|ich habe|hamare paas|mere paas|bank|banco|banque|caja|caixa|caisse|kasse)(?!\p{L})/u;
const tidy = s => s.replace(/[\s,;:.]+$/, '').trim();
const word = s => new RegExp(`(?<![\\p{L}\\p{M}])(?:${s})(?![\\p{L}\\p{M}])`, 'gu');

// ---------- figures ----------------------------------------------------------------------------------------------------------------------------------------
/** Places where one sells, by their name: these are channels without asking. The others can be a customer that the model put there. */
const PLATFORM = /(?<!\p{L})(?:web\w*|online|internet|app|apps|social media|redes sociai?s?|redes sociales|reseaux sociaux|soziale\w* \w+|bazaar|mandi|mercados?|mercadillos?|marche|wochenmarkt\w*|fairs?|messen?|वेबसाइट|ऐप|ऑनलाइन|मंडी|बाज़ार|site|sitio|pagina|plata?forma\w*|platform\w*|marketplace|tele(?:fono|phone|fone|fon)|phone|whatsapp|instagram|facebook|tiktok|google|amazon|ebay|etsy|shopify|mercado ?li[bv]re|glovo|uber ?eats|uber|rappi|deliveroo|doordash|just ?eat|lieferando|swiggy|zomato|flipkart|meesho|ifood|booking(?:\.com)?|airbnb|expedia|otto|zalando|cdiscount|olx|tripadvisor|mostrador|counter|balcao|comptoir|theke|market stall|feria|markets?|marktstand|en ligne|onlineshop|catalog\w*|delivery|domicilios?|walk-?ins?|tienda fisica|local|storefront|distributors?|agents?|agencias?)(?!\p{L})/u;
const LOAN = /(?<!\p{L})(?:loans?|prestamos?|creditos?|cuotas?|deudas?|hipoteca|emprestimos?|emprunts?|prets?|credits?|kredite?|darlehen|raten?|mortgage|karz|karza|emi|लोन|कर्ज़?|ऋण)(?!\p{L})/u;
const OWN = {
  payroll: /nomina|planilla|people|gente|pessoa|personne|leute|\bpay\b|sueldo|salari|emplead|personal|wage|salar|staff|payroll|crew|folha|ordenado|funcionari|salair|equip|lohn|gehalt|mitarbeiter|tankhwa|वेतन|तनख/, rent: /arrend|premises|local\b|alquil|arriend|\brent|lease|leasing|alugu|\brenda|loyer|\bbail\b|miete|pacht|kiraya|किराया/, owner: /para mim|pour moi|fur mich|\btiro|\bsaco|retir|to live|vivir|viver|vivre|leben|\bi take|draw|\bje me|\bich\b|dueno|para mi|owner|myself|for me|socio|dono|patron|gerant|inhaber|malik|मालिक/,
  cash: /\bcaja|banco|ahorr|cuenta|\bbank|saving|account|caixa|conta\b|banque|tresor|caisse|konto|kasse|khat|खात|बैंक/, other_fixed: /luz|agua|telefono|seguro|electric|power|water|phone|insur|bills?\b|software|gastos|overhead|agua|energia|charges|strom|bijli|बिजली/, sales: /venta|vend|factur|ingres|\bsell|\bsold|sales|turnover|revenue|takings|receita|fatur|vente|chiffre|umsatz|verkauf|bikri|बिक्री|\bentran?\b/ };
const COIN = 'euros?|eur|usd|dolares|dollars?|pesos?|cop|mxn|soles|reais|real|pounds?|gbp|francs?|chf|francos?|franken|rupees?|rupaye|rupaiye|rs|inr|kes|naira|libras?|रुपय[ेा]|रुपए|रुपये';
const PLAIN = `a|al|de|del|en|y|e|por|para|con|cada|the|per|every|in|on|at|and|for|from|of|to|an|due|left|owed|back|or|ao|em|com|do|da|no|na|par|pour|dans|et|au|du|le|chaque|pro|im|am|und|fur|je|jeden|pendientes?|diarios?|monthly|weekly|yearly|mensual\\w*|se|me|nos|le|har|mahin\\w*|mein|ka|ki|ke|को|में|का|की|के|हर|से|प्रति|million\\w*|millon\\w*|milh\\w*|mil|thousand|lakhs?|crores?|${COIN}`;
const MONTHS = 'ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic|jan|apr|aug|dec|avr|juin|juil|aou|okt|dez|mai|fev|abril|set|out';

/** «En agosto vendo el doble»: said, and there is no field for it. It is shown, with nothing to choose. */
const TIMES = 'el doble|el triple|double|twice|triple|three times|o dobro|o triplo|le double|deux fois plus|das doppelte|doppelt|dugn[aei]|do guna|दोगुन[ाीे]|दुगन[ाीे]';
/** What kind of figure it is, by the words beside it: a part, a time, money, or things that are counted. */
function kindOf(n, folded) {
  if (n.percent) return 'share';
  const tail = folded.slice(n.end, n.end + 40); if (/^\s+(?:of us|de nosotros|de nos|d'entre nous|von uns)(?!\p{L})/u.test(tail)) return 'count';
  if (n.time && /^[\s-]*$/.test(folded.slice(n.end, n.end + (n.timeAt ?? 0))) && n.v <= 400 && !/^[\s-]*(?:diari|mensual|semanal|anual|monthly|weekly|yearly|daily)/.test(tail)) return 'span';
  if (n.time && n.timeAt === 0 && !/\d/.test(n.text)) return 'span';
  return new RegExp(`^\\s+(?!(?:${PLAIN})(?!\\p{L}))\\p{L}{3,}`, 'u').test(tail) && n.v < 5000 && !/[€$£₹]\s*$/.test(folded.slice(Math.max(0, n.start - 3), n.start)) ? 'count' : 'money';
}
/** A figure of the text that is not a fact of the company: a small thing counted in words («two pubs»), a year, a day of the month. */
function idle(n, folded) {
  if (n.percent || n.time && n.time !== 'year') return false;
  if (!/\d/.test(n.text)) return n.v < 13 && !n.time;
  if (/^(?:19|20)\d\d$/.test(n.text.trim()) && !n.time && !new RegExp(`^\\s*(?:${COIN})`, 'u').test(folded.slice(n.end))) return true;
  return n.v <= 31 && new RegExp(`^\\s*(?:de |st |nd |rd |th |\\. ?)?(?:${MONTHS})\\p{L}*`, 'u').test(folded.slice(n.end)) && !n.time;
}
const asNum = (item, unit) => {
  if (item.kind === 'share') return { v: item.v, unit: 'percent', quote: item.sentence };
  if (item.kind === 'span') return item.time === 'week' ? { v: item.v * 7, unit: 'days', quote: item.sentence } : item.time === 'year' ? { v: item.v * 12, unit: 'months', quote: item.sentence } : { v: item.v, unit: item.time === 'month' ? 'months' : 'days', quote: item.sentence };
  const period = unit === 'money' ? 'money' : item.period;
  if (period === 'fortnight') return { v: item.v * item.fortnights / 12, unit: 'month', quote: item.sentence };
  return { v: item.v, unit: period ?? 'month', quote: item.sentence };                    // null: the page has asked before; if it did not, `assumed` below makes the interview ask
};
const proof = item => ({ source: 'words', start: item.start, end: item.end, number: item.figure, quote: item.sentence, how: /\d/.test(item.figure) ? 'digits' : item.kind === 'share' ? 'fraction' : 'words', period: item.kind === 'share' || item.kind === 'span' ? 'none' : item.period ? 'said' : 'assumed' });

// ---------- the step ---------------------------------------------------------------------------------------------------------------------------------------
/** read: what ai.read() gave for one text; words: that text. The ids of `sides` are the paths of the draft that is given back: 'customers.0', 'suppliers.1'. */
export function afterReading(read, words) {
  const draft = structuredClone(read.draft), lang = detectLanguage(words), folded = flat(words), evidence = {}, sides = {}, moved = [], inWords = e => e && !e.cell && e.end > e.start && (e.source === 'words' || !e.source), near = (path, back = 0) => { const e = read.evidence[path]; return inWords(e) ? e.start : back; };
  for (const list of ['customers', 'suppliers', 'channels', 'loans']) draft[list] ??= [];

  // names: cut before the verb, whole, and taken from the sentence of its own figure
  const rename = (row, list, i, key) => {
    if (!row.name) return; const at = near(`${list}.${i}.${key}`, -1), was = row.name; let n = cutName(was, lang);
    if (at >= 0) { const [a, b] = sentence(words, at, at + 1), here = placesOf(folded.slice(a, b), n).length > 0; if (!here && /^\p{L}+[oa](?:mos)?\s/u.test(flat(n)) && placesOf(folded, n)[0]?.[0] === 0) n = subject(words.slice(a, b), lang) || n; else n = whole(n, words, at, lang); }
    row.name = cutName(n, lang);
  };
  for (const [list, key] of [['customers', 'amount'], ['suppliers', 'amount'], ['channels', 'share'], ['loans', 'payment']]) draft[list].forEach((x, i) => rename(x, list, i, key));
  const names = [...new Set([...draft.customers, ...draft.suppliers, ...draft.channels, ...draft.loans].map(x => x.name).filter(Boolean))], said = name => sideOf(words, name, names, lang);

  // the lists again, each row where its own words put it: a channel or a loan that buys or sells goes to who buys and who sells
  const rows = [], copy = (from, to) => { for (const [k, e] of Object.entries(read.evidence)) if (k.startsWith(`${from}.`)) evidence[to + k.slice(from.length)] = e; };
  for (const [k, e] of Object.entries(read.evidence)) if (!/^(?:customers|suppliers|channels|loans)\./.test(k)) evidence[k] = e;
  for (const list of ['customers', 'suppliers']) draft[list].forEach((x, i) => rows.push({ to: list, from: `${list}.${i}`, x, s: said(x.name), model: list === 'customers' ? 'buys' : 'sells' }));
  draft.channels.forEach((x, i) => { const s = said(x.name), { share, ...rest } = x; if (s.said && !PLATFORM.test(flat(x.name))) rows.push({ to: s.said === 'buys' ? 'customers' : 'suppliers', from: `channels.${i}`, x: { ...rest, amount: share }, s, model: null, key: ['share', 'amount'] }); else rows.push({ to: 'channels', from: `channels.${i}`, x }); });
  draft.loans.forEach((x, i) => { const s = x.name ? said(x.name) : null; rows.push({ to: 'loans', from: `loans.${i}`, x, s: s?.said && !LOAN.test(s.scope.map(p => folded.slice(...p)).join(' ')) ? s : null, model: 'loan' }); });
  for (const list of ['customers', 'suppliers', 'channels', 'loans']) draft[list] = [];
  for (const r of rows) {
    const id = `${r.to}.${draft[r.to].length}`; draft[r.to].push(r.x); r.id = id; copy(r.from, id);
    if (r.key && evidence[`${id}.${r.key[0]}`]) { evidence[`${id}.${r.key[1]}`] = evidence[`${id}.${r.key[0]}`]; delete evidence[`${id}.${r.key[0]}`]; }
    if (r.s) { sides[id] = { said: r.s.said, words: r.s.words && tidy(r.s.words), agrees: r.s.said !== null && r.s.said === r.model, ...(r.model ? {} : { channel: true }) }; if (!r.model) moved.push({ id, from: r.from }); }
  }
  const parties = rows.filter(r => r.s && r.to !== 'loans'), talked = (read.mentioned ?? []).filter(m => m.kind === 'customer' || m.kind === 'supplier').map(m => cutName(m.name, lang)).filter(n => n && !/\d/.test(n) && !names.includes(n) && placesOf(folded, n).length).map(n => ({ name: n, s: said(n) }));
  for (const r of rows) if (r.to === 'channels' && !PLATFORM.test(flat(r.x.name))) sides[r.id] = { said: null, words: null, agrees: false, channel: true };

  // a figure of the company whose own words speak of somebody who buys or sells: it goes back to the person
  const hints = new Map();
  for (const path of ['sales', 'payroll', 'rent', 'other_fixed', 'owner', 'cash']) {
    const e = evidence[path]; if (!draft[path] || !inWords(e)) continue;
    const [a, b] = clause(words, folded, e.start, e.end, lang), g = guess(words, a, b, e.start, names, lang), text = folded.slice(a, b), own = OWN[path].test(text);
    if (path === 'sales' ? g.said === 'sells' && !own : !own && (g.said === 'buys' || !g.said && OWN.sales.test(text))) { delete draft[path]; delete evidence[path]; hints.set(e.start, path); }
  }

  // at once = 0 days, for the one that the sentence speaks of
  let small = draft.small_customers; const zero = [];
  for (const m of folded.matchAll(word(familyOf(lang).map(l => NOW[l]).join('|')))) {
    const at = m.index, end = at + m[0].length, [a, b] = sentence(words, at, end); if (zero.some(z => at < z.end && end > z.start)) continue;
    const spots = [...folded.slice(a, b).matchAll(word(familyOf(lang).map(l => OTHERS[l]).join('|')))].map(x => ({ at: a + x.index, others: true })).concat(parties.flatMap(r => placesOf(folded, r.x.name).filter(([x]) => x >= a && x < b).map(([x]) => ({ at: x, r })))).sort((x, y) => x.at - y.at);
    const who = spots.filter(x => x.at < at).at(-1) ?? spots[0] ?? parties.filter(r => r.s.scope.some(([x, y]) => at >= x && at < y)).map(r => ({ r }))[0]; if (!who || !who.r && HOLDS.test(folded.slice(a, b)) && !/\bpag|\bpay|\bpaid|zahl|regl|paie|cobr/.test(folded.slice(a, b))) continue;
    const item = { kind: 'span', v: 0, time: 'day', start: at, end, figure: words.slice(at, end), sentence: words.slice(a, b) }, value = { v: 0, unit: 'days', quote: item.sentence }, path = who.r ? `${who.r.id}.${who.r.to === 'customers' ? 'pays_in' : 'paid_in'}` : 'small_customers.pays_in';
    if (who.r) { const k = path.split('.').at(-1); if (who.r.x[k]) continue; who.r.x[k] = value; } else { if (small?.pays_in) continue; small = draft.small_customers = { ...small, pays_in: value }; }
    evidence[path] = { ...proof(item), how: 'words' }; zero.push(item);
  }

  // every figure that no line uses
  const taken = Object.entries(evidence).filter(([, e]) => inWords(e)), people = evidence.people ?? null, left = [];
  const told_ = [], numbers = readNumbers(words, lang), money = numbers.filter(n => !idle(n, folded) && ['money', 'count'].includes(kindOf(n, folded))).map(n => [n.start, n.end]);
  for (const n of numbers) {
    if (idle(n, folded) || taken.some(([, e]) => n.start < e.end && n.end > e.start)) continue;
    const kind = kindOf(n, folded), [a, b] = sentence(words, n.start, n.end), text = words.slice(a, b);
    if (people && people.v === n.v && kind === 'count' && people.quote && text.includes(people.quote.slice(0, 20))) continue;
    const end = kind === 'span' && n.timeEnd ? n.timeEnd : n.end, same = kind === 'share' ? taken.find(([k, e]) => e.start >= a && e.end <= b && Math.abs((at(draft, k)?.v ?? NaN) - n.v) <= 1) : undefined, g = guess(words, a, b, n.start, names, lang), inside = r => r.s.scope.some(([x, y]) => n.start >= x && n.start < y), own = parties.find(inside), told = own ? null : talked.find(inside), side = told ? told.s.said : g.said;
    const when = kind === 'money' || kind === 'count' ? periodOf(words, n.start, n.end, money, lang) : { period: null, words: null, at: null }, rest = kind === 'span' && othersBefore(folded.slice(a, n.start), lang); if (when.at) told_.push(when.at);
    left.push({ id: `left.${left.length}`, figure: words.slice(n.start, end), sentence: text, start: n.start, end, kind, v: n.v, time: n.time ?? null, period: when.period, periodWords: when.words, fortnights: /quin[cz]|15|pandrah|पंद्रह/.test(flat(when.words ?? '')) ? 24 : 26, rest, hint: own || rest ? null : side === 'buys' ? 'customer' : side === 'sells' ? 'supplier' : null, words: own || rest ? null : told?.s.said ? tidy(told.s.words) : g.words, name: own ? own.x.name : told?.name ?? g.name, of: own?.id ?? null, same: same ? same[1].number : null, was: hints.get(n.start) ?? null });
  }
  // «every two weeks», «in the last twelve months»: that number is the period of another figure
  for (const [a, b] of told_) { const i = left.findIndex(x => x.kind === 'span' && x.start >= a && x.end <= b); if (i >= 0) left.splice(i, 1); }
  for (const u of read.unused ?? []) if (u.cell) left.push({ id: `left.${left.length}`, figure: u.text, sentence: u.context, start: -1, end: -1, cell: u.cell, source: u.source, kind: /%/.test(u.text) ? 'share' : 'money', v: readNumbers(u.text, lang)[0]?.v ?? null, time: null, period: null, periodWords: null, hint: null, words: null, name: '', of: null, same: null, was: null });
  for (const m of folded.matchAll(word(TIMES))) if (!left.some(x => m.index < x.end && m.index + m[0].length > x.start) && !taken.some(([, e]) => m.index < e.end && m.index + m[0].length > e.start)) { const s = sentence(words, m.index, m.index + m[0].length); left.push({ id: '', figure: words.slice(m.index, m.index + m[0].length), sentence: words.slice(...s), start: m.index, end: m.index + m[0].length, kind: 'times', v: null, time: null, period: null, periodWords: null, hint: null, words: null, name: '', of: null, same: null, was: null }); }
  left.sort((x, y) => (x.start < 0) - (y.start < 0) || x.start - y.start).forEach((x, i) => { x.id = `left.${i}`; }); for (const x of left) x.places = placesNow(x, { draft }, left);
  return { read: { ...read, draft, evidence, refused: (read.refused ?? []).filter(r => !(r.said?.v === 0 && zero.length)), unused: left.map(x => ({ source: x.source ?? 'words', ...(x.cell ? { cell: x.cell } : {}), text: x.figure, context: x.sentence })) }, sides, left, moved, language: lang };
}
/** The piece of the sentence that holds a figure: between commas, semicolons or an «and». */
function clause(words, folded, a, b, lang) {
  const [s, e] = sentence(words, a, b), cut = new RegExp(`;|:|(?<!\\d),|,(?!\\d)|${(AND[lang] ?? AND.en).source.replace(/^\[,:\]\|/, '')}`, 'g'), all = [...folded.slice(s, e).matchAll(cut)];
  return [s + (all.filter(m => s + m.index + m[0].length <= a).at(-1)?.index ?? 0), s + (all.find(m => s + m.index >= b)?.index ?? e - s)];
}
const at = (o, path) => path.split('.').reduce((x, k) => x?.[k], o);

/** What a sentence says of somebody that no line names: { said, words, name }. */
function guess(words, a, b, spot, names, lang) {
  const folded = flat(words), whole_ = folded.slice(a, b), semi = [whole_.lastIndexOf(';', spot - a), whole_.indexOf(';', spot - a)], from = semi[0] + 1, to = semi[1] < 0 ? whole_.length : semi[1], text = whole_.slice(from, to), base = a + from;
  // a name that has its own line answers for its own piece of the sentence
  if (names.some(n => placesOf(text, n).length)) return { said: null, words: null, name: '' };
  const free = signsIn(text, lang), held = signsWithName(text, lang, ARTICLE, VERB), all = [...held, ...free], kinds = new Set(all.map(s => s.side));
  if (kinds.size !== 1) return { said: null, words: null, name: subject(words.slice(base, base + text.length).trim(), lang) };
  const best = free[0] ?? held[0], named = held.find(s => s.name), own = words.slice(base, base + text.length), who = behind(own, best, lang) || subject(own.trim(), lang) || (named ? cutName(words.slice(base + named.name[0], base + named.name[1]), lang) : '');
  return { said: best.side, words: tidy(words.slice(base + best.start, base + best.end)), name: who };
}

/** Does the sentence speak of the others just before this place? «los otros dentistas pagan en unos 30 días» */
const othersBefore = (text, lang) => word(familyOf(lang).map(l => `${OTHERS[l]}|${MORE[l]}`).join('|')).test(text.slice(Math.max(text.lastIndexOf(';'), text.lastIndexOf(',')) + 1));
const MORE = { es: 'los otros \\p{L}+|las demas|las otras', en: 'the other \\p{L}+|others', pt: 'os outros \\p{L}+|as outras', fr: 'les autres \\p{L}+', de: 'die anderen \\p{L}+|andere', hg: 'ba+ki \\p{L}+', hi: 'बाकी \\p{L}+' };
/** The places that are money of a day, a month, a year: the page has to know which. */
const BY_PERIOD = new Set(['sales', 'payroll', 'rent', 'other_fixed', 'owner', 'customer', 'supplier', 'loan']);
export const needsPeriod = (x, as) => BY_PERIOD.has(as) && (x.kind === 'money' || x.kind === 'count');
/** The figure as it is written in the box of the sales: «186.000 a year». A fortnight is worked out here, because the box would take it for a month. */
export const written = (x, period = x.period) => (period === 'fortnight' ? `${Math.round(x.v * x.fortnights / 12)} a month` : period ? `${x.figure} a ${period}` : x.figure);
/** The days that somebody gave to a customer or a supplier of the list whose own figure is not placed yet. */
export const waiting = (left, choices = {}) => left.filter(x => { const m = /^(left\.\d+)\.(pays_in|paid_in)$/.exec(choices[x.id]?.as ?? ''); return m && choices[m[1]]?.as !== (m[2] === 'pays_in' ? 'customer' : 'supplier'); }).map(x => x.id);

/** The choices of one figure as they are now, for a list: [[value, words]…]. For days: every customer and supplier of the text, and those that are being placed from this same list. */
export function placesNow(x, { draft: d }, left = [], choices = {}) {
  if (x.kind === 'times') return [];
  const P = PLACES, folded = flat(x.sentence), days = n => `${n.v} ${n.unit}`, out = [['', P.ask]], put = (id, name) => out.push([id, name ? P[id.replace(/\d+/, 'N')].replace('{name}', name) : P[id]]), empty = path => !at(d, path);
  if (x.kind === 'span') {
    if (empty('small_customers.pays_in')) put('small_customers.pays_in');
    for (const [list, key] of [['customers', 'pays_in'], ['suppliers', 'paid_in']]) {
      d[list].forEach((c, i) => out.push([`${list}.${i}.${key}`, P[`${list}.N.${key}`].replace('{name}', c.name) + (c[key] ? P.instead.replace('{days}', c[key].v === 0 ? P.atOnce : days(c[key])) : '')]));
      const kind = list === 'customers' ? 'customer' : 'supplier'; for (const y of left) { const c = choices[y.id]?.as; if (y !== x && ['money', 'share', 'count'].includes(y.kind) && !y.of && !y.same && (c === kind || !c && y.hint === kind)) out.push([`${y.id}.${key}`, P[`${list}.N.${key}`].replace('{name}', choices[y.id]?.name?.trim() || y.name || y.figure)]); }
    }
    d.suppliers.forEach((s, i) => { if (!s.replace_in) put(`suppliers.${i}.replace_in`, s.name); }); d.loans.forEach((l, i) => { if (!l.months_left) put(`loans.${i}.months_left`, l.name || P.aLoan); });
  } else if (x.kind === 'share') for (const k of ['customer', 'supplier', 'small_customers.amount', 'channel', 'premises_share', 'systems_share', 'key_person.share']) { if (k === 'customer' || k === 'supplier' || k === 'channel' || empty(k)) put(k); }
  else {
    if (x.kind === 'count') put('people');
    for (const k of ['sales', 'customer', 'supplier', 'rent', 'payroll', 'owner', 'other_fixed', 'cash', 'loan', 'line.limit']) if (['sales', 'customer', 'supplier', 'loan'].includes(k) || empty(k)) put(k);
    d.loans.forEach((l, i) => { if (!l.balance) put(`loans.${i}.balance`, l.name || P.aLoan); });
  }
  // first the ones that its own sentence names
  const near = left.find(y => y !== x && y.sentence === x.sentence && y.start < x.start && ['money', 'share', 'count'].includes(y.kind));
  const first = ([k]) => (x.rest && k === 'small_customers.pays_in' ? 3 : x.of && k.startsWith(`${x.of}.`) || near && k.startsWith(`${near.id}.`) ? 2 : (x.hint && k === x.hint) || OWN[k]?.test(folded) || LOAN.test(folded) && k.startsWith('loan') ? 1 : 0);
  const rest = out.slice(1).map((o, i) => [o, i]).sort((a, b) => first(b[0]) - first(a[0]) || a[1] - b[1]).map(([o]) => o); return [out[0], ...rest, ['out', P.out]];
}

/** The reading with the figures of `left` where the person put them. choices: { 'left.0': { as: 'customer', name: 'Casa Lira' } }. Rows are only added at the end: the ids of the others stay. */
export function place(read, left, choices = {}) {
  const draft = structuredClone(read.draft), evidence = { ...read.evidence }; let people = read.people;
  const rows = {}, late = x => (/^left\./.test(choices[x.id]?.as ?? '') ? 1 : 0), wait = new Set(waiting(left, choices));
  for (const given of [...left].sort((x, y) => late(x) - late(y))) {
    const c = choices[given.id], x = { ...given, period: c?.period ?? given.period ?? null }; let as = c?.as; if (!as || as === 'out' || x.v === null || wait.has(x.id)) continue;
    as = as.replace(/^left\.\d+/, id => rows[id] ?? id); if (/^left\./.test(as)) continue;
    const e = x.cell ? { ...proof(x), source: x.source, cell: x.cell } : proof(x), add = (list, key, row) => { const had = draft[list].findIndex(r => r.name && flat(r.name) === flat(row.name)); if (had >= 0) { draft[list][had][key] = row[key]; evidence[`${list}.${had}.${key}`] = e; rows[x.id] = `${list}.${had}`; return; } rows[x.id] = `${list}.${draft[list].length}`; evidence[`${list}.${draft[list].length}.${key}`] = e; draft[list].push(row); };
    if (as === 'sales') { draft.sales = asNum(x); evidence.sales = e; }                        // the page writes it in its box: the total is always confirmed there
    else if (as === 'people') { people = { v: x.v, quote: x.sentence }; evidence.people = { source: 'words', start: 0, end: 0, number: String(x.v), quote: x.sentence, how: 'digits', period: 'none', v: x.v }; }
    else if (as === 'customer') add('customers', 'amount', { name: c.name?.trim() || x.name || PLACES.aCustomer, amount: asNum(x) });
    else if (as === 'supplier') add('suppliers', 'amount', { name: c.name?.trim() || x.name || PLACES.aSupplier, amount: asNum(x) });
    else if (as === 'channel') add('channels', 'share', { name: c.name?.trim() || x.name || PLACES.aChannel, share: asNum(x) });
    else if (as === 'loan') add('loans', 'payment', { name: c.name?.trim() || '', payment: asNum(x) });
    else {
      const keys = as.split('.'), last = keys.pop(); let o = draft; for (const k of keys) o = o[k] ??= {};
      o[last] = asNum(x, ['cash', 'balance', 'limit'].includes(last) ? 'money' : undefined); evidence[as] = e;
    }
  }
  return { ...read, draft, evidence, ...(people ? { people } : {}) };
}
