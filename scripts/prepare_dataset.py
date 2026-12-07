#!/usr/bin/env python3
"""Build a small starter set from the Seaview Survey Pacific Australia release.

Source (CC BY 3.0, as stated by Gonzalez-Rivero et al. 2020, Scientific Data):
  http://data.qld.edu.au/public/Q1281/
Tables used:
  tabular-data/annotations_PAC_AUS.csv
  tabular-data/seaviewsurvey_surveys.csv
  tabular-data/seaviewsurvey_labelsets.csv
Images:
  annotated-images/PAC_AUS.zip  (only the quadrats this script selects)

Reef names:
  GBRMPA Great Barrier Reef Features, CC BY 4.0.
  Nearest named reef centroid within 15 km.

The script expects those files already downloaded when --cache is set.
It can also download them itself.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import math
import random
import struct
import urllib.request
import zlib
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
ZIP_URL = "http://data.qld.edu.au/public/Q1281/annotated-images/PAC_AUS.zip"
TABLE_URL = "http://data.qld.edu.au/public/Q1281/tabular-data.zip"
REEF_URL = "https://opendata.arcgis.com/datasets/766453f301e34deaa059c94098b9164e_31.csv"
UA = {"User-Agent": "CitizensOfTheReef/dataset-prep (educational; CC BY attribution in the app)"}

BROADS = [
    {
        "id": "hard",
        "name": "Hard coral",
        "tip": "Stony skeleton. Solid coral shape.",
        "more": "Hard coral in the Seaview Pacific Australia label set: Acroporidae, Pocilloporidae, Poritidae, Favidae-Mussidae and other hard corals.",
    },
    {
        "id": "soft",
        "name": "Soft coral",
        "tip": "Fleshy coral, no stony skeleton.",
        "more": "Soft coral in this label set: Alcyoniidae, sea fans and plumes, and other soft corals.",
    },
    {
        "id": "matrix",
        "name": "Algal matrix",
        "tip": "Short algal film, 1 cm or less.",
        "more": "Epilithic algal matrix and turf. The Seaview description: multi-specific algal assemblage smothering the reef surface, 1 cm or less in height.",
    },
    {
        "id": "macro",
        "name": "Macroalgae",
        "tip": "Upright algae, taller than 1 cm.",
        "more": "Upright macroalgae greater than 1 cm in height (all genera and species). Seaview code MALG.",
    },
    {
        "id": "cca",
        "name": "Crustose algae",
        "tip": "Pink crust stuck flat to rock.",
        "more": "Crustose coralline algae. Seaview code CCA.",
    },
    {
        "id": "sand",
        "name": "Sand",
        "tip": "Loose sand, not a living mat.",
        "more": "Sand. Unconsolidated reef sediment. Seaview code Sand.",
    },
    {
        "id": "other",
        "name": "Other",
        "tip": "Sponge, clam, water or other.",
        "more": "Other sessile invertebrates, mobile invertebrates, open water, or the expert label Other.",
    },
]

BROAD_OF = {
    "ACR-BRA": "hard",
    "ACR-HIP": "hard",
    "ACR-OTH": "hard",
    "ACR-PE": "hard",
    "ACR-TCD": "hard",
    "FAV-MUS": "hard",
    "OTH-HC": "hard",
    "POCI": "hard",
    "POR-BRA": "hard",
    "POR-ENC": "hard",
    "POR-MASS": "hard",
    "ALC-SF": "soft",
    "GORG": "soft",
    "OTH-SF": "soft",
    "DSUB": "matrix",
    "Turf": "matrix",
    "Turfsa": "matrix",
    "MALG": "macro",
    "MAENR": "macro",
    "CCA": "cca",
    "Sand": "sand",
    "OTH-SINV": "other",
    "MOB-INV": "other",
    "WATER": "other",
    "Other": "other",
}

ALIAS = {"Unc": "DSUB"}

EXTRA_COPY = {
    "WATER": (
        "Water",
        "Expert code WATER. The Pacific Australia label-set table has no description sentence for this code. It is rare because most points fall on the reef, not open water.",
    ),
    "MOB-INV": (
        "Mobile invertebrates",
        "Expert code MOB-INV. The Pacific Australia label-set table has no description sentence for this code. 11 points carry it in the manual set.",
    ),
    "Other": (
        "Other",
        "Expert code Other. The Pacific Australia label-set table has no description sentence for this code.",
    ),
    "MAENR": (
        "Macroalgae encrusting red",
        "Expert label name: Macroalgae Encrusting red. The published description field repeats the upright macroalgae sentence, so that sentence is not shown here as a fact about this code.",
    ),
}


def canon(code: str) -> str:
    return ALIAS.get(code, code)


def tier_for(share: float) -> str:
    if share >= 0.05:
        return "common"
    if share >= 0.02:
        return "uncommon"
    if share >= 0.005:
        return "rare"
    if share >= 0.0005:
        return "epic"
    return "legendary"


def region_for(lat: float) -> str:
    # App sampling bands, not legal GBRMPA boundaries.
    if lat >= -14.5:
        return "far-northern"
    if lat >= -17.5:
        return "northern"
    if lat >= -20.5:
        return "central"
    return "southern"


def hav(lat1, lon1, lat2, lon2) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(min(1.0, a)))


def fetch(url: str, start: int | None = None, end: int | None = None) -> bytes:
    headers = dict(UA)
    if start is not None:
        headers["Range"] = f"bytes={start}-{end}"
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=180) as res:
        return res.read()


def zip_index(cache: Path) -> dict:
    path = cache / "pac_aus_index.json"
    if path.exists():
        return json.loads(path.read_text())
    req = urllib.request.Request(ZIP_URL, method="HEAD", headers=UA)
    with urllib.request.urlopen(req, timeout=60) as res:
        size = int(res.headers["Content-Length"])
    tail = fetch(ZIP_URL, size - 65535, size - 1)
    idx = tail.rfind(b"PK\x05\x06")
    cd_size, cd_off = struct.unpack_from("<II", tail[idx : idx + 22], 12)
    blob = fetch(ZIP_URL, cd_off, cd_off + cd_size - 1)
    entries = {}
    p = 0
    while p + 46 <= len(blob) and blob[p : p + 4] == b"PK\x01\x02":
        method = struct.unpack_from("<H", blob, p + 10)[0]
        comp, uncomp = struct.unpack_from("<II", blob, p + 20)
        name_len, extra_len, comment_len = struct.unpack_from("<HHH", blob, p + 28)
        local_off = struct.unpack_from("<I", blob, p + 42)[0]
        name = blob[p + 46 : p + 46 + name_len].decode("utf-8", "replace")
        entries[name] = [method, comp, uncomp, local_off]
        p += 46 + name_len + extra_len + comment_len
    path.write_text(json.dumps(entries))
    return entries


def read_zip_entry(meta) -> bytes:
    method, comp, _uncomp, local_off = meta
    head = fetch(ZIP_URL, local_off, local_off + 512)
    name_len, extra_len = struct.unpack_from("<HH", head, 26)
    data_off = local_off + 30 + name_len + extra_len
    data = fetch(ZIP_URL, data_off, data_off + comp - 1)
    if method == 0:
        return data
    if method == 8:
        return zlib.decompress(data, -15)
    raise RuntimeError(f"zip method {method}")


def load_reefs(cache: Path):
    path = cache / "gbr-features.csv"
    if not path.exists():
        path.write_bytes(fetch(REEF_URL))
    reefs = []
    with path.open(newline="", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            if (row.get("FEAT_NAME") or "").strip() != "Reef":
                continue
            name = (row.get("GBR_NAME") or "").strip()
            if not name or name.upper().startswith("U/N"):
                continue
            try:
                reefs.append((name, float(row["X_COORD"]), float(row["Y_COORD"])))
            except ValueError:
                continue
    return reefs


def nearest(lat, lng, reefs):
    best = None
    for name, x, y in reefs:
        if abs(y - lat) > 0.35 or abs(x - lng) > 0.35:
            continue
        d = hav(lat, lng, y, x)
        if d <= 15 and (best is None or d < best[0]):
            best = (d, name)
    return best


def fmt_date(raw: str) -> str:
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    y, m, d = int(raw[:4]), int(raw[4:6]), int(raw[6:8])
    return f"{d} {months[m - 1]} {y}"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", default="/tmp/seaview")
    args = parser.parse_args()
    cache = Path(args.cache)
    cache.mkdir(parents=True, exist_ok=True)

    ann_path = cache / "annotations_PAC_AUS.csv"
    sur_path = cache / "seaviewsurvey_surveys.csv"
    lab_path = cache / "seaviewsurvey_labelsets.csv"
    if not ann_path.exists():
        raise SystemExit(f"Missing {ann_path}. Download {TABLE_URL} first.")

    descriptions = {}
    names = {}
    with lab_path.open(newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            if row["region"] != "Pacific Australia":
                continue
            descriptions[row["label"]] = (row.get("description_examples") or "").strip()
            names[row["label"]] = row["label_name"].strip()

    counts = defaultdict(int)
    by_quad = defaultdict(list)
    total = 0
    with ann_path.open(newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            code = canon(row["label"])
            if code not in BROAD_OF:
                continue
            total += 1
            counts[code] += 1
            by_quad[row["quadratid"]].append(
                {
                    "code": code,
                    "source": row["label"],
                    "x": int(float(row["x"])),
                    "y": int(float(row["y"])),
                    "name": row["label_name"],
                }
            )

    surveys = {}
    with sur_path.open(newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            if row["country"] == "AUS" and row["ocean"] == "PAC":
                surveys[row["surveyid"]] = row

    reefs = load_reefs(cache)
    print(f"annotations {total} taxa {len(counts)} reefs {len(reefs)} quadrats {len(by_quad)}")

    # Choose quadrats: force rare codes, the southern survey, then regional spread.
    chosen = []
    used_surveys = set()

    def add_quad(qid, why):
        sid = qid[:5]
        if any(q == qid for q, _ in chosen):
            return
        if sid not in surveys:
            return
        chosen.append((qid, why))
        used_surveys.add(sid)

    for code in ["MOB-INV", "WATER", "GORG", "MAENR", "ACR-HIP", "Sand", "ACR-BRA", "ALC-SF"]:
        for qid, pts in by_quad.items():
            if any(p["code"] == code for p in pts) and qid[:5] not in used_surveys:
                add_quad(qid, code)
                break
    for qid in by_quad:
        if qid.startswith("13002") and "13002" not in used_surveys:
            add_quad(qid, "southern")
            break
    # Fill up to 10 with geographic spread.
    ranked = []
    for qid, pts in by_quad.items():
        sid = qid[:5]
        if sid in used_surveys or sid not in surveys:
            continue
        s = surveys[sid]
        lat = (float(s["lat_start"]) + float(s["lat_end"])) / 2
        codes = {p["code"] for p in pts}
        ranked.append((region_for(lat), -len(codes), qid))
    ranked.sort()
    per_region = defaultdict(int)
    for reg, _score, qid in ranked:
        if len(chosen) >= 10:
            break
        if per_region[reg] >= 3:
            continue
        add_quad(qid, "spread")
        per_region[reg] += 1
    print("chosen", [(q, w) for q, w in chosen])

    index = zip_index(cache)

    def grab(qid):
        key = f"PAC_AUS/{qid}.jpg"
        if key not in index:
            raise RuntimeError(f"missing {key}")
        return qid, read_zip_entry(index[key])

    raw = {}
    with ThreadPoolExecutor(max_workers=4) as pool:
        futs = [pool.submit(grab, qid) for qid, _ in chosen]
        for fut in as_completed(futs):
            qid, blob = fut.result()
            raw[qid] = blob
            print("got", qid, len(blob))

    survey_dir = ROOT / "public" / "survey"
    crop_dir = ROOT / "public" / "crops"
    survey_dir.mkdir(parents=True, exist_ok=True)
    crop_dir.mkdir(parents=True, exist_ok=True)

    taxa = []
    for code, n in sorted(counts.items(), key=lambda kv: -kv[1]):
        share = n / total
        if code in EXTRA_COPY:
            name, more = EXTRA_COPY[code]
        else:
            name = names.get(code, code)
            more = descriptions.get(code) or f"Seaview code {code}."
            more = " ".join(more.split())
        taxa.append(
            {
                "id": code,
                "name": name,
                "broad": BROAD_OF[code],
                "more": more,
                "count": n,
                "share": round(share, 6),
                "tier": tier_for(share),
            }
        )
    taxon_by = {t["id"]: t for t in taxa}

    points = []
    crops_done = set()
    playable = set()
    for qid, _why in chosen:
        im = Image.open(io.BytesIO(raw[qid])).convert("RGB")
        w, h = im.size
        anns = by_quad[qid]
        anns_sorted = sorted(anns, key=lambda a: taxon_by[a["code"]]["share"])
        picked = []
        seen = set()
        for a in anns_sorted:
            if a["code"] in seen:
                continue
            if not (0 <= a["x"] < w and 0 <= a["y"] < h):
                continue
            picked.append(a)
            seen.add(a["code"])
            if len(picked) == 5:
                break
        if len(picked) < 5:
            for a in anns:
                if a in picked:
                    continue
                if 0 <= a["x"] < w and 0 <= a["y"] < h:
                    picked.append(a)
                if len(picked) == 5:
                    break
        sid = qid[:5]
        playable.add(sid)
        for a in picked:
            nx, ny = a["x"] / w, a["y"] / h
            points.append(
                {
                    "id": f"{qid}-{a['x']}-{a['y']}",
                    "siteId": sid,
                    "image": f"/survey/{qid}.jpg",
                    "x": round(nx, 5),
                    "y": round(ny, 5),
                    "gold": True,
                    "taxonId": a["code"],
                    "sourceCode": a["source"],
                    "demoClass": None,
                }
            )
            broad = BROAD_OF[a["code"]]
            if broad not in crops_done:
                side = int(min(w, h) * 0.22)
                cx, cy = a["x"], a["y"]
                box = (
                    max(0, cx - side // 2),
                    max(0, cy - side // 2),
                    min(w, cx + side // 2),
                    min(h, cy + side // 2),
                )
                crop = im.crop(box).resize((160, 160), Image.Resampling.LANCZOS)
                crop.save(crop_dir / f"{broad}.jpg", quality=70, optimize=True)
                crops_done.add(broad)
        # One genuinely unlabelled point: not an expert annotation.
        rng = random.Random(qid)
        ux = uy = 0.5
        gold_norm = [(a["x"] / w, a["y"] / h) for a in anns]
        for _ in range(40):
            tx, ty = rng.uniform(0.18, 0.82), rng.uniform(0.18, 0.82)
            if all((tx - gx) ** 2 + (ty - gy) ** 2 > 0.09**2 for gx, gy in gold_norm):
                ux, uy = tx, ty
                break
        # Demo consensus follows the most common broad class on this photo.
        broad_counts = defaultdict(int)
        for a in anns:
            broad_counts[BROAD_OF[a["code"]]] += 1
        demo = max(broad_counts, key=broad_counts.get)
        points.append(
            {
                "id": f"u-{qid}",
                "siteId": sid,
                "image": f"/survey/{qid}.jpg",
                "x": round(ux, 5),
                "y": round(uy, 5),
                "gold": False,
                "taxonId": None,
                "sourceCode": None,
                "demoClass": demo,
            }
        )
        thumb = im.copy()
        thumb.thumbnail((960, 960), Image.Resampling.LANCZOS)
        thumb.save(survey_dir / f"{qid}.jpg", quality=68, optimize=True)
        print("saved", qid, w, h, "points", len(picked))

    for b in BROADS:
        b["crop"] = f"/crops/{b['id']}.jpg" if (crop_dir / f"{b['id']}.jpg").exists() else ""

    sites = []
    for sid, s in surveys.items():
        lat = (float(s["lat_start"]) + float(s["lat_end"])) / 2
        lng = (float(s["lng_start"]) + float(s["lng_end"])) / 2
        hit = nearest(lat, lng, reefs)
        sites.append(
            {
                "id": sid,
                "name": hit[1] if hit else f"Survey {sid}",
                "named": bool(hit),
                "distanceKm": round(hit[0], 2) if hit else None,
                "lat": round(lat, 5),
                "lng": round(lng, 5),
                "region": region_for(lat),
                "date": fmt_date(s["surveydate"]),
                "hardCoral": round(float(s["pr_hard_coral"]), 4),
                "algae": round(float(s["pr_algae"]), 4),
                "softCoral": round(float(s["pr_soft_coral"]), 4),
                "playable": sid in playable,
                "conditionSource": "Seaview Survey proportional cover for this transect (Gonzalez-Rivero et al. 2020).",
            }
        )
    sites.sort(key=lambda s: s["lat"], reverse=True)

    manifest = {
        "provenance": {
            "title": "Seaview Survey Photo-quadrat and Image Classification Dataset",
            "paper": "Gonzalez-Rivero et al. 2020. A contemporary baseline record of the world's coral reefs. Scientific Data 7:355.",
            "doi": "10.1038/s41597-020-00698-6",
            "dataUrl": "http://data.qld.edu.au/public/Q1281/",
            "licence": "CC BY 3.0",
            "licenceUrl": "https://creativecommons.org/licenses/by/3.0/",
            "reefNames": "GBRMPA Great Barrier Reef Features (GDA94), CC BY 4.0. Nearest named reef centroid within 15 km.",
            "reefUrl": "https://www.gbrmpa.gov.au/about-us/spatial-data-information-services",
            "depth": "The survey method used a standard depth of about 10 m (plus or minus 2 m). That is not a per-photo depth.",
            "annotationCount": total,
            "imageNote": "Starter images are expert-annotated photo-quadrats from annotated-images/PAC_AUS.zip. Coordinates are normalised from pixel x,y with the origin at the top left.",
            "noBleach": "The Pacific Australia expert label set has no bleached class, so the Reefdex has no shiny bleached form.",
            "regions": "Far Northern is north of 14.5 S, Northern to 17.5 S, Central to 20.5 S, Southern further south. These are app sampling bands, not legal park boundaries.",
            "rarity": "Tiers use the share of expert manual points in annotations_PAC_AUS.csv. Common >= 5%, uncommon >= 2%, rare >= 0.5%, epic >= 0.05%, legendary below that.",
            "unlabelled": "Unlabelled points are new locations on the real photos. They are not expert labels. Demo votes are simulated and labelled as demo.",
        },
        "broads": BROADS,
        "taxa": taxa,
        "sites": sites,
        "points": points,
    }
    out = ROOT / "public" / "data"
    out.mkdir(parents=True, exist_ok=True)
    (out / "manifest.json").write_text(json.dumps(manifest))
    print("points", len(points), "playable sites", len(playable), "sites", len(sites))

    # Original app icon. No Apple artwork.
    icon = Image.new("RGB", (512, 512), "#000000")
    d = ImageDraw.Draw(icon)
    d.rounded_rectangle((32, 32, 480, 480), radius=96, fill="#1c1c1e")
    d.ellipse((96, 96, 416, 416), outline="#64d2ff", width=28)
    d.ellipse((228, 228, 284, 284), fill="#ffffff")
    d.polygon([(256, 150), (300, 230), (212, 230)], outline="#64d2ff")
    icon.save(ROOT / "public" / "icons" / "icon-512.png")
    icon.resize((180, 180), Image.Resampling.LANCZOS).save(ROOT / "public" / "icons" / "apple-touch-icon.png")
    icon.resize((192, 192), Image.Resampling.LANCZOS).save(ROOT / "public" / "icons" / "icon-192.png")


if __name__ == "__main__":
    main()
