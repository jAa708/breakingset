// Who buys from the owner and who sells to the owner, read by code from the words around a name: «me compra», «le vendo», «buys from us», «kauft bei uns»…
// It is a sign and never a decision: the page says it beside the choice, and the person chooses.

// The sentence that holds [a, b). The one of draft.js takes «día.» for an abbreviation («í» is not a letter for \b): it is part of what was examined and stays as it is.
const SHORT = /(?<![\p{L}\p{M}])(?:mio|mrd|tsd|approx|aprox|env|ca|nr|sr|sra|dr|dra|mr|mrs|ms|st|ste|av|z\.b|bzw|inkl|excl|p\.ej|etc|vs|rs|\p{L})\.$/iu;
export function sentence(text, a, b) {
  let s = a, e = b;
  while (s > 0 && text[s - 1] !== '\n' && !(/\s/.test(text[s - 1]) && /[.!?।؟]["»”)]?$/.test(text.slice(Math.max(0, s - 3), s - 1)) && !SHORT.test(text.slice(Math.max(0, s - 9), s - 1)) && !/^\p{Ll}/u.test(text.slice(s, s + 1)))) s--;
  while (e < text.length && text[e] !== '\n') { const c = text[e]; if (/[!?।؟]/.test(c) || c === '.' && /^\.["»”)]?(?:\s+(?!\p{Ll})|$)/u.test(text.slice(e, e + 6)) && !SHORT.test(text.slice(Math.max(0, e - 8), e + 1))) { e++; break; } e++; }
  while (s < e && /\s/.test(text[s])) s++; while (e > s && /\s/.test(text[e - 1])) e--; return [s, e];
}

/** Small letters without accents, one for one, so that a place in the folded text is the same place in the original. */
export const flat = s => [...s].map(c => { if (/[\u0900-\u097f]/.test(c)) return c; const x = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘`´]/g, "'"); return x.length === c.length ? x : c; }).join('');

// In the patterns: @ = the name (up to three words may stand before it: «el hotel», «a small chain of»), ~ = a few words of the same sentence that are not another name, § = words of WORK.
export const THIS = '\u0001'; const OTHER = '\u0002';
const GAP = `[^${THIS}${OTHER};.!?।]{0,70}?`, NAME = `(?:[\\p{L}\\p{M}\\d.&'-]+\\s+){0,3}?["„“«]?${THIS}+`;
// Things that are earned and not bought: «half of the jobs come from a bank» is a customer, «the flour comes from a mill» is not.
const WORK = {
  en: 'chunk|part|share|portion|slice|half|thirds?|quarter|most|percent|per cent|that|work|jobs?|orders|income|sales|revenue|turnover|business|bookings?|repairs|commissions?|money we make', es: 'parte|mitad|tercio|porcentaje|venta|trabajos?|encargos|pedidos|ingresos|ventas|facturacion|reservas|llamadas|negocio|reparaciones|lo que (?:entra|gano|ganamos|vendo|vendemos)',
  pt: 'parte|metade|terco|venda|trabalhos?|encomendas|pedidos|receitas?|vendas|faturacao|faturamento|reservas|negocio|servicos', fr: "part|partie|moitie|tiers|revenus?|travail|commandes|chiffre d'affaires|ventes|recettes|reservations|activite|chantiers", de: 'teil|halfte|drittel|prozent|arbeit|auftrag\\w*|auftrage|umsatz\\w*|einnahmen|geschaft|bestellungen|buchungen',
  hg: 'hissa|percent|kaam|order|orders|bikri|kamai|aamdani|business|dhandha', hi: 'हिस्सा|काम|ऑर्डर|बिक्री|कमाई|आमदनी|धंधा' };

// One sign on each line. Written on small letters without accents.
const BUYS = {
  es: String.raw`
(?:me|nos)\s+(?:(?:lo|la|los|las)\s+)?(?:compra|compran|compraba|compraban|compro|compraron|encarga|encargan|contrata|contratan|paga|pagan|pagaba|abona|abonan|liquida|liquidan|gira|giran|debe|deben|hacen? (?:los |sus )?pedidos)\b
(?:me|nos)\s+piden?\b(?!\s+(?:que|pago|anticipo|un anticipo|el pago|adelant))
(?:me|nos)\s+(?:aporta|aportan|deja|dejan|da|dan)\b(?!(?:\s+[^\s;.!?]+){0,3}\s+(?:dias?|semanas?|plazo|credito))~(?:%|por ciento|\bmitad\b|\btercio\b|\bparte\b|\bal mes\b|\bcada mes\b)
(?:le|les)\s+(?:vendo|vendemos|facturo|facturamos|cobro|cobramos)\b
(?:vendo|vendemos|vendiendo|facturo|facturamos|cobro|cobramos|entrego|entregamos|surto|surtimos|despacho|despachamos|suministramos|abastezco|abastecemos|sirvo|servimos)\b~\b(?:a|al|para)\s+@
(?:trabajo|trabajamos|fabrico|fabricamos|producimos)\b~\bpara\s+@
@~\b(?:le|les|se l[oa]s?)\s+(?:vendo|vendemos|facturo|facturamos|cobro|cobramos|entrego|entregamos|surto|surtimos|despachamos|suministramos)\b
\bclient[ea]s?\b[^;.!?\u0002]{0,45}?@
@[^;.!?\u0002]{0,30}?\b(?:es|son)\b[^;.!?\u0002]{0,30}?\bclient[ea]s?\b
@[^;.!?\u0002]{0,45}?\b(?:un|una|otro|otra|nuestro|nuestra|mi)\s+(?:\p{L}+\s+){0,2}?client[ea]\b
(?:§)\b~\b(?:vienen?|llegan?|salen?|depende|dependen)\s+(?:de|del)\s+@
%\s+(?:me |nos )?(?:viene|vienen|sale|llega|entra) (?:de|del)\s+@
@~\b(?:compra|compran)\b
@~\b(?:representa|representan|supone|suponen|constituye|constituyen|aporta|aportan|cubre|es|son|genera|hace)\b~\b(?:ventas|ingresos|facturacion|negocio|lo que (?:vendo|vendemos|entra|facturamos))\b
@~\b(?:representa|representan|supone|suponen|constituye|constituyen)\b(?![^;.!?]{0,70}(?:cost[eo]s?|gastos?|compras?))`,
  en: String.raw`
\b(?:buys?|bought|purchases?|orders?|ordered|rents?)\b~\bfrom (?:us|me)\b
\b(?:pays?|paid|owes?|owed|hires?|hired)\s+(?:us|me)\b
\btakes?\b~\bto pay (?:us|me)\b
\bpays?\b~\bfor (?:our|my) (?:work|services)\b
\b(?:gives|sends|brings)\s+(?:us|me)\b(?!~(?:days?|weeks?|credit|terms|to pay))~(?:%|\bpercent\b|\bper cent\b|\bhalf\b|\bthirds?\b|\ba month\b|\bincome\b)
\b(?:sell|sold|selling|supply|deliver|delivering|ship|shipping|invoice|bill|work|working|provide|cater)\b~\b(?:to|for)\s+@
\b(?:we|i) (?:invoice|bill|supply|serve)\s+@
@\s+(?:(?!we|i|you)\w+\s+){0,2}?(?:buys?|orders?|purchases?|pays?|settles?|owes)\b(?! (?:to|by) )
@~\b(?:and|but|who|which|that)\s+(?:they\s+|it\s+)?(?:always\s+|usually\s+|only\s+)?(?:pays?|settles?|buys?|owes us|takes? [^,;.]{1,22} to pay)\b
@~\btakes? [^,;.]{1,22} to pay\b
@\s+(?:\w+\s+){0,1}?brings?\s+(?:in|us)\b
\b(?:customers?|clients?|buyers?)\b[^;.!?\u0002]{0,40}?@
@[^;.!?\u0002]{0,20}?\b(?:is|are)\b[^;.!?\u0002]{0,30}?\b(?:customers?|clients?|buyers?)\b
@[^;.!?\u0002]{0,45}?\b(?:a|an|another|our|my)\s+(?:\w+\s+){0,2}?(?:customer|client|buyer)\b
\b(?:§)\b~\b(?:comes?|came)\s+from\s+@
%\s+(?:comes?|is)\s+from\s+@
@~\b(?:accounts? for|makes? up|making up|represents?|is|are|contributes?|covers?)\b~\b(?:sales|turnover|revenue|income|takings|business|(?:what|everything) we (?:sell|bill|make)|our (?:work|trips|orders|jobs))\b
@~\b(?:accounts? for|makes? up|making up|represents?)\b(?![^;.!?]{0,70}(?:costs?|spend|spending|purchases|expenses))`,
  pt: String.raw`
(?:nos|me)\s+(?:compra|compram|paga|pagam|deve|devem|encomenda|encomendam|contrata|contratam)\b
\b(?:compra|compram|paga|pagam|deve|devem|encomenda|encomendam|contrata|contratam)-(?:nos|me)\b
\bcompram?\b~\b(?:da gente|de nos|a nos|de mim|com a gente|conosco|connosco)\b
\bpagam?\s+(?:a|pra|para a) gente\b
\b(?:traz|da|deixa)-(?:nos|me)\b(?!~(?:dias?|semanas?|prazo|meses))~\d
\b(?:vendo|vendemos|forneco|fornecemos|entrego|entregamos|faturo|faturamos|facturamos)\b~\b(?:a|ao|aos|as|para|pra|pro|pros|pras)\s+@
\b(?:trabalho|trabalhamos)\b~\b(?:para|pra|pro)\s+@
(?:lhes?)\s+(?:vendo|vendemos|faturamos|facturamos)\b
\b(?:vendo|vendemos)-lhes?\b
\bclientes?\b[^;.!?\u0002]{0,45}?@
@[^;.!?\u0002]{0,30}?(?<!\p{L})(?:e|sao)\s[^;.!?\u0002]{0,30}?\bclientes?\b
@[^;.!?\u0002]{0,45}?\b(?:um|uma|outro|outra|nosso|nossa|meu|minha)\s+(?:\p{L}+\s+){0,2}?cliente\b
@,?\s+cliente\b
@\s+(?:que\s+|sempre\s+|so\s+)?(?:compra|compram|paga|pagam)\b
@~(?<!\p{L})(?:e|que|mas)\s+(?:so\s+)?(?:paga|pagam|compra|compram)\b
(?:§)\b~\bv[ei]m\s+(?:de|da|do|das|dos)\s+@
@~\b(?:representa|representam|representando|corresponde|constitui|vale|contribui)\b(?![^;.!?]{0,70}(?:custos?|gastos?|compras?|despesas?))`,
  fr: String.raw`
(?:nous\s+|me\s+|m')(?:achete|achetent|commande|commandent|paie|paient|paye|payent|regle|reglent|doit|doivent|verse|versent)\b
\b(?:je|on|nous)\s+(?:leur|lui)\s+(?:vends|vend|vendons|facture|facturons|livre|livrons)\b
\b(?:vends|vendons|vend|facture|facturons|livrons|fournissons|travaille|travaillons)\b~\b(?:a|au|aux|pour)\s+@
\bon\s+(?:livre|fournit)\b~\b(?:a|au|aux)?\s*@
\bcliente?s?\b[^;.!?\u0002]{0,45}?@
@[^;.!?\u0002]{0,30}?\b(?:est|sont)\b[^;.!?\u0002]{0,30}?\bcliente?s?\b
@[^;.!?\u0002]{0,45}?\b(?:un|une|notre|autre|ce|mon)\s+(?:\p{L}+\s+){0,2}?cliente?\b
@\s+(?:qui\s+|ne\s+)?(?:achete|achetent|commande|commandent|paie|paient|paye|payent|regle|reglent)\b
@~\bqui\s+achete(?:nt)?\b
@~\b(?:et|qui|mais)\s+(?:ils?\s+|elles?\s+|ne\s+)?(?:paie|paient|paye|payent|regle|reglent)\b
(?:§)\b~\b(?:pro)?vient\s+(?:de|du|des)\s+@
@~\b(?:represente|representent|constitue|constituent|genere|generent|compte pour|rapporte|pese)\b(?![^;.!?]{0,70}(?:couts?|depenses?|achats?|charges?))`,
  de: String.raw`
\bkauf(?:t|en)\b~\b(?:bei|von)\s+(?:uns|mir)\b
\bnimmt\b~\b(?:uns|mir)\b~\bab\b
\bnehmen\s+(?:uns|mir)\b~\bab\b
\bkauf(?:t|en)\s+(?:uns|mir)\b
\b(?:be)?zahl(?:t|en)\s+(?:uns|mir)\b
\bschuld(?:et|en)\s+(?:uns|mir)\b
\bbestell(?:t|en)\b~\bbei\s+(?:uns|mir)\b
\bbringt\s+(?:uns|mir)\b
\b(?:verkaufe|verkaufen|liefern|liefere)\b~\ban\s+@
\b(?:beliefern|beliefere)\b~@
\barbeiten?\b~\bfur\s+@
\b\w*(?:kunden?|kundin|abnehmer|abnehmerin)\b[^;.!?\u0002]{0,45}?@
@[^;.!?\u0002]{0,20}?\b(?:ist|sind)\b[^;.!?\u0002]{0,35}?\b\w*(?:kunden?|kundin|abnehmer|abnehmerin)\b
@[^;.!?\u0002]{0,45}?\b(?:ein|eine|einen|unser|unsere|mein|meine)\s+(?:\w+\s+){0,2}?(?:kunden?|kundin|abnehmer)\b
@\s+(?:\w+\s+){0,1}?(?:kauft|zahlt|bezahlt|bestellt)\b
@~\b(?:und|aber)\s+(?:zahlt|bezahlt|kauft)\b
(?:§)\b~\bkomm(?:t|en)\s+(?:von|vom)\s+@
@~\bmacht\b~(?:%|\bprozent\b|\b\w*(?:halfte|drittel|viertel|funftel)\b)
@~\b(?:sorgt|steht)\s+fur\b
@~\bfur\b~\bverantwortlich\b`,
  hg: String.raw`
\b(?:h[au]m\s?se|mujh?\s?se|mere se|h[au]mare? (?:se|yaha+n? se|paas se))\b~\b(?:kh?[ae]*ri+d\w*|khare+d\w*|let[aei]\w*|mangwa\w*|manga+t\w*|uthat\w*)
\b(?:h[au]me+i?n?|mujhe|h[au]mko)\b~\b(?:pais[ae]|payment)\b~\b(?:det[aei]|kart[aei]|milt[aei])\w*
@\s+(?:walon?\s+)?ko\b~\b(?:bech\w*|supply|maal (?:det|bhej)\w*)
\b(?:customers?|grahak|clients?|buyers?)\b[^;.!?\u0002]{0,40}?@
@[^;.!?\u0002]{0,40}?\b(?:customer|grahak|client|buyer)\b
(?:§)\b~@\s+se\s+(?:aat[aei]|mil\w+|aa\w+)\b
@(?!\s+(?:walon?\s+)?(?:ko|se)\b)(?:(?!\bhum\b|\bmain\b|\bunko\b|\bunhe)[^\u0001\u0002;.!?]){0,70}?\b(?:pais[ae]|payment|paymant)\b~\b(?:det[aei]|kart[aei]|aat[aei])\b
@(?!\s+(?:walon?\s+)?(?:ko|se)\b)~\b(?:sales|bikri)\s+ka\b
@(?!\s+(?:walon?\s+)?(?:ko|se)\b)~\b(?:represent|account|contribute)s?\b
@(?!\s+(?:walon?\s+)?(?:ko|se)\b)(?:(?!\bhum\b|\bmain\b|\bse\b)[^\u0001\u0002;.!?]){0,60}?\b(?:khari+d|khare+d|kharch kar)t[ai]\b`,
  hi: String.raw`
(?:हमसे|हम से|मुझसे|मुझ से|हमारे (?:यहाँ|यहां|पास) से)~(?:ख\u093c?र[ीि]द|लेत|म[ंँ]गव|उठात)
(?:हमें|मुझे|हमको)\s+(?:पैस[ेा]|भुगतान|पेमेंट)\s+(?:देत|करत)
@\s+(?:वालों\s+)?को~(?:बेच|सप्लाई)
ग्राहक[^;.!?।\u0002]{0,40}?@
@[^;.!?।\u0002]{0,40}?ग्राहक
(?:§)~@\s+से\s+(?:आत|मिल)
@(?!\s+(?:वालों\s+)?(?:को|से)(?!\p{L}))(?:(?!हम\s|उन्हें|उनको|जिससे|से\s+हम)[^\u0001\u0002;.!?।]){0,60}?(?:पैस[ेा]|भुगतान|पेमेंट)\s+(?:\p{L}[\p{L}\p{M}]*\s+){0,1}?(?:देत|करत)[ेाी]
@(?!\s+(?:वालों\s+)?(?:को|से)(?!\p{L}))~(?:बिक्री|कमाई|आमदनी)\s+(?:का|के|की)
@(?!\s+(?:वालों\s+)?(?:को|से)(?!\p{L}))(?:(?!हम\s|मैं|से\s)[^\u0001\u0002;.!?।]){0,60}?ख\u093c?र[ीि]दत[ाी]`,
};
const SELLS = {
  es: String.raw`
(?:me|nos)\s+(?:(?:lo|la|los|las)\s+)?(?:vende|venden|vendia|surte|surten|provee|proveen|suministra|suministran|despacha|despachan|fia|fian|entrega|entregan|abastece|abastecen|factura|facturan|cobra|cobran)\b
(?:me|nos)\s+(?:lo|la|los|las)\s+(?:sirve|sirven|trae|traen)\b
(?:me|nos)\s+(?:sirve|sirven|trae|traen)\s+(?:el|la|los|las)\b(?!\s+(?:trabajo|pedidos|clientes|mitad))
(?:me|nos)\s+cuestan?\b(?!\s+\p{L}+r\b)
(?:le|les|se l[oa]s?)\s+(?:compro|compramos|comprabamos|pago|pagamos|debo|debemos|pido|pedimos|encargo|encargamos|gastamos|gasto)\b
(?:me|nos)\s+exigen?\s+(?:el\s+)?pago\b
(?:me|nos)\s+(?:deja|dejan|da|dan)\s+(?:pagar|a pagar|[^;.!?]{0,22}(?:para pagar|de credito|de plazo))
\b(?:compro|compramos|comprada|comprado|traigo|traemos|importo|importamos|pido|pedimos|consigo|conseguimos|adquirimos)\b~\b(?:a|al|en|de|del|con|donde)\s+@
\b(?:gasto|gastamos)\b~\b(?:con|en|a|al)\s+@
\b(?:pago|pagamos|debo|debemos)\b~\b(?:a|al)\s+@
\bpagar(?:le|les)\s+a\s+@
\badquirid[oa]s?\s+(?:a|en)\s+@
\b(?:a|con|en|de)\s+@~(?<!\b(?:su|sus|el|de|cuyo) )\b(?:les?\s+)?(?:compro|compramos|gasto|gastamos|pago|pagamos|debo|debemos)\b
@~\b(?:de quien|de quienes|de donde|donde)\s+(?:compro|compramos|sacamos|traemos|adquirimos|conseguimos)\b
@~\b(?:le|les|se l[oa]s?)\s+(?:compro|compramos|pago|pagamos|debo|debemos|pido|pedimos)\b
\bproveedor(?:es|a|as)?\b[^;.!?\u0002]{0,45}?@
@[^;.!?\u0002]{0,30}?\b(?:es|son|mi|nuestro|un|una)\b[^;.!?\u0002]{0,25}?\bproveedor(?:es|a|as)?\b
@~\bsub(?:io|ieron|e|en)\s+(?:el |los |sus )?precios?\b
(?<!(?:§)[^;.!?\u0002]{0,40})(?<!%)\s+vienen?\s+(?:de|del)\s+@`,
  en: String.raw`
\b(?:sells?|supplies|supply|delivers?|charges?|invoices?|bills?|costs?)\s+(?:it\s+|them\s+)?(?:to\s+)?(?:us|me)\b
\bprovides?\s+(?:us|me)\b
@\s+(?:\w+\s+){0,1}?(?:sells|supplies|delivers|supply)\b
\b(?:we|i)\s+(?:\w+\s+)?(?:owe|pay)\s+(?:the\s+|our\s+)?@
\b(?:we|i)\s+(?:owe|pay)\s+(?:them|him|her)\b
\b(?:we|i)\s+(?:owe|pay)\b~\bto\s+@
\b(?:buy|buying|bought|order|ordered|import|imported|purchase|purchased|source|sourced|procure|procured|supplied|delivered)\b~\b(?:from|by|at|off|through)\s+@
\bfrom\s+@,?\s+(?:we|i)\s+(?:buy|get|order|purchase|procure)\b
\b(?:spend|spending|spent)\b~\b(?:with|at|on)\s+@
@~\b(?:from whom|where|whom)\s+(?:we|i)\s+(?:buy|get|order|purchase|procure|source|spend)\b
@~\b(?:we|i)\s+(?:spend|buy from)\b
\b(?:suppliers?|vendor|provider)\b[^;.!?\u0002]{0,40}?@
@[^;.!?\u0002]{0,30}?\b(?:is|are|our|my|a)\b[^;.!?\u0002]{0,25}?\bsuppliers?\b
(?<!\b(?:§)\b[^;.!?\u0002]{0,40})(?<!%)\s+comes?\s+from\s+@
\bget\s+(?:our|my|the|all)\s+(?!(?:§))~\bfrom\s+@
@~\b(?:raised|put up|raises|puts up)\s+(?:its |their |the |his )?prices?\b`,
  pt: String.raw`
(?:nos|me)\s+(?:vende|vendem|fornece|fornecem|entrega|entregam|cobra|cobram|fatura|faturam)\b
\b(?:vende|vendem|fornece|fornecem|entrega|entregam|cobra|cobram|fatura|factura)-(?:nos|me)\b
(?:nos|me)\s+custam?\b
\bcustam?-(?:nos|me)\b
(?:lhes?)\s+(?:compro|compramos|pago|pagamos|devo|devemos)\b
\b(?:compro|compramos|pago|pagamos|devo|devemos)-lhes?\b
\b(?:compro|compramos|comprado|comprada|encomendo|encomendamos|importo|importamos)\b~\b(?:a|ao|aos|as|da|do|de|das|dos|na|no|nas|nos|em|com)\s+@
\b(?:gasto|gastamos|gastando|tiramos)\b~\b(?:com|na|no|em|da|do)\s+@
\b(?:pago|pagamos|devo|devemos)\b~\b(?:a|ao|aos|as|para)\s+@
@~\b(?:de quem|onde|donde|a quem)\s+(?:compro|compramos|tiramos|pagamos|adquirimos)\b
\b(?:com|na|no|da|do)\s+@~\b(?:compramos|compro|gastamos|gasto)\b
\bfornecedor(?:es|a|as)?\b[^;.!?\u0002]{0,45}?@
@[^;.!?\u0002]{0,30}?(?<!\p{L})(?:e|sao|um|uma|nosso|nossa|meu)\s[^;.!?\u0002]{0,25}?\bfornecedor(?:es|a|as)?\b
(?<!(?:§)[^;.!?\u0002]{0,40})(?<!%)\s+vem\s+(?:de|da|do|das|dos)\s+@`,
  fr: String.raw`
(?:nous\s+|me\s+|m')(?:les?\s+|la\s+)?(?:vend|vendent|livre|livrent|fournit|fournissent|facture|facturent|coute|coutent|approvisionne|approvisionnent)\b
\b(?:je|on|nous)\s+(?:leur|lui)\s+(?:achete|achetons|paie|paye|payons|regle|reglons|dois|doit|devons|commande|commandons)\b
\b(?:achete|achetons|achetee?s?|commande|commandons|prends|prenons|importe|importons)\b~\b(?:a|au|aux|chez|de|du|aupres de)\s+@
\b(?:depense|depensons)\b~\b(?:a|chez|avec|aupres de)\s+@
\b(?:je|on|nous)\s+(?:paie|paye|payons|regle|reglons|dois|doit|devons)\s+(?:a\s+|au\s+)?@
\b(?:je|on|nous)\s+(?:paie|paye|payons)\b~\b(?:a|au|aux)\s+@
@~\b(?:chez qui|a qui|ou|aupres de qui)\s+(?:on|nous|j'?e?)\s*(?:achete|achetons|prenons|prend|commandons)\b
\b(?:chez|avec)\s+@~\b(?:achetons|depensons|on achete|on depense)\b
\bfournisseurs?\b[^;.!?\u0002]{0,45}?@
@[^;.!?\u0002]{0,30}?\b(?:est|sont|un|une|notre|mon)\b[^;.!?\u0002]{0,25}?\bfournisseurs?\b
(?<!(?:§)[^;.!?\u0002]{0,40})(?<!%)\s+(?:vient|viennent)\s+(?:de chez|de|du|des)\s+@`,
  de: String.raw`
\b(?:liefer|verkauf)(?:t|en)\s+(?:uns|mir)\b
\bkoste[tn]\s+(?:uns|mich)\b
\bkaufe?n?\b~\b(?:bei|beim|von|vom)\s+@
\b(?:beziehe|beziehen)\b~\b(?:bei|beim|von|vom)\s+@
\bbestellen?\b~\b(?:bei|beim)\s+@
\b(?:von|bei|beim|vom|mit)\s+@["”“]?~\b(?:kaufen|kaufe|beziehen|beziehe|bestellen|bestelle|geben|holen)\s+(?:wir|ich)\b
\b(?:von|bei|beim|vom|mit)\s+@~\bwo\s+wir\b
@~\bvon\s+(?:denen|dem|der)\s+wir\b
@~\bgeben\s+wir\b~\baus\b
\b(?:wir|ich)\s+(?:be)?zahlen?\s+(?:an\s+)?@
\b(?:be)?zahlen?\b~\ban\s+@
\b\w*lieferant(?:en|in)?\b[^;.!?\u0002]{0,45}?@
@[^;.!?\u0002]{0,45}?\b\w*lieferant(?:en|in)?\b
\bliefert\s+@
@\s+liefert\b
(?<!(?:§)[^;.!?\u0002]{0,40})(?<!%)\s+komm(?:t|en)\s+(?:von|vom)\s+@`,
  hg: String.raw`
@\s+(?:walon?\s+)?se\b~\b(?:kh?[ae]*ri+d\w*|khare+d\w*|let[aei]\w*|mangwa\w*|manga+t\w*)
@\s+(?:walon?\s+)?ko\b(?!~\bma+l\b)~\b(?:pais[ae]|payment|paymant)\b
@\s+ko\b~\bdet[aei]\s+hain?\b
@\s+se\b(?!~\b(?:§)\b)~\b(?:milt[aei]|la+t[aei]|laat[aei])\b
@~\bhum\b~\bdet[aei]\b
\b(?:supplier|suppliers)\b[^;.!?\u0002]{0,40}?@
@[^;.!?\u0002]{0,45}?\bsuppliers?\b
\b(?:h[au]me+i?n?|mujhe|h[au]mko)\b~\b(?:bech\w*|supply|udha+r)\b
(?<!(?:§)[^;.!?\u0002]{0,40})@\s+se\s+aat[aei]\b`,
  hi: String.raw`
@\s+(?:वालों\s+)?से~(?:ख\u093c?र[ीि]द|लेत|म[ंँ]गव|म[ंँ]गात)
@\s+(?:वालों\s+)?को~(?:पैस|भुगतान|पेमेंट)
@\s+को~देते\s+हैं
@\s+से(?!~(?:§))~(?:मिलत|लात)
(?:सप्लायर|आपूर्तिकर्ता)[^;.!?।\u0002]{0,40}?@
@[^;.!?।\u0002]{0,45}?(?:सप्लायर|आपूर्तिकर्ता)
@~(?:जिससे|जिनसे)\s+हम
(?:हमें|मुझे|हमको)~(?:बेच|सप्लाई|उधार)
(?<!(?:§)[^;.!?।\u0002]{0,40})@\s+से\s+आत`,
};
// A sentence that goes on about the same one: «Me paga a 75 días», «They pay after 45 days», «Le compro 12.000 al mes».
const GOES_ON = {
  es: /^(?:y\s+|pero\s+|siempre\s+)?(?:me|nos|le|les|se l[oa]s?|paga|pagan|compra|compran|ell[oa]s|el|ella)\s/, en: /^(?:and\s+|but\s+)?(?:they|it|he|she|(?:we|i) (?:owe|pay|buy|sell|supply|invoice)\b[^.;!?]*\b(?:them|him|her))\b/, pt: /^(?:e\s+|mas\s+)?(?:me|nos|lhes?|paga|pagam|compra|compram|eles|elas|ele|ela|(?:devemos|pagamos|vendemos|compramos)-lhes?)\b/,
  fr: /^(?:et\s+|mais\s+)?(?:ils?|elles?|(?:on|nous|je) (?:leur|lui))\s/, de: /^(?:und\s+|aber\s+)?(?:sie|er|es|die (?:zahlen|kaufen|liefern))\s/, hg: /^(?:aur\s+)?(?:ye|yeh|wo|woh|vo|unko|unse|inko|inse|usko|usse)\s/, hi: /^(?:और\s+)?(?:वे|वो|वह|ये|यह|उनको|उनसे|उन्हें|इनको|इनसे|उसको|उससे)\s/,
};
const PRONOUN = { es: /(?<!\p{L})(?:ellos|ellas|ella)(?!\p{L})/gu, en: /\b(?:they|them|him|her)\b/g, pt: /\b(?:eles|elas|ela|ele)\b/g, fr: /\b(?:ils|elles|elle|eux|il)\b/g, de: /\b(?:sie|ihnen|ihm|denen)\b/g, hg: /\b(?:un|us|in|is)(?=(?:ko|se)\b)/g, hi: /(?:उन|इन|उस|इस)(?=को|से)/g };
export const AND = { es: /[,:]|\s(?:y|e|pero|mientras|aunque)\s/g, en: /[,:]|\s(?:and|but|while|though)\s/g, pt: /[,:]|\s(?:e|mas|enquanto)\s/g, fr: /[,:]|\s(?:et|mais|tandis)\s/g, de: /[,:]|\s(?:und|aber|wahrend)\s/g, hg: /[,:]|\s(?:aur|lekin|par)\s/g, hi: /[,:]|\s(?:और|लेकिन|पर)\s/g };

const made = {};
const patterns = lang => (made[lang] ??= Object.fromEntries([['buys', BUYS], ['sells', SELLS]].map(([side, T]) => [side, T[lang].trim().split('\n').map(p => ({
  slot: p.includes('@'), re: new RegExp((/^(?:\(\?:|@)/.test(p) ? '(?<![\\p{L}\\p{M}])' : '') + p.replaceAll('§', WORK[lang]).replaceAll('@', NAME).replaceAll('~', GAP), 'gu') }))])));
export const familyOf = lang => (lang === 'hg' || lang === 'hi' ? [lang, 'en'] : [lang in BUYS ? lang : 'en']);

/** Every sign of a piece of text: [{ side, start, end, slot }]. `masked` has the name as \u0001 and the other names as \u0002. */
export function signsIn(masked, lang) {
  const out = [];
  for (const l of familyOf(lang)) for (const side of ['buys', 'sells']) for (const { re, slot } of patterns(l)[side]) for (const m of masked.matchAll(re)) out.push({ side, slot, start: m.index, end: m.index + m[0].length });
  return out;
}

/** The signs that need a name, in a sentence where nobody has named anybody yet: any few words can stand in its place. [{ side, start, end, name: [start, end] }] */
const loose = {};
export function signsWithName(text, lang, article, verb) {
  const out = [];
  for (const l of familyOf(lang)) for (const [side, T] of [['buys', BUYS], ['sells', SELLS]]) {
    const any = `(?:(?:${flat(article[l])})\\s+)?(?<name>(?!(?:${flat(article[l])}|${flat(verb[l])})(?![\\p{L}\\p{M}]))\\p{L}[\\p{L}\\p{M}&'.-]*(?:\\s+(?!(?:${flat(verb[l])})(?![\\p{L}\\p{M}]))\\p{L}[\\p{L}\\p{M}&'.-]*){0,4}?)(?=\\s*(?:[,;:.!?।]|$)|\\s+\\d|\\s+(?:${flat(verb[l])}|y|and|e|et|und|aur|और)(?![\\p{L}\\p{M}]))`;
    for (const re of (loose[l + side] ??= T[l].trim().split('\n').filter(p => /(?:\\s\+|\)\?)@$/.test(p)).map(p => new RegExp((/^\(\?:/.test(p) ? '(?<![\\p{L}\\p{M}])' : '') + p.replaceAll('§', WORK[l]).replaceAll('~', GAP).replace(/@$/, () => any), 'dgu')))) for (const m of text.matchAll(re)) out.push({ side, start: m.index, end: m.index + m[0].length, name: m.indices.groups.name });
  }
  return out;
}

/** Where a name is written in the text, without accents and capitals. */
export function placesOf(folded, name) {
  const q = flat(name).trim(), out = []; if (q.length < 2) return out;
  for (let p = folded.indexOf(q); p >= 0; p = folded.indexOf(q, p + 1)) if (!/[\p{L}\p{M}\d]/u.test(folded[p - 1] ?? ' ') && !/[\p{L}\p{M}\d]/u.test(folded[p + q.length] ?? ' ')) out.push([p, p + q.length]);
  return out;
}
const cover = (s, spans, mark, from) => { for (const [a, b] of spans) { const x = Math.max(a - from, 0), y = Math.min(b - from, s.length); if (y > x) s = s.slice(0, x) + mark.repeat(y - x) + s.slice(y); } return s; };

/** What the words say of one name: { said: 'buys' | 'sells' | null, words, mixed, scope: [[start, end]…] }. `others`: the other names of the text. */
export function sideOf(words, name, others, lang) {
  const folded = flat(words), mine = placesOf(folded, name), hers = others.filter(o => o !== name).flatMap(o => placesOf(folded, o)).filter(([a, b]) => !mine.some(([x, y]) => a < y && b > x)), found = [], scope = [];
  for (const at of mine) {
    const [s, e] = sentence(words, ...at), text = cover(cover(folded.slice(s, e), hers, OTHER, s), [at], THIS, s), rel = [at[0] - s, at[1] - s], cuts = part => [...part.matchAll(AND[lang] ?? AND.en)];
    // its piece of the sentence: up to the other names, at the last comma or «and» between the two, never beyond a semicolon
    let from = text.lastIndexOf(';', rel[0]) + 1, to = text.indexOf(';', rel[1]); const goes = GOES_ON[lang] ?? GOES_ON.en;
    while (to >= 0 && goes.test(text.slice(to + 1).trimStart())) to = text.indexOf(';', to + 1); if (to < 0) to = text.length;
    const before = text.lastIndexOf(OTHER, rel[0]), after = text.indexOf(OTHER, rel[1]);
    if (before >= from) { const c = cuts(text.slice(before, rel[0])).at(-1); from = c ? before + c.index : rel[0]; }
    if (after >= 0 && after < to) { const c = cuts(text.slice(rel[1], after)).at(-1); to = c ? rel[1] + c.index : after; }
    scope.push([s + from, s + to]);
    for (const x of signsIn(text, lang)) if (x.slot ? x.start < rel[1] && x.end > rel[0] : x.start >= from && x.end <= to) found.push({ ...x, start: s + x.start, end: s + x.end });
    // the sentences that go on about it
    for (let next = e, n = 0; n < 2; n++) {
      while (next < words.length && /[\s"»”)]/.test(words[next])) next++; if (next >= words.length) break;
      const [a, b] = sentence(words, next, next + 1); if (b <= next || a > next) break;
      let more = folded.slice(next, b); if (!goes.test(more) || hers.some(([x, y]) => x < b && y > next)) break;
      more = more.replace(PRONOUN[lang] ?? PRONOUN.en, w => THIS.repeat(w.length)); scope.push([next, b]);
      for (const x of signsIn(more, lang)) found.push({ ...x, start: next + x.start, end: next + x.end });
      next = b;
    }
  }
  const sides = new Set(found.map(f => f.side)), best = found.sort((x, y) => Number(x.slot) - Number(y.slot) || x.start - y.start || (x.end - x.start) - (y.end - y.start))[0];
  if (sides.size !== 1) return { said: null, words: null, mixed: sides.size > 1, scope };
  return { said: best.side, words: words.slice(best.start, best.end).trim(), mixed: false, scope };
}
