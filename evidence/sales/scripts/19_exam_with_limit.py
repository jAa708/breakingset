"""The exam of round 2 again, with a limit on what a month can sell: the same businesses, the same futures and the same draws as script 09, part 1, row b.
Only the simulated months over LIMIT times their normal month are lowered to it; the real futures are not touched. python 19_exam_with_limit.py FOLDER_OF_THE_DATA"""
import runpy, sys
sys.argv = [sys.argv[0], sys.argv[1], 'none']
G = runpy.run_path(__file__.replace('19_exam_with_limit.py', '09_examen_r2.py')); np = G['np']; FN, FT = G['FN'], G['FT']
s = G['m_real'](FN, FT, G['S']); b = FT['b'][:, None, :]; m = np.clip(FT['m'], 0, None)
print('test', len(FT['L']), 'futures of', len(np.unique(FT['j'])), 'businesses')
for lim in (np.inf, 2.0, 1.75, 1.5, 1.25): G['sc'](np.minimum(s, lim * b), f'real paths, limit {lim}')
seen = FT['seen'][:, :12]; r = m[:, :12]
print('REAL months of the first year over', {k: f'{100 * (r[seen] > k).mean():.2f} %' for k in (1.25, 1.5, 1.75, 2.0)}, '| simulated over', {k: f'{100 * ((s / b)[:, :, :12] > k).mean():.2f} %' for k in (1.25, 1.5, 1.75, 2.0)})
print('mean multiplier, first year: real', round(float(r[seen].mean()), 3), '| simulated', {str(k): round(float(np.minimum((s / b)[:, :, :12], k).mean()), 3) for k in (np.inf, 2.0, 1.75, 1.5, 1.25)})
y = r.mean(1); full = seen.all(1); z = (s / b)[:, :, :12]
print('years 20 % over normal: real', f'{100 * (y[full] > 1.2).mean():.1f} %', '| simulated', {str(k): f'{100 * (np.minimum(z, k).mean(2) > 1.2).mean():.1f} %' for k in (np.inf, 1.5)}, '| 50 % over: real', f'{100 * (y[full] > 1.5).mean():.2f} %', '| simulated without limit', f'{100 * (z.mean(2) > 1.5).mean():.2f} %')
