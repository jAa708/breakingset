# Monthly sales model: specification

Files: `modelo_ventas.json` (1.56 MB, all the numbers), `modelo_ventas.js` (reference for browser and Node, no dependencies), `scripts/ref.py` (second version in Python), `casos_prueba.json` (20 cases), `sectores.json` (shapes of the year, noise and crisis by sector).

## What it does
Input: the last 12 to 36 months of sales of a company. Output: as many possible futures of 24 months as asked for. Each future is a stretch that a real business lived, applied to the level and the shape of the year of the visitor's company. It chooses among the 200 stretches whose business looked most like the visitor's at the start.

## File
| Field | Meaning |
|---|---|
| `normal`, `crisis` | two libraries. `n` paths; `paths` base64 of n x 24 bytes; `traits` base64 of n x 3 bytes (gr, g3, v24); `source` one byte (index in `sources`); `closed` one byte: month of the path in which that business stopped selling for good, 0 = it did not |
| byte of a path | 0 = month without sales; 1 to 255: multiplier = 0.02 x exp((c - 1) / 254 x ln(8 / 0.02)). Rounding error up to 1.2 % |
| `mean`, `sd`, `clip`, `trait_levels` | to code the three traits |
| `v24_from_v12`, `presets` | for companies with little or no history |

`normal`: 35,914 paths (25,115 bars and restaurants of Texas; 8,310 listed companies of Taiwan; 1,499 car-service companies of New York, in trips; 990 liquor stores of Oregon). Months from March 2020 to June 2021 are out. `crisis`: 4,430 paths whose month 1 is March 2020 (3,500, 819 and 111; source 3 does not exist here).

## Steps
Notation: y1 = last 12 months, y0 = the 12 before, null = unknown month (left out of averages), 0 = no sales. L = average of y1. f = 0.02 L. clip(x, a, b) limits x.

1. **Traits**
   - gr = ln clip(average of the last 3 months / L, 0.05, 20)
   - with 24 months or more and at least 11 known months in y0:
     g3 = ln clip(average of the last 3 / max(average of the same 3 one year before, f), 0.05, 20);
     v24 = standard deviation (dividing by n) of the 12 values clip(ln(max(y1, f) / max(y0, f)), -2, 2)
   - with less: g3 = `mean.g3`; v12 = standard deviation of the 11 differences of ln(max(y1, f) / L), divided by the square root of 2; v24 = exp(a + b ln max(0.01, v12))
2. **Code** each trait: floor((clip((x - mean) / sd, -3, 3) + 3) / 6 x 250 + 0.5).
3. **Neighbours**: squared distance between codes (whole numbers); the 200 smallest; ties go to the lower position in the file. The list stays ordered by distance and position.
4. **Base** (a normal month), h = 1..24: own = y1[(h - 1) mod 12] / L (if unknown, the common shape); common = shape of the sector for that calendar month (12 numbers, January to December, average 1; all 1 if the sector is unknown); base = L x max(0.05, 0.75 own + 0.25 common).
5. **Each future** uses one number u in [0, 1): path = neighbour[floor(200 u)]; sales in month h = base x multiplier.
   Using u = (i + 0.5) / 200 for i = 0..199 takes each neighbour once: the best option for percentages.
6. **Common crisis from month s** (optional): another number u2 chooses among the 200 nearest crisis paths of the chosen source (all of them if there are fewer). From month s on, multiplier = crisis[h - s + 1] x d, at most 8; d = average of the normal multipliers of the three months before s, between 0.3 and 3 (1 if s = 1). Joining the two paths this way is an assumption, not measured.
7. No monthly history: 12 equal months plus a preset (`calm`, `typical`, `bumpy`) or the `noise` of the sector in `sectores.json` as v24.

## Rules of use
- Closed businesses: from the month of closing on, the path keeps the median of the three multipliers before. Closing is NOT a zero in the path: whether the company closes must come from its cash. `closed` is there for whoever wants to show it.
- Values are nominal: they carry the inflation of their years.
- The two libraries must not be mixed silently. How often a common crisis comes is not in these data (one in 19 years); it needs its own source.
- Sales can also move with the whole sector: the exam missed a common slow fall of 3 % in the first year and 7 % in the second. Offer a «sector trend» control that multiplies the base.
- Say it on screen: «drawn from what happened to real businesses», never «forecast».

## Test
`node scripts/16_probar_js.mjs <folder>` compares the browser version with the 20 cases: 20 of 20 equal, largest relative difference 3.6e-11. In Node, 5,000 futures take 30 to 50 ms (loading, 7 ms). It was not timed in a browser or on a phone.
