# Citizens of the Reef

A phone-shaped web game. Players look at real Great Barrier Reef photo-quadrats and choose a coral growth form: Branching, Plating, Boulder, or Other coral. Boulder is the census name for mounding coral. Each label sinks a dive bar toward a 30 m drop-off and shows a short fact.

Photos and expert labels are from the Seaview Survey Photo-quadrat dataset (González-Rivero et al. 2020, Scientific Data, CC BY 3.0).

- Paper: https://doi.org/10.1038/s41597-020-00698-6
- Files: http://data.qld.edu.au/public/Q1281/
- Reef names: nearest named reef in the GBRMPA features layer (CC BY 4.0), within 15 km

The committed starter set is 10 photos and the expert points on them whose labels map to a growth form. Algae, sand and soft coral are not in this mode. A growth form with no point in a round can repeat a real expert point; the screen says Demo.

## Setup

```bash
npm install
npm run dev
```

Open the URL Vite prints. A wide window shows an iPhone frame. A narrow window is full screen.

```bash
npm run build
npm run preview
```

`npm run build` writes `dist/`. No environment variables and no API keys.

## Later deploy

A static host can serve `dist/`. On Vercel, the framework preset is Vite, the build is `npm run build`, and the output is `dist`. That step is not required to work on the app.

## Code map

- `src/App.tsx` shell, play round, capture sheet
- `src/logic.ts` scoring, growth-form mapping, rounds, badges, local save
- `src/screens.tsx` map, Reefdex, profile, community, store, leaderboard, impact
- `src/icons.tsx` growth-form shapes
- `public/survey/` and `public/crops/` starter images
- `public/data/manifest.json` sites, points, and label metadata
- `scripts/prepare_dataset.py` rebuilds the starter set from the Seaview zip if you already have the tables cached
- `docs/REQUIREMENTS.md` owner requests

Progress is stored in the browser under `cor-reef-v1`. There is no password and no server database in this MVP.

## Growth-form mapping

| Form | Seaview codes |
| --- | --- |
| Branching | ACR-BRA, ACR-HIP, POR-BRA |
| Plating | ACR-PE, ACR-TCD |
| Boulder (mounding) | FAV-MUS, POR-MASS |
| Other coral | ACR-OTH, OTH-HC, POCI, POR-ENC |

POR-ENC is encrusting Porites (for example P. lichen), not a table, so it stays in Other coral. Pocilloporidae is a family, not one shape, so it is Other coral too. Codes for algae, sand and soft coral are left out.
