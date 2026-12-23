# Comprobaciones del motor v1.3.1

Se usaron los comandos del [README](../README.md) en Node v26.15.1, sin red ni paquetes. Se ejecutó `node --test --test-isolation=none engine/tests/*.test.ts`. Pasaron **139 de 139 pruebas**, sin omisiones ni cancelaciones. El Worker de los módulos JavaScript se comprobó en un hilo independiente de Node. El motor Python y el modelo de ventas externo no estaban en la carpeta. La comparación numérica usa las dos implementaciones TypeScript.

## Cambios de la ronda 4

Antes de sobrescribir los seis archivos se comparó cada objeto de entrada y cada resultado anterior con `crossCase(semilla, índice)` para los índices 0 a 499. Se mantuvieron todas las entradas. Los archivos 7, 8 y 9 regenerados conservaron sus huellas SHA-256 completas. Para las demás semillas se contaron las pérdidas con objetivo repetido en cada lista y las diferencias entre los resultados serializados.

| Semilla | Casos con pérdidas repetidas | Resultados que cambiaron | Cambios en el día de quiebra o su existencia |
| --- | ---: | ---: | ---: |
| 11 | 76 | 35 | 2 |
| 12 | 74 | 26 | 1 |
| 13 | 76 | 32 | 1 |

Los 35 + 26 + 32 = **93 cambios** corresponden a casos con pérdidas repetidas. Un segundo aviso ya no aplaza el vencimiento del primero. Los otros 1.500 − 93 = 1.407 casos mantuvieron su resultado. Esta cuenta compara las dos rondas de TypeScript. Los 128 desacuerdos citados por Claude en `REVISION.md` proceden de otra comparación, con Python, que queda por repetir con estos archivos.

## Saldos y compatibilidad

En `cross.test.ts` se cotejaron el motor rápido y la referencia por factura. Para cada saldo se calculó |a − b| / máx(|a|, |b|, ingreso diario), con cero cuando ambos son iguales, según S18. La tolerancia relativa es 10⁻⁶. Se comprobaron también los días de quiebra, reacción, mínimos y recuperación, los días cortos y el tramo sin saldo tras la confirmación.

| Casos | Cierres observados | Quiebras | Mayor diferencia relativa de caja | Mayor diferencia absoluta |
| --- | ---: | ---: | ---: | ---: |
| Semilla 7, índices 0–1.999 | 327.234 | 1.016 | 1,982044902267816 × 10⁻¹⁴ | 2,9103830456733704 × 10⁻¹⁰ |
| Semillas 11–14, 500 por semilla | 377.231 | 1.195 | 1,360817614947142 × 10⁻¹⁴ | 1,3096723705530167 × 10⁻¹⁰ |

Los máximos relativos corresponden al índice 1.565 de la semilla 7 y al 397 de la semilla 12. El total es 327.234 + 377.231 = **704.465 cierres**. Cada ruta aporta H días salvo si se detiene, cuando aporta `broke + grace_days`. En las rutas que continuaron se confirmó el mismo día de quiebra y el mismo tramo inicial de caja y deuda con la parada activada. Para deuda diaria, ventas, mínimos y profundidad, los máximos relativos de cada lote fueron 4,120021299084613 × 10⁻¹⁵ y 6,0431541646041745 × 10⁻¹⁵.

Antes de cambiar el motor se reprodujeron los tres lotes antiguos. El código entregado estaba rotulado como v1.1. Los cambios de v1.2 en la búsqueda no intervienen en esas simulaciones individuales. El tamaño de los recortes de crédito era un campo sin efecto. De 422 + 405 + 387 = 1.214 recortes totales, 415 + 401 + 383 = 1.199 tenían otro valor. Al exportarlos se fijó `size` en 1 para expresar la misma operación bajo v1.3. Los resultados de los tres archivos anteriores se compararon directamente antes de sustituirlos.

`legacy.test.ts` conserva por semilla una huella SHA-256 de las entradas con ese ajuste y otra de los resultados anteriores sin ajuste. La segunda se calcula sobre dobles en el orden `broke, reacted, min_cash, min_cash_day, min_room, min_room_day, sales_total`, seguidos por ambos vectores completos de caja y deuda, incluidos los NaN. Los días nulos se representan con −1. Se verificaron los **1.500 resultados bit a bit** y la igualdad con valores predeterminados explícitos.

## Archivos reproducibles

`cli.ts --random 200 7` generó primero el lote de 200. Después se generaron los seis lotes definitivos de 500 casos. `cross.test.ts` volvió a calcular los objetos y la salida diaria del CLI. Los campos de cada caso son `company, events, sales_path, opts, result`.

