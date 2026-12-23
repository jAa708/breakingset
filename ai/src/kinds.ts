// What the model may know of a customer, a supplier or the company itself: words of our own, found by closed lists in what the owner wrote.
// The name stays on this computer: the model is told «C1, a hotel» and «S1, a factory of lamps in Asia», and code puts the names back.

import { fold } from './quotes.ts';

type List = readonly (readonly [name: string, words: string])[];
const compile = (list: List) => list.map(([name, words]) => [name, new RegExp(`(?<![\\p{L}])(?:${words})(?![\\p{L}])`, 'u')] as const);

// ---- who it is -----------------------------------------------------------------------------------------------------------
const KINDS: List = [
  ['hotel', 'hotel\\w*|hostel|hostal|pousada|gasthof|inns?|resort'], ['restaurant or café', 'restaurant\\w*|cafes?|cafe\\w*|bar|bistro\\w*|cantina|cantine|kantine|catering|caterer|comedor|dhaba|fonda|taqueria|pizzeria|trattoria|cocina'], ['hospital', 'hospital\\w*|krankenhaus|klinikum|aspatal'], ['clinic', 'clinic\\w*|clinica\\w*|clinique\\w*|klinik\\w*|dental|dentists?|surgery'],
  ['public library', '(?:city|public|municipal|town) library|biblioteca\\w*|bibliotheque\\w*|bibliothek'], ['university', 'universi\\w*|campus|college'], ['school', 'school\\w*|escuela\\w*|colegio\\w*|escola\\w*|ecole\\w*|schule\\w*|academy|academia|vidyalaya'], ['supermarket', 'supermarket\\w*|supermercado\\w*|hypermarket|supermarche\\w*|supermarkt\\w*'],
  ['web shop', '(?:web|online) ?(?:shop|store)|e-?shop|tienda (?:web|online|en linea)|loja online|boutique en ligne|onlineshop|webshop'], ['marketplace', 'marketplace|market place|platform|plataforma'], ['street or food market', 'markets?|mercado|feira|marche|markt'], ['shop', 'shops?|stores?|tienda\\w*|loja\\w*|boutique\\w*|magasin\\w*|laden|geschaft|dukaan|bhandar'],
  ['builder', 'builders?|construct\\w*|construtora|constructora|bau\\w*|batiment|homes'], ['public body', 'council|municipal\\w*|ministry|ministerio|alcaldia|ayuntamiento|prefeitura|camara|mairie|gemeinde|stadt|government|city of'], ['cooperative', 'co-?operative\\w*|cooperativa\\w*|genossenschaft\\w*|co-?op'],
  ['factory', 'factory|mills?|fabrica\\w*|usine|fabrik\\w*|werk\\w*|molino\\w*|moinho\\w*|muhle|karkhana'], ['farm', 'farms?|finca|granja|quinta|fazenda|ferme|hof'], ['bank', 'banks?|banco|banque|sparkasse'], ['offices', 'offices?|oficinas|escritorios|bureaux|buros?'],
  ['wholesaler', 'wholesale\\w*|distribu\\w*|mayorista\\w*|atacad\\w*|grossiste|grosshandel'], ['workshop', 'workshop|taller\\w*|oficina|atelier|werkstatt|garage'], ['butcher', 'butcher\\w*|carnicer\\w*|acougue|boucher\\w*|metzger\\w*|fleischer\\w*'], ['bakery', 'baker\\w*|panader\\w*|padaria|boulanger\\w*|backerei'], ['brand', 'brands?|marca|marque|marke'],
  ['museum or theatre', 'museum|museo|museu|musee|theatre|teatro|theater'], ['pharmacy', 'pharmac\\w*|farmacia\\w*|apotheke'], ['readers', 'readers|lectores|leitores|lecteurs|leser'], ['guests', 'guests|diners|comensales|huespedes|convives|gaste'],
];
const KIND_RE = compile(KINDS);
export const KIND_NAMES = KINDS.map(([k]) => k);
export const kindOf = (name: string): string | undefined => { const f = fold(name).s; return KIND_RE.find(([, re]) => re.test(f))?.[0]; };

