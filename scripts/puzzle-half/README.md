# 퍼즐하프 — shape tools

The game: `src/components/puzzleHalf`, geometry `src/lib/half/geometry.ts` (whole numbers, exact), server
`supabase/migrations/20280101003200_puzzle_half.sql` (the same geometry in SQL; the server decides every score).

| File | What it does |
| --- | --- |
| `kit.py` | Outlines from formulas: union, difference, smoothing, simplifying to whole numbers in a 10000 × 10000 box |
| `draw.py` | Draws a list of designs into raw shapes (rings, name, skin) |
| `practice.py` | The open practice set → `src/lib/half/practice.ts` (`pool.ts practice`) |
| `grade.ts` | The difficulty of a shape, from its outline alone |
| `pool.ts` | Checks every shape, grades it, writes the practice file or a day list and its seed SQL |
| `geometry.test.ts` | Tests of the geometry |
| `server.trial.ts` | Tries the whole server on an empty database of one's own (`half_test`), everything rolled back |

```
node --import ./scripts/puzzle-cube/ts.mjs --test scripts/puzzle-half/geometry.test.ts
```

The day's shapes, their seed and the server's settings are private and never committed.

## Solo

솔로 serves every shape of the table (days, spares and the practice set), one at a time in random order. The difficulty of the
next shape is whatever comes. The shapes of today and tomorrow are held back.

A later batch (`pool.ts more`) only adds: new shapes after the last id, new days after the last day. What is scheduled stays.
Shapes may carry a painted picture (`half_shapes.art`, format in `src/components/puzzleHalf/shapeArt.ts`); the outline alone is what is measured.

## HELL

A few shapes in a table of their own (`half_hell_shapes`), never in the daily list or the solo count. Every opening is a try and is
turned to a random angle by the server (`half_spin`), so a remembered line is worth nothing. Every shape fits in a circle, so no
angle leaves the stage. Tries a day: config `hell_tries` (3 when not set); `hell_off` = 1 closes it.

## Difficulty

Computed, not judged by hand (`grade.ts`):

1. Take the three middles an eye would use: of the bounding box, of the convex hull, and the balance point.
2. Through each of them cut in 48 directions, and again a little to either side (a hand's slip).
3. **miss** = the mean error of the kindest quarter of the directions; **axis** = whether one direction is right from all
   three middles (a symmetry the eye can find).
4. **fuss** adds what is hard to weigh by eye: a sparse outline, holes, separate pieces, a long ragged edge.
5. score = (miss + fuss) × (1 − 0.65 × axis), cut into four levels by fixed limits.

## Country outlines

From Natural Earth (public domain), simplified; very small islands are left out. Countries whose outline depends on a
disputed border are not used.
