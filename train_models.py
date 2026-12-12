"""TerraTrend - model training.

Trains two things from NASA POWER monthly records (1981-2025) at ~400 points, plus NOAA Atlantic hurricane tracks:
  1. STORM classifier: does a month's weather "fingerprint" look like a tropical storm passed nearby?
  2. PROJECTION model: given the last 20 years of a yearly series, how far does the average of the NEXT 20 years move?
It also builds two driver indices used for attribution in the page: an El Nino index (from POWER sea temperatures in the
Nino-3.4 box) and a volcanic-aerosol index (El Chichon 1982, Pinatubo 1991).
Usage: python train_models.py <power_dir> data/storms_atlantic.csv output/model.json
"""
import json, os, sys, math
import numpy as np, pandas as pd
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.ensemble import GradientBoostingRegressor, HistGradientBoostingClassifier
from sklearn.model_selection import GroupKFold
from sklearn.metrics import roc_auc_score, average_precision_score
from sklearn.preprocessing import StandardScaler
pw_dir, storms_csv, out = sys.argv[1:4]
Y0, Y1 = 1981, 2025; NM = (Y1 - Y0 + 1) * 12
VARS = ["T2M", "T2M_MAX", "T2M_MIN", "PRECTOTCORR", "GWETROOT", "GWETTOP", "RH2M", "QV2M", "CLOUD_AMT", "ALLSKY_SFC_SW_DWN", "TS", "WS2M", "WS10M", "PS"]
rng = np.random.default_rng(7)

# ---------- load ----------
pts, X = [], {v: [] for v in VARS}
for f in sorted(os.listdir(pw_dir)):
    d = json.load(open(os.path.join(pw_dir, f))); pts.append((d["lat"], d["lon"]))
    for v in VARS:
        a = np.full(NM, np.nan); src = d["p"].get(v, {})
        for y in range(Y0, Y1 + 1):
            for m in range(1, 13):
                x = src.get(f"{y}{m:02d}", -999)
                if x is not None and x > -900: a[(y - Y0) * 12 + m - 1] = x
        X[v].append(a)
pts = np.array(pts); X = {v: np.array(a) for v, a in X.items()}; NP = len(pts)
print("points", NP, "months", NM)

def monthly_anom(a, ref=(1991, 2020)):
    """anomaly from each calendar month's 1991-2020 mean; also returns z-score using that month's SD"""
    a = a.reshape(a.shape[0], -1, 12); r = a[:, ref[0] - Y0:ref[1] - Y0 + 1]
    mu, sd = np.nanmean(r, axis=1, keepdims=True), np.nanstd(r, axis=1, keepdims=True)
    an = a - mu; z = an / np.where(sd > 1e-9, sd, np.nan)
    return an.reshape(a.shape[0], -1), z.reshape(a.shape[0], -1)

# ---------- El Nino index from POWER sea temperatures in the Nino-3.4 box (5S-5N, 170W-120W) ----------
box = [i for i, (la, lo) in enumerate(pts) if abs(la) <= 5 and -172 <= lo <= -118]
an, _ = monthly_anom(X["TS"][box]); raw = np.nanmean(an, axis=0)
nino = np.convolve(np.pad(raw, 1, mode="edge"), np.ones(3) / 3, mode="valid")
def at(y, m): return round(float(nino[(y - Y0) * 12 + m - 1]), 2)
print("Nino index check (expect strong +: 1982-12, 1997-12, 2015-12; strong -: 1988-12, 1999-12, 2010-12):",
      {k: at(*k) for k in [(1982, 12), (1997, 12), (2015, 12), (1988, 12), (1999, 12), (2010, 12), (2023, 12)]}, "box points", len(box))
# ---------- volcanic index: stratospheric haze decays over about a year after a major eruption ----------
ERUPT = [("El Chichón", 1982, 4, 0.7), ("Pinatubo", 1991, 6, 1.0)]
volc = np.zeros(NM)
for _, y, m, amp in ERUPT:
    t0 = (y - Y0) * 12 + m - 1; t = np.arange(NM) - t0
    volc += np.where(t >= 0, amp * np.minimum(1, (t + 1) / 4) * np.exp(-np.maximum(0, t - 3) / 12), 0)

# ---------- annual means ----------
def annual(a):
    a = a.reshape(a.shape[0], -1, 12); ok = np.isfinite(a).sum(axis=2) == 12
    return np.where(ok, np.nanmean(a, axis=2), np.nan)
