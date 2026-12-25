// Sixty short texts of owners, invented on 23 December 2026 before any rule about who buys and who sells was written.
// parties: [a piece of the name, b = buys from us / s = we buy from it, days of payment if the text gives them (0 = at once)]
// figures: every figure of the text, as it is written, so that a check can ask that each one is used or shown as not used.
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const P = (...x) => x.map(([name, side, days]) => ({ name, side: side === 'b' ? 'buys' : 'sells', ...(days === undefined ? {} : { days }) }))
const es = [
  ['Tengo una panadería en Palmira. Vendo 24 millones al mes. El hotel Las Ceibas me compra el 30% y me paga a 45 días. La harina se la compro a Molinos del Río, 5 millones al mes.', P(['Ceibas', 'b', 45], ['Molinos', 's']), ['24 millones', '30%', '45 días', '5 millones']],
  ['Somos un taller de costura. Facturamos 9.000 euros al mes. Una tienda de novias nos encarga la mitad del trabajo. Las telas nos las trae Textiles Abad y le pagamos a 30 días.', P(['tienda de novias', 'b'], ['Abad', 's', 30]), ['9.000 euros', 'la mitad', '30 días']],
  ['Hago quesos. A un restaurante del centro le vendo la cuarta parte de lo que produzco, me paga de contado. La leche me la vende un vecino, 1.800 al mes.', P(['restaurante', 'b', 0], ['vecino', 's']), ['la cuarta parte', '1.800']],
  ['Mi ferretería vende unos 60.000 al mes. El constructor Peralta me debe siempre dos meses y es el 22% de mis ventas. Los demás pagan al contado.', P(['Peralta', 'b', 60]), ['60.000', 'dos meses', '22%']],
  ['Lavandería. El 40% me lo manda el Hostal Marina, que paga cada 60 días. El detergente lo traigo de Químicos Roca, 700 al mes en efectivo.', P(['Marina', 'b', 60], ['Roca', 's', 0]), ['40%', '60 días', '700']],
  ['Vendo café tostado por internet. El café verde lo compro a una cooperativa del Huila, pago por adelantado 6 millones. Una cadena de oficinas me pide 3 millones cada mes.', P(['cooperativa', 's'], ['cadena de oficinas', 'b']), ['6 millones', '3 millones']],
  ['Tenemos una imprenta pequeña. La alcaldía nos compra el 35% y paga a 90 días. El papel viene de Papeles Nórdicos, 4.200 al mes.', P(['alcaldía', 'b', 90], ['Papeles', 's']), ['35%', '90 días', '4.200']],
  ['Soy electricista. Trabajo casi siempre para una inmobiliaria, dos tercios de lo que gano. Me paga a 30 días. El cable y las cajas me los fía Eléctricos Sur, 900 al mes.', P(['inmobiliaria', 'b', 30], ['Eléctricos Sur', 's']), ['dos tercios', '30 días', '900']],
  ['Vivero. Un ayuntamiento se lleva el 45% de las plantas. El sustrato me lo sirve Turbas Gómez y le pago a 15 días.', P(['ayuntamiento', 'b'], ['Turbas', 's', 15]), ['45%', '15 días']],
  ['Tengo una clínica veterinaria. Las vacunas se las compro a Zoovet, 2.300 al mes a 60 días. No tengo ningún cliente grande.', P(['Zoovet', 's', 60]), ['2.300', '60 días']],
  ['Fabrico muebles. Mi cliente más grande es Casa Lira, el 38%. Me paga a 75 días. La madera me la entrega Aserradero Pinar y se la pago al contado, 5.500 al mes.', P(['Lira', 'b', 75], ['Pinar', 's', 0]), ['38%', '75 días', '5.500']],
  ['Restaurante de barrio. Pescados Ulises me vende el pescado, 3.100 al mes, y me da ocho días para pagarle. Una empresa de al lado me compra 40 menús diarios.', P(['Ulises', 's', 8], ['empresa de al lado', 'b']), ['3.100', 'ocho días', '40 menús']],
  ['Agencia de viajes con 3 empleados. Un colegio nos contrata las excursiones, el 28% del año. Nos paga cuando termina el curso, a 120 días.', P(['colegio', 'b', 120]), ['3 empleados', '28%', '120 días']],
  ['Vendo flores. Le facturo a una funeraria 2.000 al mes y me paga el mismo día. Las rosas me las manda Flores Andinas, 1.200 al mes.', P(['funeraria', 'b', 0], ['Andinas', 's']), ['2.000', '1.200']],
  ['Taller de motos. Los repuestos me los despacha Motopartes, un 34% de lo que vendo se me va ahí. Tengo un préstamo con 8.000 pendientes y pago 350 al mes.', P(['Motopartes', 's']), ['34%', '8.000', '350']],
  ['Somos una granja de huevos. Dos supermercados nos quitan el 70% de la producción y pagan a 30 días. El pienso, 9.800 al mes, nos lo vende Piensos Duero.', P(['supermercados', 'b', 30], ['Duero', 's']), ['70%', '30 días', '9.800']],
  ['Academia de idiomas. Una multinacional paga las clases de su gente: es el 25% de lo que entra y tarda 60 días. Los libros los pido a una editorial, 400 al mes.', P(['multinacional', 'b', 60], ['editorial', 's']), ['25%', '60 días', '400']],
  ['Tengo una carnicería. Cobro en efectivo a todo el mundo menos al asador de la esquina, que me paga a los 15 días y se lleva una quinta parte.', P(['asador', 'b', 15]), ['15 días', 'una quinta parte']],
  ['Reparo computadores. El 50% del trabajo viene de un banco. Las piezas las importo de un mayorista en Miami y las pago antes de que lleguen, 7 millones al mes.', P(['banco', 'b'], ['mayorista', 's']), ['50%', '7 millones']],
  ['Hacemos uniformes. Un hospital nos hizo el 60% de los pedidos el año pasado; paga a 90 días. A la tejeduría le debemos siempre 45 días.', P(['hospital', 'b', 90], ['tejeduría', 's', 45]), ['60%', '90 días', '45 días']],
  ['Cervecería artesanal. La malta la compramos en Maltas Baviera, 2.900 al mes, a 30 días. Los bares del barrio nos compran casi todo y pagan al recibir.', P(['Baviera', 's', 30], ['bares', 'b', 0]), ['2.900', '30 días']],
  ['Soy fotógrafa. Una revista me encarga 1.500 al mes y me paga a 60 días. Pago 450 de alquiler del estudio.', P(['revista', 'b', 60]), ['1.500', '60 días', '450']],
  ['Tienda de bicicletas. Mi proveedor es Ruedas Norte, me deja pagar a 60 días. Le compro 12.000 al mes. En agosto vendo el doble.', P(['Ruedas', 's', 60]), ['60 días', '12.000', 'el doble']],
  ['Tenemos una empresa de limpieza de 11 personas. La universidad es el 48% de los ingresos y nos paga a 80 días. Productos Clarín nos surte, 1.100 al mes.', P(['universidad', 'b', 80], ['Clarín', 's']), ['11 personas', '48%', '80 días', '1.100']],
  ['Vendo miel. Una tienda gourmet me coge 200 frascos al mes y me liquida a fin de mes. Los frascos me cuestan 300 al mes en Vidrios Luna.', P(['tienda gourmet', 'b'], ['Luna', 's']), ['200 frascos', '300']],
  ['Transporte de mercancía con 4 camiones. Cementos del Valle nos da el 55% de los viajes, a 60 días. El diésel lo cargamos en Estación Oriente, 18 millones, de contado.', P(['Cementos', 'b', 60], ['Oriente', 's', 0]), ['4 camiones', '55%', '60 días', '18 millones']],
  ['Pinto casas. La constructora Vega me tiene ocupado el 65% del tiempo. Pinturas Iris me vende a crédito, 30 días, unos 800 al mes.', P(['Vega', 'b'], ['Iris', 's', 30]), ['65%', '30 días', '800']],
  ['Panadería. Las cafeterías del centro nos compran el 33% y pagan cada semana. Los del mostrador pagan en efectivo. Gastamos 2.500 en harina con Harinera Sol.', P(['cafeterías', 'b', 7], ['Harinera', 's']), ['33%', '2.500']],
  ['Alquilo sillas para eventos. Un salón de bodas me alquila todos los fines de semana, es el 42%. Tengo 6.000 en el banco.', P(['salón', 'b']), ['42%', '6.000']],
  ['Peluquería. Compro los tintes a Color Pro por 650 al mes. Todos los clientes pagan en el momento.', P(['Color Pro', 's']), ['650']],
  ['Hago páginas web. Le cobro 2.400 al mes a una clínica dental, que paga a 30 días. El servidor me cuesta 90 al mes con Nube Clara.', P(['clínica', 'b', 30], ['Nube Clara', 's']), ['2.400', '30 días', '90']],
  ['Exporto aguacate. Un importador de Holanda se queda con el 80% y me gira a 45 días. Los fertilizantes son de Agrosol, 11 millones al mes.', P(['importador', 'b', 45], ['Agrosol', 's']), ['80%', '45 días', '11 millones']],
  ['Tengo un gimnasio con 300 socios. Las máquinas las tengo en leasing con Fitrent, 1.400 al mes. Una empresa paga la cuota de 50 empleados.', P(['Fitrent', 's'], ['empresa', 'b']), ['300 socios', '1.400', '50 empleados']],
  ['Mermeladas caseras. El hotel Miralto me hace pedidos por 3.500 cada mes y me los abona a 30 días; a Frutas Lola le compro la fruta, 1.300, y le pago el mismo día.', P(['Miralto', 'b', 30], ['Lola', 's', 0]), ['3.500', '30 días', '1.300']],
  ['Cerrajería. La mitad de las llamadas vienen de una aseguradora que paga a los dos meses. Lo demás es gente de la calle, al contado.', P(['aseguradora', 'b', 60]), ['La mitad', 'dos meses']],
  ['Escuela de música. El municipio nos subvenciona 1.900 al mes. Los instrumentos se los alquilamos a Sonora por 500.', P(['Sonora', 's']), ['1.900', '500']],
  ['Vendemos pescado al por mayor. Mercado Azul nos deja 30.000 al mes, a 21 días. Compramos en la lonja, 19.000 al mes, y ahí se paga al contado.', P(['Mercado Azul', 'b', 21], ['lonja', 's', 0]), ['30.000', '21 días', '19.000']],
  ['Confección de bolsos. Mi mejor cliente, una boutique de Lyon, compra 4.000 al mes. Mi peor dolor es Cueros Mena: subió precios un 12% y me exige pago al contado.', P(['boutique', 'b'], ['Mena', 's', 0]), ['4.000', '12%']],
  ['Asesoría contable. Un grupo hotelero nos paga 5.200 al mes, a 30 días, casi un tercio de todo. El programa de contabilidad nos lo cobra Softconta, 260 al mes.', P(['grupo hotelero', 'b', 30], ['Softconta', 's']), ['5.200', '30 días', 'un tercio', '260']],
  ['Tengo una dulcería. Le entrego a tres colegios, juntos son el 27%, y me pagan a 40 días. El azúcar se lo compro a Ingenio Central, 2 millones.', P(['colegios', 'b', 40], ['Ingenio', 's']), ['27%', '40 días', '2 millones']]
]
const en = [
  ['I run a small bakery. We sell about 21,000 a month. A chain of coffee shops buys a third of it and pays after 45 days. Flour comes from Hilltop Mills, 3,400 a month.', P(['coffee shops', 'b', 45], ['Hilltop', 's']), ['21,000', 'a third', '45 days', '3,400']],
  ['Print shop. City hall is 40% of our work and takes 90 days to pay. We buy paper from Norden Paper, 5,000 a month, on 30 day terms.', P(['City hall', 'b', 90], ['Norden', 's', 30]), ['40%', '90 days', '5,000', '30 day']],
  ['I groom dogs. Shampoo and bits cost me 700 a month from PetSupply. Everybody pays on the spot.', P(['PetSupply', 's']), ['700']],
  ['We make furniture. Oak & Co sells us the timber, 6,200 a month, cash on delivery. One hotel group orders 35% of what we make.', P(['Oak', 's', 0], ['hotel group', 'b']), ['6,200', '35%']],
  ['Cleaning company with 9 staff. The university gives us half of our income and pays in 60 days.', P(['university', 'b', 60]), ['9 staff', 'half', '60 days']],
  ['I sell honey to a deli chain, 2,100 a month, they settle after 30 days. Jars are bought from Glasswise for 300.', P(['deli chain', 'b', 30], ['Glasswise', 's']), ['2,100', '30 days', '300']],
  ['Bike shop. My main supplier is Northwheel; I owe them for 60 days, around 12,000 every month. In December we sell double.', P(['Northwheel', 's', 60]), ['60 days', '12,000', 'double']],
  ['Small brewery. We sell to the pubs nearby and they pay cash. Malt from Bavaria Malts runs at 2,900 a month, due in 14 days.', P(['pubs', 'b', 0], ['Bavaria', 's', 14]), ['2,900', '14 days']],
  ['Garage. An insurer sends me 45% of the repairs and drags its feet for 75 days. Parts are 31% of sales, all through AutoDepot.', P(['insurer', 'b', 75], ['AutoDepot', 's']), ['45%', '75 days', '31%']],
  ['Freelance photographer. A magazine pays me 1,500 a month. Studio rent is 450.', P(['magazine', 'b']), ['1,500', '450']],
  ['We grow plants. The council takes a quarter of them and pays upfront. Compost is delivered by Peatline, 800 a month.', P(['council', 'b', 0], ['Peatline', 's']), ['a quarter', '800']],
  ['Language school. A software firm buys 25% of our classes, invoiced monthly, paid 30 days later. We order books from Lantern Press, 400 a month.', P(['software firm', 'b', 30], ['Lantern', 's']), ['25%', '30 days', '400']],
  ['Butcher. The grill on the corner owes me for two weeks at a time and is one fifth of sales. Everyone else pays cash.', P(['grill', 'b', 14]), ['two weeks', 'one fifth']],
  ['I fix computers. Half the jobs come from one bank. The parts I import from a wholesaler in Shenzhen, 1,900 a month, paid before they ship.', P(['bank', 'b'], ['wholesaler', 's']), ['Half', '1,900']],
  ['Event chairs for hire. A wedding venue rents from us every weekend, 42% of the year. We have 6,000 in the bank and a loan of 15,000, paying 410 a month.', P(['wedding venue', 'b']), ['42%', '6,000', '15,000', '410']],
  ['Fish wholesaler. BlueMarket brings in 30,000 a month at 21 days. We buy at the auction, 19,000, and pay there and then.', P(['BlueMarket', 'b', 21], ['auction', 's', 0]), ['30,000', '21 days', '19,000']],
  ['Accountants, 4 of us. A hotel group pays us 5,200 a month. Our software is from Ledgerly at 260.', P(['hotel group', 'b'], ['Ledgerly', 's']), ['4 of us', '5,200', '260']],
  ['Uniforms. The hospital placed 60% of the orders last year and pays at 90 days. We owe the weaver 45 days.', P(['hospital', 'b', 90], ['weaver', 's', 45]), ['60%', '90 days', '45 days']],
  ['Sweets and chocolate. We deliver to three schools, together 27%, and they pay us in 40 days. Sugar: Central Mill, 2,000 a month.', P(['schools', 'b', 40], ['Central Mill', 's']), ['27%', '40 days', '2,000']],
  ['Haulage, 4 trucks. A cement plant is 55% of our trips. Diesel is 18,000 a month at Eastgate Fuel, card at the pump.', P(['cement plant', 'b'], ['Eastgate', 's']), ['4 trucks', '55%', '18,000']]
]
// The wordings that two visitors tried in the page (findings B1, B5, B30 and K4), kept apart: the rules were written knowing them.
const known = [
  ['es', 'Tengo una panadería y vendo 18.000 al mes. Una cadena de cafeterías me compra la tercera parte, el 33%. Los demás me pagan de contado. Harina, mantequilla y lo demás me cuestan 7.400 al mes.', P(['cafeter', 'b']), ['18.000', 'la tercera parte', '33%', '7.400']],
  ['es', 'Tengo una panadería y vendo 18.000 al mes. Una cadena de cafés me compra el 33% y me paga tarde. Los demás me pagan de contado.', P(['caf', 'b']), ['18.000', '33%']],
  ['es', 'Tengo una panadería y vendo 18.000 al mes. Le vendo el 33% a una cadena de cafeterías. Los demás me pagan de contado.', P(['cafeter', 'b']), ['18.000', '33%']],
  ['es', 'Peluquería canina. Entran 5.200 al mes. Champús y material, 700 al mes. Luz, 180 cada 60 días. El 15% viene de una residencia de perros. Debo 12.000 de la reforma y pago 400 al mes.', P(['residencia', 'b']), ['5.200', '700', '180', '60 días', '15%', '12.000', '400']]
]
const own = [...es.map(x => ['es', ...x]), ...en.map(x => ['en', ...x])]
for (const [lang, text, , figures] of [...own, ...known]) for (const f of figures) if (!text.includes(f)) throw new Error(`«${f}» is not in: ${text}`)
for (const [, text, parties] of [...own, ...known]) for (const p of parties) if (!text.includes(p.name)) throw new Error(`«${p.name}» is not in: ${text}`)
const n = { es: 0, en: 0 }, lines = own.map(([lang, text, parties, figures]) => ({ id: `${lang}-${String(++n[lang]).padStart(2, '0')}`, lang, text, parties, figures }))
const at = name => fileURLToPath(new URL(name, import.meta.url))
writeFileSync(at('texts.jsonl'), lines.map(x => JSON.stringify(x)).join('\n') + '\n')
writeFileSync(at('visitors.jsonl'), known.map(([lang, text, parties, figures], i) => JSON.stringify({ id: `seen-${i + 1}`, lang, text, parties, figures })).join('\n') + '\n')
const all = lines.flatMap(x => x.parties)
console.log(n, 'parties', all.length, 'buy', all.filter(p => p.side === 'buys').length, 'sell', all.filter(p => p.side === 'sells').length, 'with days', all.filter(p => p.days !== undefined).length, 'at once', all.filter(p => p.days === 0).length, 'figures', lines.flatMap(x => x.figures).length)
