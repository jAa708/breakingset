// What a paragraph suggested by a model may do in a letter. It is a list of what is allowed: describe how a business of this kind works, give the reason
// for asking, or ask. A sentence that does not begin as one of those is refused, and so is any other with a word that pledges, promises, admits, sets
// a date or speaks as a contract. The letter never holds the paragraph by itself: a person reads it and adds it. In the two languages of the letters.

import { fold } from './quotes.ts';
import type { WriteLang } from './types.ts';

export interface NotAllowed { why: 'commitment' | 'not-allowed'; piece: string }
const L = '(?<![\\p{L}\\p{M}])', R = '(?![\\p{L}\\p{M}])', W = (words: string, flags = 'u') => new RegExp(`${L}(?:${words})${R}`, flags);

const DAYS_EN = 'mondays?|tuesdays?|wednesdays?|thursdays?|fridays?|saturdays?|sundays?|tomorrow|tonight', DAYS_ES = 'lunes|martes|miercoles|jueves|viernes|sabado|domingo|manana';
/** Kinds of business, trades, and who works in them: a description speaks of one of these and not of this company. */
const TRADE_EN = 'baker(?:y|ies|s)?|workshops?|firms?|compan(?:y|ies)|business(?:es)?|shops?|stores?|restaurants?|cafes?|bars?|kitchens?|factor(?:y|ies)|plants?|laborator(?:y|ies)|labs?|garages?|farms?|farmers?|growers?|hotels?|clinics?|practices?|agenc(?:y|ies)|studios?|salons?|warehouses?|nurser(?:y|ies)|schools?|gyms?|printers?|butchers?|builders?|carriers?|hauliers?|cleaners?|makers?|manufacturers?|wholesalers?|retailers?|traders?|shopkeepers?|trades?|sectors?|industry|industries|line of work|kind of work|field|craft|profession|manufacturing|retail|retailing|transport|haulage|construction|building|cleaning|catering|food|hospitality|logistics|farming|health|healthcare|education|tourism|software|consulting|operation';
const TRADE_ES = 'panaderias?|talleres|taller|empresas?|negocios?|comercios?|tiendas?|locales comerciales|restaurantes?|cafeterias?|bares?|cocinas?|fabricas?|plantas?|laboratorios?|granjas?|fincas?|agricultores|productores|hoteles|hotel|clinicas?|consultorios?|agencias?|estudios?|salones|salon|bodegas?|viveros?|colegios?|gimnasios?|imprentas?|carnicerias?|constructores|constructoras?|transportistas|transportadoras?|limpiadores|fabricantes|mayoristas|minoristas|comerciantes|distribuidoras?|oficios?|sector|sectores|rubro|ramo|industria|gremio|tipo de trabajo|manufactura|comercio|transporte|construccion|limpieza|alimentacion|hosteleria|logistica|agricultura|salud|educacion|turismo|servicios';