| Archivo de tests/cross | Casos | Con keep_going | Cierres con saldo | Cortes parciales |
| --- | ---: | ---: | ---: | ---: |
| ts_7.json | 500 | 0 | 82.704 | 0 |
| ts_8.json | 500 | 0 | 79.750 | 0 |
| ts_9.json | 500 | 0 | 81.639 | 0 |
| ts_11.json | 500 | 250 | 95.516 | 516 |
| ts_12.json | 500 | 250 | 97.431 | 547 |
| ts_13.json | 500 | 250 | 93.220 | 497 |

Los lotes antiguos suman 244.093 cierres y los nuevos 286.167. Al importar `browser/index.js` en Node se reprodujeron los 3.000 resultados, con 530.260 saldos. Los cortes parciales cuentan eventos de tamaño estrictamente entre cero y uno, incluso los posteriores a una quiebra.

Los archivos `ts_stress_<semilla>.json` de las semillas 7–9 contienen 3 × 6 × 200 = 3.600 rutas. El cruce verificó 10.930 eventos y 725 quiebras. Las 18 × 60 rutas de ejemplo dieron 352.880 saldos, con diferencia relativa máxima de 2,4046388659608016 × 10⁻¹⁵. Se verificaron además las causas y los escenarios de `reverse` por reproducción. En `paths.test.ts` se contrastaron los 10 × 20 = 200 uniformes de `uniform.json` con una implementación independiente en BigInt.

En las semillas 21 y 22, `cross.test.ts` reprodujo los objetos completos de §11. Las 2 × 6 × 200 = **2.400 rutas** tuvieron 12.466 eventos y 367 quiebras. Los 12 × 60 × 365 = 262.800 saldos de ejemplo dieron una diferencia relativa máxima de 3,580687802255623 × 10⁻¹⁵ frente a la referencia. Por separado se aplicaron los cambios de los 81 planes publicados y se liquidaron en JavaScript 81 × 200 = **16.200 rutas** sin poda ni cotas de precio. Coincidieron todos los costes y las supervivencias. Cada empresa tiene 6 grupos con 2 niveles y la opción de omitirlos, de modo que 3⁶ = 729 planes superan el máximo de 512 del intercambio. Se comprobó la inclusión de `exact` con 512 y su ausencia con 513.

Como control adicional se importó `browser/index.js` en Node y se compararon las cuatro operaciones con los resultados de las 12 empresas de las semillas 21 y 22. Todas coincidieron. Se reprodujo cada calendario de `reverse` con `simulateReference`, la senda de unos y las opciones originales. Se verificaron el día de quiebra, el mínimo de caja más crédito disponible y su fecha en 208 golpes individuales + 270 pares + 360 ternas = **838 calendarios**.

Las [cuentas manuales](hand.md) documentan los catorce golpes, las siete reglas de la sección 10 y las pérdidas repetidas de la sección 11. Para el importador se verificaron los 365 cierres contra cuatro tramos calculados por separado. Las ventas de septiembre a diciembre fueron 132.858 / 221.430 = 60 %. En la conciliación con todos los campos activos se verificaron los 91 cierres y los movimientos de deuda. La caja final fue 1.000 + 13.680 + 190 − 16.555,50 + 3.808 − 2.808 = −685,50.

## Búsqueda frente a enumeración exacta

`protect.test.ts` compara 30 problemas, cada uno con 3 × 2⁵ = 96 planes, 64 rutas y 120 días. La enumeración completa cubrió 30 × 96 = 2.880 planes. La búsqueda consideró 1.695 candidatos, incluidos los descartados por anticipado. Para cada problema se compararon los 13 presupuestos desde cero hasta el máximo.

Se obtuvo la mejor supervivencia en **386 de 390 presupuestos**. En los otros cuatro faltó una ruta superviviente de 64. La brecha máxima fue 100 / 64 = **1,5625 puntos porcentuales** y la media fue 4 × 1,5625 / 390 ≈ 0,0160 puntos. Es una medición sobre estos ejemplos.

| Semilla | Presupuestos | Niveles elegidos | Niveles del óptimo |
| --- | --- | --- | --- |
| 2 | 568 × 6/12 y 568 × 7/12 | 1,1,0,0,0,0 | 2,0,1,1,0,0 |
| 12 | 481 × 11/12 y 481 | 1,0,0,0,0,1 | 2,1,0,1,1,1 |

