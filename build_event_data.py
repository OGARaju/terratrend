"""Builds the event records that TerraTrend carries inside the page.

    python build_event_data.py tornadoes  <1950-2024_actual_tornadoes.csv> <out.json>
    python build_event_data.py floods     <Global_Flood_Records.gpkg>      <out.json>
    python build_event_data.py vegetation <etd-collected.json>              <out.json>

Sources
  tornadoes  : NOAA Storm Prediction Center tornado database (https://www.spc.noaa.gov/wcm/)
  floods     : Dartmouth Flood Observatory, Global Flood Records (doi:10.5281/zenodo.19288171)
  vegetation : NDVI records gathered with tools/data-collector.html through the relay
Then run export_web_data.py to turn the JSON files into the page's data files.
Only the Python standard library is needed.
"""
import csv, json, math, sqlite3, sys


def tornadoes(src):
    """EF2 or stronger, 1981 onward, one record per tornado (first segment), North America only.
    Each row: [year, month, start lat, start lon, EF rating, deaths]."""
    out = []
    with open(src, encoding="latin-1") as fh:
        for r in csv.DictReader(fh):
            y, m = int(r["yr"]), int(r["mag"])
            if y < 1981 or m < 2 or r["sg"] != "1":
                continue
            la, lo = float(r["slat"]), float(r["slon"])
            if not (15 < la < 72 and -170 < lo < -60):
                continue
            out.append([y, int(r["mo"]), round(la, 2), round(lo, 2), m, int(r["fat"])])
    return {"y0": 1981, "y1": 2024, "t": out}


def floods(src):
    """One record per large flood. The flood's centre is the middle of its mapped outline's bounding box,
    and its reach is the radius of a circle with the same area, kept between 40 and 400 km.
    Each row: [year, month, lat, lon, reach km, deaths, people displaced, index into causes]."""
    db = sqlite3.connect(f"file:{src}?mode=ro", uri=True)
    rows = db.execute("""select f.BeginDate, f.Area, f.NumberOfFatalities, f.NumberOfDisplaced, f.MainCause,
                                (r.miny + r.maxy) / 2, (r.minx + r.maxx) / 2
                         from combined_floods f join rtree_combined_floods_geom r on r.id = f.fid
                         order by f.fid""").fetchall()
    num = lambda x: float(x) if str(x).strip() not in ("", "None") else 0.0
    causes, out = [], []
    for begin, area, dead, moved, cause, lat, lon in rows:
        y, m = int(begin[:4]), int(begin[5:7])
        cause = (cause or "Heavy rain").strip() or "Heavy rain"
        cause = cause[:1].upper() + cause[1:].lower()      # "Dam/Levy" and "Dam/levy" are the same cause
        if cause not in causes:
            causes.append(cause)
        reach = max(40, min(400, int(math.sqrt(max(num(area), 1.0) / math.pi))))
        out.append([y, m, round(lat, 2), round(lon, 2), reach, int(num(dead)), int(num(moved)), causes.index(cause)])
    return {"y0": min(r[0] for r in out), "y1": max(r[0] for r in out), "causes": causes, "f": out}


def vegetation(src):
    """Monthly NDVI for the showcase places, used only when NASA's NDVI service does not answer."""
    d = json.load(open(src, encoding="utf-8"))
    return {"places": [{"name": p["name"], "lat": p["lat"], "lon": p["lon"],
                        "m": [[r[0], r[1], round(r[2], 3)] for r in p["m"]]} for p in d["ndvi"]]}


if __name__ == "__main__":
    kind, src, dst = sys.argv[1:4]
    data = {"tornadoes": tornadoes, "floods": floods, "vegetation": vegetation}[kind](src)
    json.dump(data, open(dst, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
    n = len(data.get("t") or data.get("f") or data.get("places"))
    print(f"{kind}: {n} records -> {dst}")
