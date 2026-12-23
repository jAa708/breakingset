// What kind of business a customer or a supplier is, by a closed list of common words found in its name. The name itself stays on this
// computer: the model is told «C1, a hotel», and code puts the name back. Outside the list, only «C1».

import { fold } from './quotes.ts';

const KINDS: [string, string][] = [
  ['hotel', 'hotel\\w*|hostel|hostal|pousada|gasthof|inns?|resort'], ['restaurant or café', 'restaurant\\w*|cafes?|cafe\\w*|bar|bistro\\w*|cantina|cantine|kantine|catering|caterer|comedor|dhaba'], ['hospital or clinic', 'hospital\\w*|clinic\\w*|clinica\\w*|clinique\\w*|klinik\\w*|krankenhaus|aspatal'],
  ['school or university', 'school\\w*|escuela\\w*|colegio\\w*|escola\\w*|ecole\\w*|schule\\w*|universi\\w*|academy|academia|vidyalaya'], ['supermarket', 'supermarket\\w*|supermercado\\w*|hypermarket|supermarche\\w*|supermarkt\\w*'], ['shop', 'shops?|stores?|tienda\\w*|loja\\w*|boutique\\w*|magasin\\w*|laden|geschaft|dukaan|bhandar'],
  ['marketplace', 'marketplace|market place|platform|plataforma'], ['builder', 'builders?|construct\\w*|construtora|constructora|bau\\w*|batiment|homes'], ['public body', 'council|municipal\\w*|ministry|ministerio|alcaldia|ayuntamiento|prefeitura|camara|mairie|gemeinde|stadt|government|city of'],
  ['factory', 'factory|mills?|fabrica\\w*|usine|fabrik\\w*|werk\\w*|molino\\w*|moinho\\w*|muhle|karkhana'], ['farm', 'farms?|finca|granja|quinta|fazenda|ferme|hof'], ['bank', 'banks?|banco|banque|sparkasse'], ['wholesaler', 'wholesale\\w*|distribu\\w*|mayorista\\w*|atacad\\w*|grossiste|grosshandel'],
  ['workshop', 'workshop|taller\\w*|oficina|atelier|werkstatt|garage'], ['brand', 'brands?|marca|marque|marke'], ['museum or theatre', 'museum|museo|museu|musee|theatre|teatro|theater'],
];
const RE = KINDS.map(([kind, words]) => [kind, new RegExp(`(?<![\\p{L}])(?:${words})(?![\\p{L}])`, 'u')] as const);
export const KIND_NAMES = KINDS.map(([k]) => k);
export const kindOf = (name: string): string | undefined => { const f = fold(name).s; return RE.find(([, re]) => re.test(f))?.[0]; };
