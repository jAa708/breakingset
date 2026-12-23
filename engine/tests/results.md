# Comprobaciones del motor v1.3

Se usaron los comandos del [README](../README.md) en Node v26.15.1, sin red ni paquetes. Se ejecutó `node --test --test-isolation=none engine/tests/*.test.ts`. Pasaron **129 de 129 pruebas**, sin omisiones ni cancelaciones. El Worker de los módulos JavaScript se comprobó en un hilo independiente de Node. El motor Python y el modelo de ventas externo no estaban en la carpeta. La comparación numérica usa las dos implementaciones TypeScript.

## Saldos y compatibilidad

En `cross.test.ts` se cotejaron el motor rápido y la referencia por factura. Para cada saldo se calculó |a − b| / máx(|a|, |b|, ingreso diario), con cero cuando ambos son iguales, según S18. La tolerancia relativa es 10⁻⁶. Se comprobaron también los días de quiebra, reacción, mínimos y recuperación, los días cortos y el tramo sin saldo tras la confirmación.

| Casos | Cierres observados | Quiebras | Mayor diferencia relativa de caja | Mayor diferencia absoluta |
| --- | ---: | ---: | ---: | ---: |
| Semilla 7, índices 0–1.999 | 327.234 | 1.016 | 1,982044902267816 × 10⁻¹⁴ | 2,9103830456733704 × 10⁻¹⁰ |
| Semillas 11–14, 500 por semilla | 377.150 | 1.198 | 1,360817614947142 × 10⁻¹⁴ | 1,3096723705530167 × 10⁻¹⁰ |

Los máximos relativos corresponden al índice 1.565 de la semilla 7 y al 397 de la semilla 12. El total es 327.234 + 377.150 = **704.384 cierres**. Cada ruta aporta H días salvo si se detiene, cuando aporta `broke + grace_days`. En las rutas que continuaron se confirmó el mismo día de quiebra y el mismo tramo inicial de caja y deuda con la parada activada. Para deuda diaria, ventas, mínimos y profundidad, los máximos relativos de cada lote fueron 4,120021299084613 × 10⁻¹⁵ y 5,669950825385463 × 10⁻¹⁵.

Antes de cambiar el motor se reprodujeron los tres lotes antiguos. El código entregado estaba rotulado como v1.1. Los cambios de v1.2 en la búsqueda no intervienen en esas simulaciones individuales. El tamaño de los recortes de crédito era un campo sin efecto. De 422 + 405 + 387 = 1.214 recortes totales, 415 + 401 + 383 = 1.199 tenían otro valor. Al exportarlos se fijó `size` en 1 para expresar la misma operación bajo v1.3. Los resultados de los tres archivos anteriores se compararon directamente antes de sustituirlos.

`legacy.test.ts` conserva por semilla una huella SHA-256 de las entradas con ese ajuste y otra de los resultados anteriores sin ajuste. La segunda se calcula sobre dobles en el orden `broke, reacted, min_cash, min_cash_day, min_room, min_room_day, sales_total`, seguidos por ambos vectores completos de caja y deuda, incluidos los NaN. Los días nulos se representan con −1. Se verificaron los **1.500 resultados bit a bit** y la igualdad con valores predeterminados explícitos.

## Archivos reproducibles

`cli.ts --random 200 7` generó primero el lote de 200. Después se generaron los seis lotes definitivos de 500 casos. `cross.test.ts` volvió a calcular los objetos y la salida diaria del CLI. Los campos de cada caso son `company, events, sales_path, opts, result`.

| Archivo de tests/cross | Casos | Con keep_going | Cierres con saldo | Cortes parciales |
| --- | ---: | ---: | ---: | ---: |
| ts_7.json | 500 | 0 | 82.704 | 0 |
| ts_8.json | 500 | 0 | 79.750 | 0 |
| ts_9.json | 500 | 0 | 81.639 | 0 |
| ts_11.json | 500 | 250 | 95.435 | 516 |
| ts_12.json | 500 | 250 | 97.431 | 547 |
| ts_13.json | 500 | 250 | 93.220 | 497 |

Los lotes antiguos suman 244.093 cierres y los nuevos 286.086. Al importar `browser/index.js` en Node se reprodujeron los 3.000 resultados serializados, con 530.179 saldos. Los cortes parciales cuentan eventos de tamaño estrictamente entre cero y uno, incluso los posteriores a una quiebra.

Los tres archivos `ts_stress_<semilla>.json` contienen 3 × 6 × 200 = 3.600 rutas. El cruce verificó 10.930 eventos y 725 quiebras. Las 18 × 60 rutas de ejemplo dieron 352.880 saldos, con diferencia relativa máxima de 2,4046388659608016 × 10⁻¹⁵. Se verificaron además las causas y los escenarios de `reverse` por reproducción. En `paths.test.ts` se contrastaron los 10 × 20 = 200 uniformes de `uniform.json` con una implementación independiente en BigInt.

Las [cuentas manuales](hand.md) documentan los catorce golpes y las siete reglas de la sección 10. Para el importador se verificaron los 365 cierres contra cuatro tramos calculados por separado. Las ventas de septiembre a diciembre fueron 132.858 / 221.430 = 60 %. En la conciliación con todos los campos activos se verificaron los 91 cierres y los movimientos de deuda. La caja final fue 1.000 + 13.680 + 190 − 16.555,50 + 3.808 − 2.808 = −685,50.