A = {v: annual(X[v]) for v in VARS}; years = np.arange(Y0, Y1 + 1)

# ======================= MODEL 2: 20-year projection =======================
def window_feats(y, t):
    """y: 20 yearly values at years t. Returns level at window end, slope/yr, residual SD, AR1"""
    b, a = np.polyfit(t, y, 1); res = y - (a + b * t); s = res.std(ddof=2)
    ar1 = float(np.corrcoef(res[:-1], res[1:])[0, 1]) if s > 0 else 0.0
    return float(y.mean()), b, s, ar1
rows = []
for vi, v in enumerate(VARS):
    for p in range(NP):
        for e in (2000,):                                           # fit on 1981-2000, score on the 25 years that follow (2001-2025)
            i1 = e - Y0; y = A[v][p, i1 - 19:i1 + 1]; fut = A[v][p, i1 + 1:i1 + 26]
            if len(fut) < 25 or not np.isfinite(y).all() or np.isfinite(fut).sum() < 20: continue
            L, b, s, ar1 = window_feats(y, years[i1 - 19:i1 + 1].astype(float))
            if not s > 0: continue
            # "naive" = the change a straight line would give between the middle of this window and the middle of the next 25 years (22.5 years apart)
            rows.append(dict(var=v, vi=vi, p=p, e=e, alat=abs(pts[p, 0]), naive=b * 22.5 / s, ar1=ar1, target=(np.nanmean(fut) - L) / s))
D = pd.DataFrame(rows); D = D[(D.naive.abs() < 12) & (D.target.abs() < 12)].reset_index(drop=True); D["target_c"] = D.target
print("projection samples", len(D), "by var", D.groupby("var").size().to_dict())
FE = ["naive", "ar1", "alat"]
oof_g = np.zeros(len(D)); oof_l = np.zeros(len(D)); gkf = GroupKFold(5)
onehot = pd.get_dummies(D["var"]).astype(float).values
Xg = np.column_stack([D[FE].values, onehot]); Xl = np.column_stack([D.naive.values[:, None] * onehot, onehot])
for tr, te in gkf.split(Xg, D.target_c, groups=D.p):
    g = GradientBoostingRegressor(n_estimators=150, max_depth=3, learning_rate=0.05, subsample=0.8, loss="huber", random_state=0).fit(Xg[tr], D.target_c.values[tr]); oof_g[te] = g.predict(Xg[te])
    l = Ridge(alpha=5.0, fit_intercept=False).fit(Xl[tr], D.target_c.values[tr]); oof_l[te] = l.predict(Xl[te])
mae = lambda pred: float(np.mean(np.abs(D.target_c.values - pred)))
score = dict(no_change=mae(0), straight_line=mae(D.naive.values), per_variable_linear=mae(oof_l), boosted_trees=mae(oof_g))
print("PROJECTION held-out-locations MAE (in units of year-to-year SD):", {k: round(v, 3) for k, v in score.items()})
# final per-variable linear model: change = keep * (straight-line change) + drift   (transparent and exportable)
lin = Ridge(alpha=5.0, fit_intercept=False).fit(Xl, D.target_c.values)
cols = list(pd.get_dummies(D["var"]).columns); nv = len(cols)
proj = {}
for k, v in enumerate(cols):
    m = D["var"].values == v; r = D.target_c.values[m] - oof_l[m]
    proj[v] = dict(keep=round(float(lin.coef_[k]), 3), drift=round(float(lin.coef_[nv + k]), 3), q10=round(float(np.quantile(r, .1)), 3), q90=round(float(np.quantile(r, .9)), 3),
                   n=int(m.sum()), mae_model=round(float(np.mean(np.abs(r))), 3), mae_line=round(float(np.mean(np.abs(D.target_c.values[m] - D.naive.values[m]))), 3), mae_flat=round(float(np.mean(np.abs(D.target_c.values[m]))), 3))
# generic model for any other variable (NO2, NDVI, sea ice, uploaded CSVs ...): pooled over all variables
gbr = GradientBoostingRegressor(n_estimators=150, max_depth=3, learning_rate=0.05, subsample=0.8, loss="huber", random_state=0).fit(Xg, D.target_c.values)
for k, v in enumerate(cols):
    m = D["var"].values == v; r = D.target_c.values[m] - oof_g[m]
    proj[v].update(g_q10=round(float(np.quantile(r, .1)), 3), g_q90=round(float(np.quantile(r, .9)), 3), mae_trees=round(float(np.mean(np.abs(r))), 3))
