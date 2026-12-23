// A true figure in a false sentence. «Of 100 simulated years, 71 end in money trouble» holds the right number and
// says the opposite of the result. The figures that can be turned round are checked by the words beside them.

import { fold } from './quotes.ts';
import type { Lang } from './types.ts';

const W = (words: string) => new RegExp(`(?<![\\p{L}\\p{M}])(?:${words})(?![\\p{L}\\p{M}])`, 'u');

/** Words that say the company comes through. The sentence with the years of today must have one. */
const THROUGH: Record<Lang, RegExp> = {
  en: W('gets?(?: \\w+)? through|makes? it(?: \\w+)? through|comes? through|getting through|surviv\\w*|withstands?|holds? (?:out|up)|lasts?'),
  es: W('supera\\w*|resiste\\w*|resistiria|aguanta\\w*|sobreviv\\w*|atraviesa|atravesaria|sale adelante|pasa|pasaria|sortea\\w*'),
  pt: W('supera\\w*|resist\\w*|aguenta\\w*|sobreviv\\w*|atravessa\\w*|passa|passaria|ultrapassa\\w*'),
  fr: W('travers\\w*|surmont\\w*|resist\\w*|surviv\\w*|survit|passe|passerait|tient|tiendrait|franchi\\w*'),
  de: W('ubersteh\\w*|uebersteh\\w*|ubersteht|uebersteht|uberleb\\w*|halt|halten|hielte|durchhalten|meister\\w*|schafft|schaffen|kommt|kame|durch'),
  hi: W('paar|par|tik\\w*|nikal\\w*|\u092a\u093e\u0930|\u091f\u093f\u0915\\p{L}*\\p{M}*|\u0928\u093f\u0915\u0932\\p{L}*|\u091a\u0932 \u092a\u093e\\p{L}*'),
};
/** Words that turn it round. */
const AGAINST: Record<Lang, RegExp> = {
  en: W("not|never|cannot|n't|without|unable|runs? out|running out|run short|short of|trouble|problems?|loses?|lost|only just|crisis"),
  es: W('no|nunca|sin|se queda|quedarse|agota\\w*|problemas?|apuros|pierde\\w*|crisis|falta\\w*'),
  pt: W('nao|nunca|sem|fica|ficaria|esgota\\w*|problemas?|apuros|perde\\w*|crise|falta\\w*'),
  fr: W("ne|n|pas|jamais|sans|manque\\w*|epuise\\w*|problemes?|difficultes?|perd\\w*|crise"),
  de: W('nicht|nie|kein\\w*|ohne|geldnot|ausgeht|ausgehen|knapp|problem\\w*|schwierigkeiten|verlier\\w*|krise|not|auslaufen'),
  hi: W('nahi|nahin|khatm|khatam|kami|dikkat|\u0928\u0939\u0940\u0902|\u0916\u0924\u094d\u092e|\u0915\u092e\u0940|\u0926\u093f\u0915\u094d\u0915\u0924|\u092c\u093f\u0928\u093e'),
};
const GAIN = W('sav(?:e|es|ing|ings)|earns?|gains?|ahorr\\w*|gana\\w*|poup\\w*|economi\\w*|ganha\\w*|gagn\\w*|epargn\\w*|spar(?:t|en|st)|gewinn\\w*|verdien\\w*|bach\\w*|\u092c\u091a\u0924');
const NOW = '(?:today|currently|current|at present|now|hoy|actualmente|actual|hoje|atualmente|atual|aujourd\'hui|actuellement|actuel\\w*|heute|derzeit|aktuell\\w*|aaj|abhi|\u0906\u091c|\u0905\u092d\u0940)';

/** What the sentences say about the figures that can be turned round. Empty = nothing against them. */
export function wrongMeaning(text: string, lang: Lang): string[] {
  const out: string[] = [];
  for (const sentence of text.split(/(?<=[.!?\u0964])\s+|\n+/)) {
    const has = (id: string) => new RegExp(`\\{\\{\\s*${id}\\s*\\}\\}`).test(sentence);
    const s = fold(sentence.replace(/\{\{\s*(?!S1\b|S4\b|S5\b)\w+\s*\}\}/g, ' ')).s;
    // only the clause of the figure: «it gets through {{S1}}; when it runs out of cash…» is fine
    for (const id of ['S1', 'S4']) if (has(id)) {
      const clause = s.split(/[;:]|, (?=(?:and|but|y|pero|e|mas|et|mais|und|aber|aur|lekin)(?![\p{L}]))|(?<=\}\}[^{]{0,40}), /u).find((c) => c.includes(`{{${id.toLowerCase()}`) || c.includes(`{{ ${id.toLowerCase()}`)) ?? s;
      if (AGAINST[lang].test(clause)) out.push(`${id} beside «${AGAINST[lang].exec(clause)![0]}»`);
      else if (id === 'S1' && !THROUGH[lang].test(s)) out.push('S1 without saying that the company gets through those years');
    }
    if (has('S5') && GAIN.test(s)) out.push(`S5 is a price, beside «${GAIN.exec(s)![0]}»`);
  }
  // the days asked for are not those of today
  const f = fold(text).s;
  if (/\{\{ ?\w*days_wanted ?\}\}[^{.]{0,30}(?<![\p{L}])(?:to|a|para|a la|auf|bis|se)(?![\p{L}])[^{.]{0,12}\{\{ ?\w*days_now ?\}\}/u.test(f)) out.push('the days of today and the days asked for change places');
  if (new RegExp(`(?<![\\p{L}])${NOW}(?![\\p{L}])[^{.;,]{0,40}\\{\\{ ?\\w*days_wanted`, 'u').test(f.replace(/\{\{ ?\w*days_now ?\}\}/g, '{}'))) out.push('the days asked for are given as those of today');
  return out;
}
