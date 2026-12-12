"""Download monthly NASA POWER records (1981-2025) for a spread of points: the training data for both models."""
import json, os, sys, time, urllib.request, ssl
from concurrent.futures import ThreadPoolExecutor
OUT = sys.argv[1]
PARAMS = "T2M,T2M_MAX,T2M_MIN,PRECTOTCORR,GWETROOT,GWETTOP,RH2M,QV2M,CLOUD_AMT,ALLSKY_SFC_SW_DWN,TS,WS2M,WS10M,PS"
pts = [(la, lo) for la in range(-60, 71, 10) for lo in range(-175, 180, 15)]                 # world
pts += [(la + 2.5, lo + 2.5) for la in range(10, 45, 5) for lo in range(-100, -50, 5)]         # hurricane country, denser
pts += [(0, -170), (0, -150), (0, -130), (-4, -160), (4, -140)]                                # Nino-3.4 box (for our own El Nino index)
ctx = ssl.create_default_context()
def get(p):
    la, lo = p; fn = os.path.join(OUT, f"{la:+.1f}_{lo:+.1f}.json")
    if os.path.exists(fn): return
    url = f"https://power.larc.nasa.gov/api/temporal/monthly/point?parameters={PARAMS}&community=AG&longitude={lo}&latitude={la}&start=1981&end=2025&format=JSON"
    for a in range(5):
        try:
            d = json.loads(urllib.request.urlopen(url, timeout=120, context=ctx).read())
            json.dump({"lat": la, "lon": lo, "p": d["properties"]["parameter"]}, open(fn + ".tmp", "w")); os.replace(fn + ".tmp", fn); return
        except Exception as e:
            err = e; time.sleep(4 + 6 * a)
    print("FAIL", p, repr(err)[:120], flush=True)
print(len(pts), "points", flush=True)
with ThreadPoolExecutor(5) as ex: list(ex.map(get, pts))
print("FINISHED", len(os.listdir(OUT)), flush=True)