def export_gbr(g):
    trees = []
    for est in g.estimators_[:, 0]:
        t = est.tree_; trees.append(dict(f=t.feature.tolist(), t=[round(float(x), 5) for x in t.threshold], l=t.children_left.tolist(), r=t.children_right.tolist(), v=[round(float(x), 5) for x in t.value[:, 0, 0]]))
    return dict(init=float(g.init_.predict(Xg[:1])[0]), lr=g.learning_rate, features=FE + ["is_" + c for c in cols], trees=trees)
GB = export_gbr(gbr)
tests = [dict(x=[round(float(v), 4) for v in Xg[i]], y=round(float(gbr.predict(Xg[i:i + 1])[0]), 5)) for i in rng.choice(len(D), 25, replace=False)]
oof_p = np.zeros(len(D))
for tr, te in gkf.split(Xg, D.target_c, groups=D.p):
    r_ = Ridge(alpha=5.0).fit(D.naive.values[tr, None], D.target_c.values[tr]); oof_p[te] = r_.predict(D.naive.values[te, None])
pool = Ridge(alpha=5.0).fit(D.naive.values[:, None], D.target_c.values); r = D.target_c.values - oof_p
proj["_any"] = dict(keep=round(float(pool.coef_[0]), 3), drift=round(float(pool.intercept_), 3), q10=round(float(np.quantile(r, .1)), 3), q90=round(float(np.quantile(r, .9)), 3),
                    n=len(D), mae_model=round(mae(oof_p), 3), mae_line=round(score["straight_line"], 3), mae_flat=round(score["no_change"], 3))
print(pd.DataFrame(proj).T.to_string())

# ---------- sanity: how much of yearly air temperature follows El Nino / eruptions at the training points? ----------
ny = Y1 - Y0 + 1; en = nino.reshape(ny, 12).mean(1); djf = np.array([np.mean([nino[max(0, i * 12 - 1)], nino[i * 12], nino[i * 12 + 1]]) for i in range(ny)]); vo = volc.reshape(ny, 12).mean(1)
sh = []
for p in range(NP):
    y = A["T2M"][p]
    if not np.isfinite(y).all(): continue
    t = years - years.mean(); full = np.column_stack([np.ones(ny), t, en, djf, vo])
    def r2(cols_): M = full[:, cols_]; return 1 - ((y - M @ np.linalg.lstsq(M, y, rcond=None)[0]) ** 2).sum() / ((y - y.mean()) ** 2).sum()
    R = r2([0, 1, 2, 3, 4]); sh.append([R - r2([0, 2, 3, 4]), R - r2([0, 1, 4]), R - r2([0, 1, 2, 3])])
sh = np.array(sh); print("T2M yearly variance shares, median over points: trend %.2f, El Nino %.2f, eruptions %.3f; El Nino share >10%% at %.0f%% of points" % (*np.median(sh, 0), 100 * (sh[:, 1] > .1).mean()))

# ======================= MODEL 1b: storm-month classifier =======================
S = pd.read_csv(storms_csv); S = S[(S.year >= Y0) & (S.year <= Y1) & S.status.isin(["hurricane", "tropical storm"]) & (S.wind >= 50)]
FV = ["PRECTOTCORR", "WS10M", "WS2M", "PS", "CLOUD_AMT", "ALLSKY_SFC_SW_DWN", "T2M", "T2M_MAX", "QV2M", "RH2M"]
Z = {v: monthly_anom(X[v])[1] for v in FV}
reg = [i for i, (la, lo) in enumerate(pts) if 8 <= la <= 48 and -102 <= lo <= -45]
def km(la1, lo1, la2, lo2):
    p1, p2 = np.radians(la1), np.radians(la2); dl = np.radians(lo2 - lo1)
    return 6371 * 2 * np.arcsin(np.sqrt(np.sin((p2 - p1) / 2) ** 2 + np.cos(p1) * np.cos(p2) * np.sin(dl / 2) ** 2))
rows = []
for p in reg:
    la, lo = pts[p]; d = km(la, lo, S.lat.values, S.long.values); near = S[d <= 200]
    hit = set(zip(near.year, near.month))
    for y in range(1984, 2025):                                    # sunlight record starts mid-1983
        for m in range(6, 12):
            i = (y - Y0) * 12 + m - 1; f = [Z[v][p, i] for v in FV]
            if not np.isfinite(f).all(): continue
            rows.append([p, y, m, int((y, m) in hit)] + f)
