"""Adds to model.json: (1) NE Pacific hurricanes (NHC HURDAT2) and W Pacific typhoons (JMA best track) to the storm catalogue,
(2) a sea-ice projection model trained on the collected polar-ocean records.
Usage: python add_pacific_storms_and_sea_ice.py output/model.json <hurdat2-nepac.txt> <bst_all.zip> <etd-collected.json>"""
import sys, json, zipfile, numpy as np
mp, nep, jma, col = sys.argv[1:5]
M = json.load(open(mp, encoding="utf-8"))
cat = [s[:4] + ["AL"] for s in M["storms"] if len(s) < 5 or s[4] == "AL"]
def add(name, year, fixes, basin):
    if name in ("UNNAMED", "") or year < 1981 or not fixes: return
    cat.append([name.title(), year, max(f[3] for f in fixes), [[f[0], f[1], f[2]] for f in fixes], basin])
# ---- HURDAT2 NE/Central Pacific ----
name = None; fx = []; yr = 0
for line in open(nep, encoding="latin-1"):
    p = [x.strip() for x in line.split(",")]
    if len(p) <= 4 and p[0][:2] in ("EP", "CP"):
        add(name, yr, fx, "EP"); name = p[1]; yr = int(p[0][4:8]); fx = []
    elif len(p) > 7 and p[3] in ("HU", "TS") and int(p[6]) >= 50 and p[1] in ("0000", "1200"):
        la = float(p[4][:-1]) * (1 if p[4][-1] == "N" else -1); lo = float(p[5][:-1]) * (-1 if p[5][-1] == "W" else 1)
        fx.append([int(p[0][4:6]), la, lo, int(p[6])])
add(name, yr, fx, "EP")
# ---- JMA W Pacific ----
name = None; fx = []; yr = 0
z = zipfile.ZipFile(jma)
for line in z.read(z.namelist()[0]).decode("latin-1").splitlines():
    if line.startswith("66666"):
        add(name, yr, fx, "WP"); name = line[30:50].strip(); fx = []; yr = 0
    else:
        p = line.split()
        if len(p) < 7 or not p[6].isdigit(): continue
        y = int(p[0][:2]); y += 1900 if y >= 51 else 2000
        if int(p[2]) in (3, 4, 5, 9) and int(p[6]) >= 50 and p[0][6:8] in ("00", "12"):
            lo = int(p[4]) / 10; lo = lo - 360 if lo > 180 else lo
            if not yr: yr = y
            fx.append([int(p[0][2:4]), int(p[3]) / 10, lo, int(p[6])])
add(name, yr, fx, "WP")
M["storms"] = cat
from collections import Counter
print("storms by basin", Counter(s[4] for s in cat), "years", min(s[1] for s in cat), max(s[1] for s in cat))
# ---- sea-ice projection: fit on 1981-2000, target = mean of 2001-2025, same form as the other variables ----
C = json.load(open(col, encoding="utf-8")); rows = []
for P in C["seaice"]:
    by = {}
    for y, m, v in P["m"]: by.setdefault(y, []).append(v)
    ann = {y: np.mean(a) for y, a in by.items() if len(a) == 12}
    if not all(y in ann for y in range(1981, 2026)): continue
    y = np.array([ann[k] for k in range(1981, 2001)]); t = np.arange(1981, 2001.0); fut = np.mean([ann[k] for k in range(2001, 2026)])
    b, a = np.polyfit(t, y, 1); s = (y - (a + b * t)).std(ddof=2)
    if not s > 0.3: continue
    rows.append((b * 22.5 / s, (fut - y.mean()) / s))
X = np.array(rows); X = X[(np.abs(X) < 12).all(1)]; n = len(X); x, t = X[:, 0], X[:, 1]
def fit(xx, tt):   # ridge, same penalty as the main model
    A = np.column_stack([xx, np.ones(len(xx))]); return np.linalg.solve(A.T @ A + 5.0 * np.diag([1, 0]), A.T @ tt)
oof = np.array([np.r_[x[i], 1] @ fit(np.delete(x, i), np.delete(t, i)) for i in range(n)]); r = t - oof; k, d = fit(x, t)
M["proj"]["SEAICE"] = dict(keep=round(float(k), 3), drift=round(float(d), 3), q10=round(float(np.quantile(r, .1)), 3), q90=round(float(np.quantile(r, .9)), 3), n=n,
    mae_model=round(float(np.abs(r).mean()), 3), mae_line=round(float(np.abs(t - x).mean()), 3), mae_flat=round(float(np.abs(t).mean()), 3))
print("sea ice", M["proj"]["SEAICE"])
json.dump(M, open(mp, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
