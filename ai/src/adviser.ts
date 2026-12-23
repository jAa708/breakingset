// Job 3: suggest one paragraph for a letter. The letter is written by code (letters.ts) and is whole without it. What a model suggests is shown apart, and goes
// in the letter only when the person has read it and says so. The model gets no fact of the company: only the kind of letter, the language and the
// sector. paragraph.ts says what a paragraph may do; it is a list of rules and of words, and it does not certify a text: that is why a person reads it.

import { forbiddenClaims } from './claims.ts';
import type { LetterId } from './letters.ts';
import { numberRule, type Breach } from './number-rule.ts';
import { notAllowed } from './paragraph.ts';
import { PROMPTS } from './prompts.ts';
import { ProviderError } from './providers.ts';
import { fold } from './quotes.ts';
import type { Draft, Message, Provider, WriteLang } from './types.ts';

const LANGUAGE: Record<WriteLang, string> = { en: 'English', es: 'Spanish of Latin America, neutral, with «usted» and «ustedes»' };
const TASKS: Record<LetterId, string> = {
  bank_credit_line: 'asks the bank about a credit line, to have it agreed before it is needed', customer_shorter_terms: 'asks a customer whether they could pay sooner', invoice_finance: 'asks a finance company about an advance on invoices',
  second_supplier: 'asks a possible second supplier for prices and terms', insurance_quote: 'asks an insurer or broker for a quote', landlord_terms: 'asks the landlord what would happen with the rent if the premises could not be used',
  supplier_longer_terms: 'asks a supplier whether the company could have more time to pay', bridge_bank: 'asks the bank whether money for a short time could be agreed before it is needed',
  bridge_customer: 'asks a customer whether part of its invoices could still be paid on the usual date if its payments had to wait', bridge_supplier: 'asks a supplier whether it would accept a later payment for a while in a hard year, agreed before it is needed',
};

export interface Suggestion {
  /** What the model suggests, or null: then `breaches` says what each try was refused for. Never part of a letter by itself: see addParagraph(). */
  paragraph: string | null;
  provider: string; tries: number; breaches: Breach[][];
}

const ENGLISH = /(?<![\p{L}\p{M}])(?:the|and|your|with|when|which|most|this|that|would|years?|\p{L}{3,}ly)(?![\p{L}\p{M}])/iu;
const CONTACT = /https?:|www\.|\S@\S|<[a-z/!]/i;
/** Everything a suggested paragraph is refused for. Empty: it may be shown as a suggestion. */
export function checkParagraph(text: string, lang: WriteLang): Breach[] {
  const out: Breach[] = [...numberRule(text, [], lang).breaches, ...notAllowed(text, lang).map(({ why, piece }) => ({ what: why, piece })), ...forbiddenClaims(text, lang).map((piece) => ({ what: 'forbidden-word' as const, piece }))];
  // small models slip into English in the middle of a sentence
  const slip = lang === 'en' ? null : ENGLISH.exec(fold(text).s), contact = CONTACT.exec(text);
  if (slip) out.push({ what: 'other-language', piece: slip[0] });
  if (contact) out.push({ what: 'no-text', piece: `link or address: ${contact[0]}` });
  if (text.length < 30 || text.length > 420 || /\n/.test(text)) out.push({ what: 'no-text', piece: 'one paragraph of two sentences' });
  return out;
}

/** `sector` helps the model to choose its words; it is one of the twelve of the list. */
export async function suggest(task: LetterId, provider: Provider, lang: WriteLang = 'en', signal?: AbortSignal, sector?: string): Promise<Suggestion> {
  const breaches: Breach[][] = [];
  if (provider.where === 'none') return { paragraph: null, provider: 'none', tries: 0, breaches };
  let tries = 0;
  while (tries < 2) {
    const vars: SuggestVars = { task, lang, ...(sector ? { sector } : {}), ...(breaches.length > 0 ? { refused: breaches[breaches.length - 1].slice(0, 6) } : {}) };
    let text: string;
    try { text = tidyText(await provider.ask(suggestMessages(vars), { maxTokens: 500, signal, job: { name: 'suggest', vars } })); }
    catch (e) {
      // The hosted function runs the same checks and sends back what it refused instead of the text.
      if (e instanceof ProviderError && e.code === 'refused-text') { tries++; breaches.push(e.refused as Breach[]); continue; }
      break;
    }
    tries++;
    const bad = checkParagraph(text, lang);
    if (bad.length === 0) return { paragraph: text, provider: provider.id, tries, breaches };
    breaches.push(bad);
  }
  return { paragraph: null, provider: provider.id, tries, breaches };
}

export interface SuggestVars { task: LetterId; lang: WriteLang; sector?: string; refused?: Breach[] }
export const tidyText = (s: string): string => s.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
export function suggestMessages({ task, lang, sector, refused }: SuggestVars): Message[] {
  return [
    { role: 'system', content: PROMPTS['adviser-letter'] },
    { role: 'user', content: JSON.stringify({ language: LANGUAGE[lang], the_letter: TASKS[task], ...(sector ? { sector } : {}) }), carries: [] },
    ...(refused ? [{ role: 'user' as const, content: `The program refused a first text: ${refused.map((b) => (b.piece ? `${b.what} «${b.piece}»` : b.what)).join('; ')}. Write another one without that.` }] : []),
  ];
}
/** What a request of this kind takes out of the computer, in plain words, for the notice of the page. */
export const WHAT_IS_SENT: readonly string[] = ['the kind of letter', 'the language', 'the sector'];

/** What each supplier sells, by its id in the Company: the page puts it in `context.buys`, and the letter to a second supplier says it. */
export function buysOf(draft: Draft, company: { suppliers: { id: string; name: string }[] }): Record<string, string> {
  return Object.fromEntries(company.suppliers.flatMap((s) => { const what = draft.suppliers.find((d) => d.name === s.name)?.what; return what ? [[s.id, what]] : []; }));
}
