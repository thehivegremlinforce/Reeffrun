# Citizens of the Reef

A phone-first game for labelling real Great Barrier Reef photo-quadrats from the XL Catlin Seaview Survey.

Photos and expert labels are from González-Rivero et al. 2020, *Scientific Data*, CC BY 3.0.  
Data: <http://data.qld.edu.au/public/Q1281/>  
Paper: <https://doi.org/10.1038/s41597-020-00698-6>

The starter set in `public/` is 10 photo-quadrats, 50 expert points and 10 new unlabelled points, plus coordinates for 261 GBR surveys. Reef names are the nearest named reef in the GBRMPA features layer (CC BY 4.0), within 15 km.

## Run

```bash
npm install
npm run dev
```

Open the URL Vite prints. Wide screens show an iPhone frame. A phone uses the full screen.

## Deploy on Vercel Hobby ($0)

Import this repo. Framework preset: Vite. Build command: `npm run build`. Output: `dist`. No environment variables are required for this version. Answers stay in `localStorage` on each device.

Rebuild the starter images with `python3 scripts/prepare_dataset.py` only if you already have the Seaview tables cached. The committed images are enough to run the app.
