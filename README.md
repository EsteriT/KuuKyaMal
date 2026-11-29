# SwimCoach

A static swimming how-to guide and reference for every level, from first swim to experienced. See `coordination.md` for the full plan.

## Commands
- `npm run data`: check the content in `content/` and write it out to `public/data/` (Python 3, no packages needed)
- `npm run dev`: start the local dev server
- `npm test`: test the generated data
- `npm run build`: data, then typecheck, then the production build in `dist/`

## Where things live
- `content/*.json`: hand-written strokes, drills and sources. **Edit content here.**
- `scripts/build_data.py`: runs the integrity checks, finds similar drills (TF-IDF) and writes the JSON
- `src/types/swim.ts`: the shared data types. The build script reads its enums so the two can't drift apart.
- `public/data/`: generated files. Don't edit them by hand.
