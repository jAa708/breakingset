import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const R = process.argv[2], { loadSalesModel } = await import(pathToFileURL(R + '/modelo_ventas.js')), t0 = performance.now(), m = loadSalesModel(JSON.parse(fs.readFileSync(R + '/modelo_ventas.json', 'utf8'))), t1 = performance.now();
const T = JSON.parse(fs.readFileSync(R + '/casos_prueba.json', 'utf8')).cases; let bad = 0, worst = 0; const near = (a, b) => { const d = Math.abs(a - b) / Math.max(1, Math.abs(b)); worst = Math.max(worst, d); return d < 1e-6; };
for (const c of T) {
  const r = m.simulate(c.input), e = c.expected, K = r.near.length, all = m.simulate({ ...c.input, crisis: null, u: Array.from({ length: K }, (_, i) => (i + .5) / K) }).paths.map(p => p.slice(0, 12).reduce((a, b) => a + b, 0));
  const ok = [['L', 'gr', 'g3', 'v24'].every(k => near(r.traits[k], e.traits[k])), r.codes.join() === e.codes.join(), r.near.slice(0, 5).join() === e.first_neighbours.join() && r.near.at(-1) === e.last_neighbour, e.base.every((v, i) => near(r.base[i], v)), e.paths.every((p, i) => p.every((v, h) => near(r.paths[i][h], v))), near(all.reduce((a, b) => a + b, 0) / K, e.year_total_all_neighbours.mean)];
  if (ok.includes(false)) { bad++; console.log('FAILS', c.id, c.name, ok.join(' ')); }
}
const t2 = performance.now(); for (let i = 0; i < 50; i++) m.simulate({ ...T[0].input, u: Array.from({ length: 5000 }, Math.random) }); console.log(`${T.length - bad} of ${T.length} cases equal, largest relative difference ${worst.toExponential(1)} | load ${(t1 - t0).toFixed(0)} ms | 5,000 futures ${((performance.now() - t2) / 50).toFixed(0)} ms`);