En otros seis problemas con las nuevas reglas, nueve planes y 64 rutas por plan se obtuvo la misma frontera que por enumeración. Se probó también el límite de 4.096 planes. En `fees.test.ts` se probaron 1.000 intervalos de precio. Para 252 hubo supervivencia y para 308 hubo quiebra en todo el intervalo según las cotas. Se verificaron 7 × (252 + 308) = 3.920 liquidaciones directas. En los 440 restantes el algoritmo requiere evaluar precios individuales.

## Rendimiento en un hilo

Se usó `node --single-threaded` en un Intel Core i9-14900HX. Cada fila presenta tres ejecuciones en orden y su mediana, incluida la primera. El cronómetro excluye el arranque, la carga de archivos y las verificaciones posteriores. En la primera serie de `search_speed.ts`, la mediana del escenario de 220 ternas superó la meta del script por 12,2 ms y la ejecución se detuvo antes de medir `protect`. Se repitió el script completo sin modificar el código ni los límites.

| Script y escenario | Tres tiempos en ms | Mediana en ms | Meta en ms |
| --- | --- | ---: | ---: |
| `speed.ts` · valores predeterminados | 810,7 · 1.013,9 · 928,5 | 928,5 | < 1.500 |
| `speed.ts` · opciones de v1.3 activas | 1.367,0 · 1.058,9 · 907,8 | 1.058,9 | < 1.500 |
| `search_speed.ts` · reverse con 90.000 de caja, serie 1 | 1.231,2 · 1.349,9 · 1.558,3 | 1.349,9 | < 2.000 |
| `search_speed.ts` · reverse con 190.000 de caja, serie 1 | 2.206,3 · 2.004,1 · 2.012,2 | 2.012,2 | < 2.000 |
| `search_speed.ts` · reverse con 90.000 de caja, serie 2 | 1.349,9 · 1.246,6 · 1.086,8 | 1.246,6 | < 2.000 |
| `search_speed.ts` · reverse con 190.000 de caja, serie 2 | 2.017,9 · 1.780,0 · 1.868,9 | 1.868,9 | < 2.000 |
| `search_speed.ts` · protect | 5.430,9 · 5.311,9 · 5.148,9 | 5.311,9 | < 8.000 |

- `speed.ts` adapta la fábrica a seis compradores, cuatro proveedores y 30 exposiciones. Una caja inicial de 5.000.000 hizo que todas las rutas llegaran al final. Cada ejecución de `stress` liquidó 10.000 × 365 = 3.650.000 días e incluyó el sorteo, los ejemplos, las bandas y la supervivencia. Se alternaron las dos configuraciones. En la segunda se activaron inventarios, anticipo, nómina vinculada, aviso, sustitución, crecimiento de gastos, impuestos, pagos programados, seguros diferenciados, recortes parciales y `keep_going`. La función de ventas personalizada generó el mismo proceso de §5.
- `search_speed.ts` usó 20 exposiciones en la fábrica. Se exploraron 20 × 19 / 2 = 190 pares en cada escenario. El primero arrojó 13 pares letales y 94 ternas mínimas letales. En el segundo ningún par fue letal, por lo que se probaron 12 × 11 × 10 / 6 = 220 ternas. De ellas, 25 fueron letales.
- Para la panadería se ofrecieron 14 grupos con tres niveles y la opción de omitir cada uno, lo que da 4¹⁴ = 268.435.456 planes posibles. `protect` consideró 4.026 candidatos y devolvió 11 puntos de frontera, con supervivencia entre 83,65 % y 92,95 %. Se volvieron a simular por separado los 11 × 2.000 = 22.000 caminos de los planes publicados sin usar las cotas de precio ni la poda. Todos coincidieron.

## Worker

`worker.test.ts` comprobó las cuatro operaciones del JavaScript generado, las tablas de ventas propias, la transferencia de los vectores, la cancelación, los errores y la reutilización. La primera actualización durante el trabajo en la prueba de cancelación llegó tras 40,9 ms. `progress.ts` midió por separado los intervalos de emisión en un puerto local con la fábrica de ejemplo. Se solicitaron 10.000 rutas para `stress` y `why`, la búsqueda determinista para `reverse` y 120 rutas para `protect`. El límite del encargo es 100 ms. Estas mediciones no cubren pausas ni demoras de entrega de un navegador real.

| Operación | Avisos | Mayor intervalo en ms |
| --- | ---: | ---: |
| stress | 23 | 48,81 |
| why | 27 | 47,75 |
| reverse | 12 | 57,71 |
| protect | 9 | 49,43 |
