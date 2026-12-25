// «El año pasado facturamos 186.000 euros»: is a figure of a day, a week, a month or a year? Only what its own sentence says; null when it does not say it, and then the page asks.
import { familyOf, flat, sentence } from './signs.js';

// For each language and period: how it is said beside a figure («al año», «monthly») and the time that has gone by («el año pasado», «in 2025»). Small letters without accents.
const SAID = {
  en: { day: '(?:a|per|each|every|/)\\s*day|daily', week: '(?:a|per|each|every|/)\\s*week|weekly|(?:last|the past|in a) week', fortnight: '(?:a|per|each|every)\\s*fortnight|fortnightly|every (?:two|2|other|second) weeks?', month: '(?:a|per|each|every|/)\\s*(?:month|mo)|monthly|(?:last|the past|in a) month',
    quarter: '(?:a|per|each|every)\\s*quarter|quarterly|(?:last|the past) quarter', year: '(?:a|per|each|every|/)\\s*(?:year|annum|yr)|yearly|annual(?:ly)?|(?:last|the past|the previous|over the|in a|in one|the whole|the full) (?:financial )?year|(?:in|over|during) (?:the )?(?:last |past )?(?:12|twelve) months|(?:in|during) (?:19|20)\\d\\d' },
  es: { day: '(?:al|por|cada|/)\\s*dia|diari[oa]s?|diariamente|todos los dias', week: '(?:a la|por|cada|/)\\s*semana|semanal(?:es|mente)?|todas las semanas|semana pasada|ultima semana', fortnight: '(?:a la|por|cada)\\s*quincena|quincenal(?:es|mente)?|cada (?:15|quince) dias|cada (?:2|dos) semanas', month: '(?:al|por|cada|/)\\s*mes|mensual(?:es|mente)?|todos los meses|mes pasado|mes anterior|ultimo mes',
    quarter: '(?:al|por|cada)\\s*trimestre|trimestral(?:es|mente)?|trimestre pasado|ultimo trimestre', year: '(?:al|por|cada|/)\\s*ano|anual(?:es|mente)?|todos los anos|ano pasado|ano anterior|ultimo ano|en un ano|(?:en )?todo el ano|(?:en|durante) (?:los )?(?:ultimos )?(?:12|doce) meses|en (?:19|20)\\d\\d' },
  pt: { day: '(?:ao|por|cada|/)\\s*dia|diari[oa]s?|diariamente|todos os dias', week: '(?:a|por|cada|/)\\s*semana|semana(?:l|is|lmente)|todas as semanas|semana passada|ultima semana', fortnight: '(?:a|por|cada)\\s*quinzena|quinzena(?:l|is|lmente)|(?:a )?cada (?:15|quinze) dias', month: '(?:ao|por|cada|/)\\s*mes|mensa(?:l|is|lmente)|todos os meses|todo (?:o )?mes|mes passado|ultimo mes',
    quarter: '(?:ao|por|cada)\\s*trimestre|trimestra(?:l|is|lmente)|trimestre passado|ultimo trimestre', year: '(?:ao|por|cada|/)\\s*ano|anua(?:l|is|lmente)|todos os anos|ano passado|ano anterior|ultimo ano|num ano|em um ano|todo o ano|(?:em|nos) (?:ultimos )?(?:12|doze) meses|em (?:19|20)\\d\\d' },
  fr: { day: '(?:par|chaque|/)\\s*jour|journali\\w+|quotidien\\w*|tous les jours', week: '(?:par|chaque|/)\\s*semaine|hebdomadaires?|toutes les semaines|semaine (?:derniere|passee)', fortnight: '(?:par|chaque)\\s*quinzaine|toutes les (?:2|deux) semaines|tous les (?:15|quinze) jours', month: '(?:par|chaque|/)\\s*mois|mensuel\\w*|tous les mois|mois (?:dernier|passe|precedent)',
    quarter: '(?:par|chaque)\\s*trimestre|trimestriel\\w*|trimestre (?:dernier|passe)', year: "(?:par|chaque|/)\\s*an(?:nee)?|a l'annee|annuel\\w*|tous les ans|(?:l'|d')?an(?:nee)? (?:dernier|derniere|passe|passee|precedente?)|en un an|(?:en|sur) (?:les )?(?:12|douze) (?:derniers )?mois|en (?:19|20)\\d\\d" },
  de: { day: '(?:pro|am|je|jeden|/)\\s*tag|taglich\\w*', week: '(?:pro|in der|je|jede|/)\\s*woche|wochentlich\\w*|(?:letzte|vorige|vergangene)n? woche|wochen(?:lohn|umsatz)\\w*', fortnight: 'alle (?:zwei|2) wochen|alle (?:14|vierzehn) tage|(?:zwei|2-?)wochentlich\\w*|vierzehntagig\\w*', month: '(?:pro|im|je|jeden|/)\\s*monat|monatlich\\w*|(?:letzten|vorigen|vergangenen) monat|monats\\w+',
    quarter: '(?:pro|im|je|jedes)\\s*quartal|quartalsweise|vierteljahrlich\\w*|(?:letztes|letzten) quartal', year: '(?:pro|im|je|jedes|/)\\s*jahr|jahrlich\\w*|(?:letzte|vorige|vergangene)[sn] jahr|vorjahr|jahres\\w+|in (?:den )?(?:letzten )?(?:12|zwolf) monaten|(?:in|im jahr|im jahre) (?:19|20)\\d\\d' },
  hg: { day: '(?:har|ek|per)\\s*(?:din|roz)|rozana?|roz (?:ka|ke|ki)', week: '(?:har|ek|per)\\s*haft[ae]|haft[ae] (?:ka|ke|ki|me|mein)|(?:pichl|pichhl)[ea] haft[ae]', fortnight: 'har (?:pandrah|15) din', month: '(?:har|ek|per|prati)\\s*(?:mahin[ae]|maheen[ae]|maah)|mah(?:in|een)[ae] (?:ka|ke|ki|me|mein)|mahan[ae]|mah(?:in|een)a|(?:pichl|pichhl)[ea] mah(?:in|een)[ae]',
    quarter: '(?:har )?timahi', year: '(?:har|ek|per)\\s*sa+l|sa+l (?:ka|ke|ki|me|mein|bhar)|sa+la+na|(?:pichl|pichhl|gay)[ea] sa+l' },
  hi: { day: '(?:हर|प्रति|एक) दिन|रोज़?(?:ाना)?', week: '(?:हर|प्रति|एक|पिछले) हफ\u093c?्त[ेा]|हफ\u093c?्ते (?:का|के|की|में)|साप्ताहिक', fortnight: 'हर (?:पंद्रह|15) दिन', month: '(?:हर|प्रति|एक|पिछले) (?:महीन[ेा]|माह)|महीने (?:का|के|की|में)|महीना|मासिक|माहवार', quarter: '(?:हर )?तिमाही', year: '(?:हर|प्रति|एक|पिछले|गत|बीते) (?:साल|वर्ष)|साल (?:का|के|की|में|भर)|सालाना|वार्षिक' },
};
/** «desde el año pasado», «since last year»: when it began, not how often. */
const SINCE = "(?<!(?:since|until|before|desde|desde el|desde la|hasta|hasta el|antes del|depuis|depuis l'|avant|seit|seit dem|bis|ate|ate ao|desde o|se pehle) ?)";
const made = {}, all = lang => (made[lang] ??= familyOf(lang).flatMap(l => Object.entries(SAID[l] ?? SAID.en).map(([period, p]) => ({ period, re: new RegExp(`${SINCE}(?<![\\p{L}\\p{M}\\d])(?:${p})(?![\\p{L}\\p{M}\\d])`, 'gu') }))));
const found = (text, lang) => all(lang).flatMap(({ period, re }) => [...text.matchAll(re)].map(m => ({ period, start: m.index, end: m.index + m[0].length })));

