# Motor de estrés de caja · v1.3.1

Usa Node 26 y PowerShell desde la carpeta que contiene `engine/`. Funciona sin paquetes ni red.

```powershell
node engine/cli.ts engine/tests/fixtures/bakery.json engine/tests/fixtures/events.json
foreach ($seed in 7,8,9,11,12,13) { node engine/cli.ts --random 500 $seed }
foreach ($seed in 7,8,9,21,22) { node engine/cli.ts --random-stress 6 $seed }
node engine/tests/uniform.ts
node engine/build.ts
node --test --test-isolation=none engine/tests/*.test.ts
node --single-threaded engine/tests/speed.ts
node --single-threaded engine/tests/search_speed.ts
node engine/tests/progress.ts
```

- `cli.ts` imprime la caja diaria. Acepta eventos o `{events,sales_path,opts:{H,grace_days,keep_going,context}}`. Sin senda usa unos. Los días sin saldo se escriben como `null`. Los lotes quedan en `tests/cross/`. Las semillas 7–9 conservan el formato anterior.
- `--random-stress` con 21 y 22 genera seis empresas por semilla y 200 rutas por empresa. Incluye la frontera de `protect`. El exportador añade `exact` hasta 512 planes. Estos lotes tienen 3⁶ = 729 por empresa.
- `src/index.ts` exporta la API. `types.ts` define y valida campos. `simulate.ts` liquida cada día y `simulate_reference.ts` sigue cada factura. `keep_going` conserva la primera quiebra y añade `short_days`, `deepest` y `recovered`.
- `rng.ts` genera números por índice. `blows.ts` sortea eventos y ventas. Para usar ventas propias, pasa `options.salesPath(p, out)` y llena los `ceil(H/30.4375)` meses del año simulado `p`, desde cero.
- `stress.ts` calcula supervivencia y bandas. `why.ts` reduce causas. `reverse.ts` busca escenarios y límites. `protect.ts` busca planes y ofrece `exact` hasta 4.096 combinaciones. `fees.ts` comprueba si varios precios comparten resultado.
- `build.ts` regenera `browser/`. Importa desde `./engine/browser/index.js` y llama a `stress(company, context, {library, paths:10000, seed:1})` con la biblioteca ya leída. Si la omites solo varían las ventas.
- Carga `browser/worker.js` como Worker de módulo. Envía `{id,op,company,context,options,protections}` o `{id,op:'cancel'}`. Para las cuatro operaciones, el Worker recibe ventas propias como tabla `options.salesPath[p][mes]`. Devuelve avance, resultado, cancelación o error.

[Ejemplos](tests/fixtures/README.md) · [Cuentas manuales](tests/hand.md) · [Resultados y pruebas](tests/results.md) · [Criterios de interpretación](QUESTIONS.md)
