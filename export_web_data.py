"""Writes the website's data files (web/data/*.js) from the JSON produced by the other scripts.

    python export_web_data.py output/model.json output/tornadoes.json output/floods.json output/vegetation.json ../web/data

Each file sets one global variable that web/js/app.js reads. They are plain <script> files (not JSON fetched at run
time) so the page also works when index.html is opened straight from disk.
"""
import json, os, sys

FILES = [  # (global name, file name, comment)
    ("ETD_MODEL", "model.js", "Trained model parameters (from python/train_models.py and python/add_pacific_storms_and_sea_ice.py), plus the storm, eruption and El Nino records they use."),
    ("ETD_TORN", "tornadoes.js", "US tornadoes rated EF2 or stronger, 1981-2024, NOAA Storm Prediction Center (python/build_event_data.py tornadoes)."),
    ("ETD_FLOOD", "floods.js", "Large floods 1985-2024, Dartmouth Flood Observatory (python/build_event_data.py floods)."),
    ("NDVI_FALLBACK", "vegetation-backup.js", "Backup NDVI records for 20 places, used only when NASA's NDVI service does not answer (python/build_event_data.py vegetation)."),
]

if __name__ == "__main__":
    *sources, out_dir = sys.argv[1:]
    if len(sources) != len(FILES):
        sys.exit(__doc__)
    for (name, fname, note), src in zip(FILES, sources):
        data = json.load(open(src, encoding="utf-8"))
        text = json.dumps(data, separators=(",", ":"), ensure_ascii=False)
        with open(os.path.join(out_dir, fname), "w", encoding="utf-8") as fh:
            fh.write(f"/* {note} */\nwindow.{name}={text};\n")
        print(f"wrote {fname} ({len(text) / 1e6:.2f} MB)")