interface Rule { trade: RegExp; specific: RegExp; reason: RegExp; question: RegExp; we: RegExp; may: RegExp; ours: RegExp; thing: RegExp; you: RegExp; never: RegExp }
const RULES: Record<WriteLang, Rule> = {
  en: {
    trade: W(TRADE_EN), specific: /^(?:our|the|these|my|your|you|we|i|he|she|it|they|if|unless|should|please|under|failure|any|every|each|all|no|by|with|without)(?![\p{L}'])|^this (?:compan|business|firm|shop|store|factor|workshop)|^as (?:discussed|agreed|you)/u,
    reason: /^(?:the reason (?:we|for|is|why)|we (?:are )?ask)/u, question: /^(?:could|can|would|do|does|is|are|what|which|how|when|who|where|may|might) /u,
    // what «we» may be followed by: what the business does, or that it asks
    we: W('we|we\'re|we\'ve|we\'d|i', 'gu'), may: /^ (?:(?:usually|often|mostly|mainly|also|only|now|just) )?(?:run|sell|make|bake|cook|clean|carry|deliver|serve|build|repair|print|grow|work|buy|depend on|ask|wonder|compare|decide|look at|(?:are|am) (?:an? |in |asking|looking|writing|part of|one of)|(?:would like|want|wish|hope) to (?:know|understand|ask|hear|see|learn|compare|talk)|need from|send|bring|show|meet|face|see|find|plan)(?![\p{L}])/u,
    ours: W('our|my', 'gu'), thing: /^ (?:\p{L}+ ){0,1}?(?:trade|line of work|sector|industry|business|field|size|kind|work|craft|figures|numbers|accounts|customers|clients|suppliers|staff|team|people|crew|costs|stock|materials|sales|orders|invoices|production|operations?|products|services|kitchen)(?![\p{L}])/u,
    you: W('you|your|yours|yourself'),
    never: W(`pledg\\w*|collateral\\w*|securit(?:y|ies)|secured (?:by|against|with|on)|suret\\w*|guarantor\\w*|guarant\\w*|warrant\\w*|indemnif\\w*|mortgag\\w*|liens?|at your disposal|personally|personal (?:assets?|propert\\w*)|homes?|house|famil(?:y|ies)|owners?|directors?|partners?|shareholders?|joint\\w*|liab\\w*|responsib\\w*|stands? behind|vouch\\w*|answers? for|our word|assur\\w*|(?:is|are|it's) certain|certainly|definitely|for sure|without (?:fail|exception)|whatever happens|no matter|` +
      `repa(?:y|id|ys|ying|yment\\w*)|pa(?:y|ys|id|ying) (?:it |them |you |everything )?back|reimburs\\w*|refund\\w*|returned|in full|(?:full|whole|entire) (?:balance|amount|sum)|balance|instal\\w*|on demand|on request|with interest|settled the|` +
      `cannot pay|can't pay|(?:un)?able to pay|unable|insolven\\w*|bankrupt\\w*|arrears|behind with|overdue|default\\w*|empty|troubles?|difficult(?:y|ies)|struggl\\w*|desperat\\w*|critical situation|emergenc\\w*|survive\\w*|stay open|at the moment|right now|currently|recently|this (?:month|week|year)|last (?:month|week|year)|urgent\\w*|(?:not|n't) covered|r[ua]n(?:s|ning)? out|losing|` +
      `within|by the end|${DAYS_EN}|no later|deadlines?|immediately|at once|as soon as|otherwise|or else|unless|until you|` +
      `hereby|herein|thereof|whereas|shall|shan't|will|won't|going to|\\p{L}+'ll|deem\\w*|terms of|the terms|these terms|pursuant|oblig\\w*|entitl\\w*|waiv\\w*|rights?|disput\\w*|claims?|agreements?|contracts?|clauses?|breach\\w*|penalt\\w*|binding|laws?|lawful\\w*|legal\\w*|lawyers?|courts?|sue|condition that|` +
      `promis\\w*|undertak\\w*|honou?r\\w*|giv(?:e|es|en|ing) (?:\\p{L}+ ){0,3}back|commit(?:s|ted)? (?:to|ourselves|us)|commitment to|approv\\w*|sign(?:s|ed)|grant(?:s|ed)|confirm\\w*|accept\\w*|discounts?|for free|free of charge|owe[sd]?|owing|debts?|loans? (?:is|are)|cancel\\w*|threat\\w*|already|so far|as always`),
  },
  es: {
    trade: W(TRADE_ES), specific: /^(?:nuestr[oa]s?|mis?|el |la |lo |est[ea] (?:empresa|negocio|taller|tienda|fabrica|local)|est[oa]s |ustedes?|su |sus |yo |ella|ellos|si |segun|como (?:hablamos|acordamos|saben)|por |con |sin |cada|cualquier|tod[oa]s?|ningun)/u,
    reason: /^(?:la razon (?:por|de|es|para)|preguntamos|el motivo (?:por|de|es))/u, question: /^(?:nos |les |le |pueden|podrian|podria|es |son |que |cual|cuales|como |cuando|cuanto|quien|donde|hay |suelen|seria|existe|conocen)/u,
    // in Spanish the verb says «we»: any word that ends as one has to be in the list
    we: /(?<![\p{L}\p{M}])(?!(?:mismos|ultimos|proximos|maximos|minimos|optimos|extremos|tramos|insumos|consumos|animos|ramos|centimos|anonimos|legitimos|prestamos)(?![\p{L}]))\p{L}+mos(?![\p{L}\p{M}])|(?<![\p{L}\p{M}])nosotr[oa]s(?![\p{L}])/gu,
    may: /^(?:somos|vendemos|hacemos|horneamos|cocinamos|limpiamos|transportamos|llevamos|entregamos|repartimos|servimos|construimos|reparamos|arreglamos|imprimimos|cultivamos|trabajamos|compramos|dependemos|atendemos|preguntamos|consultamos|(?:queremos|quisieramos|deseamos) (?:saber|conocer|entender|comprender|preguntar|ver|aprender|comparar|hablar)|decidimos|comparamos|vemos|planeamos|nosotr[oa]s)(?![\p{L}])/u,
    ours: W('nuestr[oa]s?', 'gu'), thing: /^ (?:\p{L}+ )?(?:oficio|sector|negocio|trabajo|rubro|ramo|industria|gremio|tamano|tipo|cifras|numeros|cuentas|clientes|proveedores|equipo|personal|gente|costos|materiales|ventas|pedidos|facturas|produccion|productos|servicios|operacion|cocina)(?![\p{L}])/u,
    you: W('ustedes?|a su disposicion|vuestr\\w*'),
    never: W(`prendas?|empen\\w*|pignor\\w*|garanti\\w*|garantes?|colateral\\w*|aval(?:es|a|ar|amos|ista\\w*)?|fiador\\w*|fianzas?|hipotec\\w*|respald(?:o|os|a|amos)|a su disposicion|responde(?:n|mos)? (?:por|con)|responsab\\w*|solidari\\w*|soci[oa]s?|duen[oa]s?|propietari\\w*|accionistas?|directiv\\w*|familias?|casas?|viviendas?|bienes|personalmente|personales|(?:nuestra|mi) palabra|aseguramos|segur[oa] que|es seguro|de seguro|sin (?:falta|excepcion)|pase lo que pase|` +
      `devolv\\w*|devuelv\\w*|reembols\\w*|reintegr\\w*|saldo|totalidad|(?:todo|entero|completo) el (?:monto|dinero|saldo)|cuotas?|con intereses|mismo dia|` +
      `no (?:podemos|pudimos|logramos|alcanza\\w*)|insolven\\w*|quiebr\\w*|bancarrota|atrasad\\w*|atrasos?|en mora|moros\\w*|vencid\\w*|adeud\\w*|deudas?|deb(?:emos|en|e) (?:a|al)|vaci[oa]s?|critic[oa]s?|graves?|problemas?|dificultades|desesperad\\w*|emergencia\\w*|sobreviv\\w*|urgen\\w*|(?:no|sin) (?:esta\\w* )?cubiert\\w*|en este momento|ahora mismo|actualmente|recientemente|(?:de )?este (?:mes|ano)|esta semana|(?:el )?(?:mes|ano) pasado|hoy|perdemos|` +
      `antes del? (?:${DAYS_ES})|${DAYS_ES}|a mas tardar|de inmediato|inmediatamente|de lo contrario|si no|en cuanto|plazo (?:maximo|limite)|fecha limite|cuando (?:ustedes|lo pidan)|` +
      `leyes|la ley|legal\\w*|contratos?|clausulas?|terminos|por la presente|renunci\\w*|reclam\\w*|oblig\\w*|derechos?|juicios?|tribunal\\w*|demandar\\w*|incumpl\\w*|sancion\\w*|penal\\w*|abogad\\w*|condicion que|` +
      `promet\\w*|promes\\w*|cumpl\\w* con|siempre cumpl\\w*|nos compromet\\w*|compromiso de|firm(?:amos|ado|ada|ar|aron|a)|aprob\\w*|aprueb\\w*|concedi\\w*|confirm\\w*|acept\\w*|descuentos?|gratis|cancel\\w*|amenaz\\w*|como siempre|desde hace|hasta ahora`),
  },
};
/** The future is a promise in a letter: «llegará». Looked for in the text with its accents, since without them «para» or «hora» would look the same. */
const FUTURE_ES = /(?<![\p{L}\p{M}])(?!(?:detrás|atrás|además|jamás)(?![\p{L}]))\p{L}{2,}(?:ré|rás|rá|remos|rán)(?![\p{L}\p{M}])/giu, WANT = /^quer(?:e|é)mos$/iu;

/** What a paragraph has that it may not have. Empty: every sentence describes, gives the reason or asks. */
export function notAllowed(text: string, lang: WriteLang): NotAllowed[] {
  const rule = RULES[lang], out: NotAllowed[] = [], some = (s: string, n: number) => s.split(' ').slice(0, n).join(' ');
  for (const raw of text.normalize('NFC').split(/(?<=[.!?…])\s+/u).filter((x) => /\p{L}/u.test(x))) {
    const s = fold(raw).s.replace(/[’`]/g, "'").replace(/^[^\p{L}]+/u, ''), asks = /\?\s*$/u.test(raw);
    const never = rule.never.exec(s)?.[0] ?? (lang === 'es' ? [...raw.matchAll(FUTURE_ES)].map((m) => m[0]).find((w) => !WANT.test(w)) : undefined);
    if (never) out.push({ why: 'commitment', piece: never });
    const you = asks ? null : rule.you.exec(s);
    if (you) out.push({ why: 'not-allowed', piece: you[0] });
    // in English the verb comes after «we», in Spanish it is the same word
    const may = (from: number, word: string) => rule.may.test(s.slice(lang === 'es' ? from : from + word.length));
    for (const m of s.matchAll(rule.we)) if (!may(m.index, m[0])) out.push({ why: 'not-allowed', piece: some(s.slice(m.index), 3) });
    for (const m of s.matchAll(rule.ours)) if (!rule.thing.test(s.slice(m.index + m[0].length)) && !/(?:como|like) (?:el |la |los |las )?$/u.test(s.slice(0, m.index))) out.push({ why: 'not-allowed', piece: some(s.slice(m.index), 2) });
    const describes = rule.trade.test(some(s, 7)) && !rule.specific.test(s), tells = lang === 'es' ? rule.may.test(s) : /^we /u.test(s) && may(0, 'we');
    const wishes = lang === 'es' && /^nos (?:gustaria|interesa|ayudaria) (?:saber|conocer|entender|comprender|preguntar|ver|aprender|comparar|hablar)/u.test(s);
    if (asks ? !rule.question.test(s) : !(describes || tells || wishes || rule.reason.test(s))) out.push({ why: 'not-allowed', piece: some(s, 5) });
  }
  return out;
}