C = pd.DataFrame(rows, columns=["p", "y", "m", "storm"] + FV)
print("storm samples", len(C), "storm months", int(C.storm.sum()), f"({C.storm.mean():.1%})", "points", C.p.nunique())
Xc = C[FV].values.clip(-6, 6); yc = C.storm.values
oof_lr = np.zeros(len(C)); oof_gb = np.zeros(len(C))
for tr, te in GroupKFold(5).split(Xc, yc, groups=C.p):
    oof_lr[te] = LogisticRegression(C=0.5, class_weight="balanced", max_iter=500).fit(Xc[tr], yc[tr]).predict_proba(Xc[te])[:, 1]
    oof_gb[te] = HistGradientBoostingClassifier(max_depth=4, max_iter=150, learning_rate=0.06, class_weight="balanced", random_state=0).fit(Xc[tr], yc[tr]).predict_proba(Xc[te])[:, 1]
late = C.y >= 2012; early = ~late                                   # also: train on 1984-2011, test on 2012-2024
lr_t = LogisticRegression(C=0.5, class_weight="balanced", max_iter=500).fit(Xc[early], yc[early]); auc_time = roc_auc_score(yc[late], lr_t.predict_proba(Xc[late])[:, 1])
print("STORM held-out-locations AUC: logistic", round(roc_auc_score(yc, oof_lr), 3), "boosted", round(roc_auc_score(yc, oof_gb), 3),
      "| avg precision: logistic", round(average_precision_score(yc, oof_lr), 3), "boosted", round(average_precision_score(yc, oof_gb), 3), "| base rate", round(yc.mean(), 3), "| later-years AUC (logistic)", round(auc_time, 3))
lr = LogisticRegression(C=0.5, class_weight="balanced", max_iter=500).fit(Xc, yc)
# pick the alert threshold where about half of flagged months are real storm months (from held-out predictions)
ths = np.linspace(0.5, 0.99, 50); prec = [(yc[oof_lr >= t].mean() if (oof_lr >= t).sum() >= 30 else np.nan) for t in ths]
ok = [t for t, pr in zip(ths, prec) if pr == pr and pr >= 0.33]; th = float(ok[0]) if ok else float(ths[np.nanargmax(prec)])
flag = oof_lr >= th
print("alert threshold", round(th, 2), "precision", round(float(yc[flag].mean()), 2), "recall", round(float(flag[yc == 1].mean()), 2), "flagged", int(flag.sum()))
print("weights", dict(zip(FV, np.round(lr.coef_[0], 2))), "intercept", round(float(lr.intercept_[0]), 2))

# storm catalogue for naming matches: hurricanes and strong tropical storms, one fix every 12 h
S2 = pd.read_csv(storms_csv); S2 = S2[(S2.year >= 1981) & S2.status.isin(["hurricane", "tropical storm"]) & (S2.wind >= 50) & (S2.hour % 12 == 0)]
cat = []
for (name, year), g in S2.groupby(["name", "year"], sort=False):
    cat.append([name, int(year), int(g.wind.max()), [[int(r.month), round(float(r.lat), 1), round(float(r.long), 1)] for r in g.itertuples()]])
print("catalogue storms", len(cat))

json.dump(dict(
    made="2026-11-14", years=[Y0, Y1], horizon=25, span=22.5,
    nino=[round(float(x), 2) for x in nino], volc=[round(float(x), 3) for x in volc], eruptions=[[n, y, m] for n, y, m, _ in ERUPT],
    proj=proj, proj_score={k: round(v, 3) for k, v in score.items()}, proj_n=int(len(D)), proj_points=int(D.p.nunique()),
    storm=dict(features=FV, w=[round(float(x), 4) for x in lr.coef_[0]], b=round(float(lr.intercept_[0]), 4), threshold=round(th, 3),
               auc=round(float(roc_auc_score(yc, oof_lr)), 3), auc_later_years=round(float(auc_time), 3), precision=round(float(yc[flag].mean()), 2), recall=round(float(flag[yc == 1].mean()), 2),
               n=int(len(C)), n_storm=int(yc.sum()), points=int(C.p.nunique()), basin="North Atlantic, June-November 1984-2024"),
    storms=cat), open(out, "w"), separators=(",", ":"), ensure_ascii=False)
print("wrote", out, os.path.getsize(out), "bytes")