/** { period, words } of the figure at [start, end). `money`: the places of the other amounts of the text: a period beyond one of them belongs to it. */
export function periodOf(words, start, end, money, lang) {
  const own = periodIn(words, start, end, money, lang); if (own.period || words.length > 120) return own;      // the language of a short sentence can be taken for another one
  for (const l of Object.keys(SAID)) if (l !== lang) { const other = periodIn(words, start, end, money, l); if (other.period) return other; } return own;
}
function periodIn(words, start, end, money, lang) {
  const folded = flat(words), [a, b] = sentence(words, start, end), others = money.filter(([x, y]) => x >= a && y <= b && (y <= start || x >= end)), said = m => ({ period: m.period, words: words.slice(m.at, m.at + m.end - m.start), at: [m.at, m.at + m.end - m.start] });
  // after it, up to the next amount: «950 al mes». After a comma only what comes at once: «1.600, y al año…» speaks of another thing
  const next = Math.min(b, ...others.filter(([x]) => x >= end).map(([x]) => x)), semi = folded.slice(end, next).indexOf(';'), tail = folded.slice(end, semi < 0 ? next : end + semi);
  const after = found(tail, lang).sort((x, y) => x.start - y.start || y.end - x.end)[0];
  if (after) { const gap = tail.slice(0, after.start), comma = gap.lastIndexOf(', '); if (comma < 0 || gap.slice(comma + 1).trim().split(/\s+/).filter(Boolean).length < 3) return said({ ...after, at: end + after.start }); }
  // before it, from the last amount: «cada quincena pago 1.200», «el año pasado facturamos 186.000»
  const last = Math.max(a, ...others.filter(([, y]) => y <= start).map(([, y]) => y)), head = folded.slice(last, start), from = head.lastIndexOf(';') + 1, before = found(head.slice(from), lang).sort((x, y) => y.end - x.end || x.start - y.start)[0];
  // what stands right after another amount is of that one: «3.000 a la semana y gastamos 900»
  if (before && !(last > a && from === 0 && head.slice(0, before.start).trim().split(/\s+/).filter(Boolean).length < 4)) return said({ ...before, at: last + from + before.start });
  // the title of a list: «Gastos mensuales: 950 de alquiler, 1.600 de sueldos»
  const colon = folded.slice(a, start).indexOf(':'); if (colon > 0) { const title = found(folded.slice(a, a + colon), lang).at(-1); if (title) return said({ ...title, at: a + title.start }); }
  return { period: null, words: null, at: null };
}