// ---- what it makes, sells, buys, carries or does ---------------------------------------------------------------------------
const THINGS: List = [
  ['cleaning of buildings', 'cleaning(?! products)|cleaners?|janitor\\w*|limpieza|limpeza|nettoyage|reinigung'], ['cleaning products', 'cleaning products|detergents?|productos de limpieza|produtos de limpeza|produits d\'entretien|reinigungsmittel'], ['paper', 'paper|papel|papier'],
  ['road transport', 'haulage|hauliers?|trucking|transport\\w*|truck transport|camiones|caminhoes|spedition'], ['refrigerated goods', 'chilled|refrigerat\\w*|frozen|cold chain|refrigerad\\w*|congelad\\w*|frigorifi\\w*|gekuhlt\\w*|tiefkuhl\\w*'], ['trucks', 'trucks?|lorr(?:y|ies)|camion(?:es)?|caminhao|camions?|lkw'], ['cars', 'cars?|autos?|coches?|carros?|voitures?'],
  ['freight', 'freight|shipping|flete\\w*|frete\\w*|fret|fracht'], ['parcels', 'parcels?|courier|paquetes|paqueteria|encomendas|colis|pakete?'], ['fuel', 'fuel|diesel|petrol|gasoline|gasolina|combustible\\w*|combustivel|carburant|kraftstoff'], ['laboratory analyses', '(?:lab|labs|laborator\\w*|laboratoire\\w*|labor)(?! (?:reagents?|consumables|equipment))'], ['water', 'water|aguas?|eaux?|wasser'], ['laboratory reagents', 'reagents?|reactivos?|reagentes?|reactifs?|reagenzien'],
  ['laboratory consumables', 'laboratory consumables|consumibles de laboratorio|laborbedarf'], ['books', 'books?|bookshop|bookstore|libros?|librer\\w*|livros?|livrar\\w*|livres?|librairie|bucher|buchhandlung'], ['stationery', 'stationery|papeler\\w*|papelar\\w*|papeterie|schreibwaren'], ['gifts and toys', 'gifts?|toys?|regalos|juguetes|brinquedos|presentes|cadeaux|jouets|geschenke|spielzeug'],
  ['lamps', 'lamps?|lights?|lighting|lampa\\w*|lamparas?|luminarias?|lampes?|leuchten|lampen'], ['furniture', 'furniture|muebles?|moveis|meubles?|mobel'], ['electronics', 'electronics?|phones?|computers?|electronica|eletronicos|electronique|elektronik'], ['clothes', 'cloth(?:es|ing)|garments?|fashion|ropa|roupas?|vetements?|kleidung|mode'], ['fabric', 'fabrics?|textiles?|telas|tecidos|tissus?|stoffe'], ['shoes and leather', 'shoes?|footwear|leather|zapatos|calzado|cuero|calcados|chaussures|cuir|schuhe|leder'],
  ['meat', 'meats?|butcher\\w*|carnes?|carnicer\\w*|viandes?|boucher\\w*|fleisch\\w*|chicken|pollo|beef|pork'], ['fish', 'fish|seafood|pescad\\w*|mariscos|peixes?|poissons?|fisch'], ['fruit', 'fruits?|frutas?|obst|apples?|berries'], ['vegetables', 'vegetables?|verduras?|hortalizas|legumes|gemuse'], ['dairy', 'dairy|milk|cheese|lacteos?|leche|quesos?|laticinios|leite|queijos?|laitier\\w*|lait|fromages?|molkerei|milch|kase'],
  ['flour and grain', 'flour|grains?|wheat|harinas?|trigo|granos?|farinhas?|farine|ble|mehl|getreide'], ['bread and cakes', 'bread|cakes?|baker\\w*|pan|pasteles|panader\\w*|paes|bolos|pain|gateaux|brot|kuchen'], ['coffee', 'coffee|cafe tostado|cafe en grano|kaffee'], ['wine, beer or spirits', 'wines?|beers?|brewer\\w*|spirits|vinos?|cervezas?|vinhos?|cervejas?|vins?|bieres?|wein|bier'], ['dry goods', 'dry goods|groceries|abarrotes|mantimentos|epicerie'], ['cooked meals', 'meals?|catering|comidas?|refeicoes|repas|fonda|restaurant\\w*'],
  ['packaging', 'packaging|boxes|bottles|envases|empaques?|embalagens?|emballages?|verpackung'], ['wood', 'wood|timber|madera|madeira|bois|holz'], ['steel and metal', 'steel|metals?|iron|acero|hierro|aco|acier|stahl|metall'], ['cement and building materials', 'cement|concrete|building materials|cemento|concreto|cimento|ciment|beton|baustoffe'], ['plastics', 'plastics?|plasticos?|plastiques?|kunststoff\\w*'], ['chemicals', 'chemicals?|quimicos?|chimiques?|chemikalien'], ['machines', 'machines?|machinery|equipment|maquinas?|maquinaria|equipos|equipamentos?|maschinen'], ['spare parts', 'spare parts|parts|repuestos|refacciones|pecas|pieces detachees|ersatzteile'],
  ['medicines', 'medicines?|drugs|medicamentos?|medicaments?|arzneimittel'], ['cosmetics', 'cosmetics?|soaps?|candles?|cosmeticos?|jabon\\w*|velas|cosmetiques?|kosmetik|kerzen'], ['flowers and plants', 'flowers?|plants?|flores|plantas|fleurs|plantes|blumen|pflanzen'], ['animals and feed', 'animals?|livestock|feed|ganado|piensos?|racao|betail|vieh|futter'], ['energy', 'electricity|energy|gas|energia|electricidad|energie|strom'],
  ['software', 'software|app|apps|hosting|cloud|programas|logiciels?'], ['repairs', 'repairs?|maintenance|reparacion\\w*|mantenimiento|reparos|manutencao|reparations?|entretien|reparatur\\w*|wartung'], ['printing', 'print\\w*|imprenta|impresion|grafica|imprimerie|druck\\w*'], ['advertising', 'advertis\\w*|marketing|publicidad\\w*|publicidade|publicite|werbung'], ['travel', 'travel|tours?|tourism|viajes|turismo|viagens|voyages|tourisme|reisen'], ['courses', 'courses?|training|classes|cursos|formacion|formation|kurse'],
  ['building work', 'build(?:er|ers|ing)s?(?! materials)|construct\\w*|obras?|chantiers?|bauarbeiten'], ['security', 'security|guards?|vigilancia|seguranca|securite|sicherheit'], ['laundry and linen', 'laundry|linen|lavander\\w*|blanchisserie|wascherei|wasche'],
];
const THING_RE = compile(THINGS);
export const THING_NAMES = THINGS.map(([k]) => k);
/** The things named in a few words of the owner, at most four. */
export function thingsIn(...texts: (string | undefined)[]): string[] {
  const f = fold(texts.filter(Boolean).join(' · ')).s;
  return THING_RE.filter(([, re]) => re.test(f)).map(([k]) => k).slice(0, 4);
}