## Búsqueda frente a enumeración exacta

`protect.test.ts` compara 30 problemas, cada uno con 3 × 2⁵ = 96 planes, 64 rutas y 120 días. La enumeración completa cubrió 30 × 96 = 2.880 planes. La búsqueda consideró 1.695 candidatos, incluidos los descartados por anticipado. Para cada problema se compararon los 13 presupuestos desde cero hasta el máximo.

Se obtuvo la mejor supervivencia en **386 de 390 presupuestos**. En los otros cuatro faltó una ruta superviviente de 64. La brecha máxima fue 100 / 64 = **1,5625 puntos porcentuales** y la media fue 4 × 1,5625 / 390 ≈ 0,0160 puntos. Es una medición sobre estos ejemplos.

| Semilla | Presupuestos | Niveles elegidos | Niveles del óptimo |
| --- | --- | --- | --- |
| 2 | 568 × 6/12 y 568 × 7/12 | 1,1,0,0,0,0 | 2,0,1,1,0,0 |
| 12 | 481 × 11/12 y 481 | 1,0,0,0,0,1 | 2,1,0,1,1,1 |

En otros seis problemas con las nuevas reglas, nueve planes y 64 rutas por plan se obtuvo la misma frontera que por enumeración. Se probó también el límite de 4.096 planes. En `fees.test.ts` se probaron 1.000 intervalos de precio. Para 252 hubo supervivencia y para 308 hubo quiebra en todo el intervalo según las cotas. Se verificaron 7 × (252 + 308) = 3.920 liquidaciones directas. En los 440 restantes el algoritmo requiere evaluar precios individuales.

## Rendimiento en un hilo

Se usó `node --single-threaded` en un Intel Core i9-14900HX. Cada fila presenta las tres ejecuciones completas de la versión final en orden y su mediana, incluida la primera. El cronómetro excluye el arranque, la carga de archivos y las verificaciones posteriores. La carga del equipo afecta a los tiempos. Antes de optimizar, una medición preliminar sin los campos dio una mediana de 1.923,8 ms. La versión final recalcula la suma de participaciones para inventario solo al perder o recuperar un cliente.

| Script y escenario | Tres tiempos en ms | Mediana en ms | Meta en ms |
| --- | --- | ---: | ---: |
| `speed.ts` · valores predeterminados | 630,0 · 869,3 · 730,7 | 730,7 | < 1.500 |
| `speed.ts` · opciones de v1.3 activas | 947,3 · 941,0 · 764,9 | 941,0 | < 1.500 |
| `search_speed.ts` · reverse con 90.000 de caja | 1.047,6 · 1.125,1 · 958,5 | 1.047,6 | < 2.000 |
| `search_speed.ts` · reverse con 190.000 de caja | 1.440,8 · 1.530,4 · 1.579,0 | 1.530,4 | < 2.000 |
| `search_speed.ts` · protect | 4.921,3 · 4.807,2 · 4.070,1 | 4.807,2 | < 8.000 |

- `speed.ts` adapta la fábrica a seis compradores, cuatro proveedores y 30 exposiciones. Una caja inicial de 5.000.000 hizo que todas las rutas llegaran al final. Cada ejecución de `stress` liquidó 10.000 × 365 = 3.650.000 días e incluyó el sorteo, los ejemplos, las bandas y la supervivencia. Se alternaron las dos configuraciones. En la segunda se activaron inventarios, anticipo, nómina vinculada, aviso, sustitución, crecimiento de gastos, impuestos, pagos programados, seguros diferenciados, recortes parciales y `keep_going`. La función de ventas personalizada generó el mismo proceso de §5.
- `search_speed.ts` usó 20 exposiciones en la fábrica. Se exploraron 20 × 19 / 2 = 190 pares en cada escenario. El primero arrojó 13 pares letales y 94 ternas mínimas letales. En el segundo ningún par fue letal, por lo que se probaron 12 × 11 × 10 / 6 = 220 ternas. De ellas, 25 fueron letales.
- Para la panadería se ofrecieron 14 grupos con tres niveles y la opción de omitir cada uno, lo que da 4¹⁴ = 268.435.456 planes posibles. `protect` consideró 3.753 candidatos y devolvió 11 puntos de frontera, con supervivencia entre 83,65 % y 92,95 %. Se volvieron a simular por separado los 11 × 2.000 = 22.000 caminos de los planes publicados sin usar las cotas de precio ni la poda. Todos coincidieron.

## Worker

`worker.test.ts` comprobó las cuatro operaciones del JavaScript generado, las tablas de ventas propias, la transferencia de los vectores, la cancelación, los errores y la reutilización. La primera actualización durante el trabajo en la prueba de cancelación llegó tras 44,2 ms. `progress.ts` midió por separado los intervalos de emisión en un puerto local con la fábrica de ejemplo. Se solicitaron 10.000 rutas para `stress` y `why`, la búsqueda determinista para `reverse` y 120 rutas para `protect`. El límite del encargo es 100 ms. Estas mediciones no cubren pausas ni demoras de entrega de un navegador real.

| Operación | Avisos | Mayor intervalo en ms |
| --- | ---: | ---: |
| stress | 23 | 47,82 |
| why | 23 | 47,76 |
| reverse | 11 | 48,22 |
| protect | 8 | 48,30 |
