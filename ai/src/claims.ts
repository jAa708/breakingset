// CLAIMS.md in code: words that a text of the product may not use about a simulated year or a company of
// today. A simulated company «runs out of cash»; the share of simulated years is not a probability.

import { fold } from './quotes.ts';
import type { Lang } from './types.ts';

const WORDS: Record<Lang, string> = {
  en: 'bankrupt\\w*|insolven\\w*|probabilit\\w*|probably|likelihood|odds|chances?|risk of|fail(?:s|ed|ing|ure|ures)?|die[sd]?|dying|collaps\\w*|go(?:es)? under|out of business|guarante\\w*|risk[- ]free|predict\\w*|forecast\\w*|financial advice|the only tool|the first tool',
  es: 'quiebra\\w*|quebrar\\w*|quebro|bancarrota|insolven\\w*|probabilidad\\w*|probablemente|posibilidades|riesgo de|fracas\\w*|muere\\w*|morir\\w*|garanti\\w*|sin riesgo|predic\\w*|predec\\w*|pronostic\\w*|asesoria financiera',
  pt: 'falencia\\w*|falir\\w*|quebra\\w*|insolven\\w*|probabilidade\\w*|provavelmente|chances?|risco de|fracass\\w*|morre\\w*|garanti\\w*|sem risco|previs(?:ao|oes)|prever|aconselhamento financeiro',
  fr: 'faillite\\w*|insolvab\\w*|probabilit\\w*|probablement|chances?|risque de|echou\\w*|echec\\w*|meurt|mourir|garanti\\w*|sans risque|predi\\w*|previsions?|conseil financier',
  de: 'insolven\\w*|pleite|bankrott\\w*|konkurs|wahrscheinlich\\w*|chancen?|risiko (?:von|zu|fur|einer)|scheiter\\w*|stirbt|sterben|garanti\\w*|risikofrei|vorhersag\\w*|prognos\\w*|finanzberatung',
  hi: 'diwaliya|deewaliya|sambhavna|sambhaavna|guarantee|bhavishyavani|\u0926\u093f\u0935\u093e\u0932\u093f\u092f\u093e|\u0938\u0902\u092d\u093e\u0935\u0928\u093e|\u0917\u093e\u0930\u0902\u091f\u0940|\u092d\u0935\u093f\u0937\u094d\u092f\u0935\u093e\u0923\u0940|\u091c\u094b\u0916\u093f\u092e \u0915\u093e \u092a\u094d\u0930\u0924\u093f\u0936\u0924',
};
const RE = Object.fromEntries(Object.entries(WORDS).map(([l, w]) => [l, new RegExp(`(?<![\\p{L}\\p{M}])(?:${w})(?![\\p{L}\\p{M}])`, 'gu')])) as Record<Lang, RegExp>;

/** Forbidden words found in the text, in its language and in English. */
export function forbiddenClaims(text: string, lang: Lang): string[] {
  const s = fold(text).s;
  const found = (lang === 'en' ? ['en'] : [lang, 'en'] as Lang[]).flatMap((l) => [...s.matchAll(RE[l as Lang])].map((m) => m[0]));
  return [...new Set(found)].filter((w) => lang === 'en' || !/^dies?$/.test(w));          // German «die», «dies»
}