// ---- where from -------------------------------------------------------------------------------------------------------------
const PLACES: List = [
  ['Asia', 'asia\\w*|china|chinese|chinois\\w*|chinesisch\\w*|india|vietnam|bangladesh|taiwan|japan|korea|turkey|turquia|shenzhen'], ['Europe', 'europ\\w*|germany|italy|spain|france|poland|netherlands|alemania|italia|espana|alemanha|espanha|italie|allemagne|spanien|italien'], ['North America', 'united states|usa|estados unidos|canada|mexico'],
  ['South America', 'brazil|brasil|argentina|chile|peru|colombia|ecuador'], ['Africa', 'africa|morocco|marruecos|kenya|egypt|south africa'], ['another country', 'abroad|import(?:s|ed|er|ers)?|overseas|extranjero|importad\\w*|estrangeiro|etranger|ausland'],
];
const PLACE_RE = compile(PLACES);
export const PLACE_NAMES = PLACES.map(([k]) => k);
export const placeIn = (...texts: (string | undefined)[]): string | undefined => { const f = fold(texts.filter(Boolean).join(' · ')).s; return PLACE_RE.find(([, re]) => re.test(f))?.[0]; };

/** «IE» -> «Ireland». Only a code of two letters that exists. */
export function countryName(code: string | undefined): string | undefined {
  if (!code || !/^[A-Z]{2}$/.test(code)) return undefined;
  try { const n = new Intl.DisplayNames(['en'], { type: 'region' }).of(code); return n && n !== code && n !== 'Unknown Region' ? n : undefined; } catch { return undefined; }
}
