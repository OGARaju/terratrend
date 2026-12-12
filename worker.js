/* TerraTrend — data relay (Cloudflare Worker), version 7
 *
 * The page asks this relay for data; the relay fetches it from the right
 * NASA / NOAA service and hands it back in a form the browser may read.
 *
 *   NO2, aerosols  → NASA Giovanni (GES DISC)          needs your Earthdata token
 *   sea ice        → HadISST via NOAA CoastWatch ERDDAP  no token
 *   chlorophyll    → MODIS-Aqua via NOAA CoastWatch ERDDAP  no token
 *   NDVI           → MODIS MOD13Q1 via NASA ORNL DAAC     no token
 *   economy figures → World Bank open data API                            no token
 *   live map layers → NOAA GFS weather model, OISST sea temperature and
 *                     satellite ocean currents, via NOAA CoastWatch ERDDAP   no token
 *
 * Your token is NOT in this file. It lives in the Worker secret EARTHDATA_TOKEN
 * (Settings → Variables and Secrets). Optional variable ALLOWED_ORIGIN: your
 * page's address, to restrict who may use the relay.
 */
const GIOVANNI = "https://api.giovanni.earthdata.nasa.gov/timeseries";
const ERDDAP = "https://coastwatch.pfeg.noaa.gov/erddap/griddap";
const ORNL = "https://modis.ornl.gov/rst/api/v1";

// Giovanni datasets the relay will forward (so it can't be used as a general proxy).
const ALLOWED_DATA = new Set([
  "OMNO2d_003_ColumnAmountNO2TropCloudScreened",   // OMI tropospheric NO2, daily
  "OMAERUVd_003_FinalAerosolOpticalDepth500",      // OMI aerosol optical depth 500 nm, daily
  "OMSO2e_003_ColumnAmountSO2",                    // OMI sulfur dioxide column, daily (eruption plumes)
]);
const DAY = 86400;

class RelayError extends Error {}
const enc = s => s.replace(/\[/g, "%5B").replace(/\]/g, "%5D");
const isNum = x => Number.isFinite(x);

async function getText(url, init) {
  let r;
  try { r = await fetch(url, init); } catch (e) { throw new RelayError("Could not reach " + new URL(url).hostname + "."); }
  return { ok: r.ok, status: r.status, text: await r.text() };
}

/* ---------- NASA Giovanni: daily NO2 / aerosols (CSV passed through) ---------- */
async function giovanni(q, lat, lon, env) {
  if (!env.EARTHDATA_TOKEN) throw new RelayError("Relay is not set up: add the EARTHDATA_TOKEN secret.");
  const data = q.get("data") || "", start = q.get("start") || "", end = q.get("end") || "";
  const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s);
  if (!ALLOWED_DATA.has(data)) throw new RelayError("This dataset is not enabled on the relay.");
  if (!isDate(start) || !isDate(end)) throw new RelayError("start and end must look like 2004-10-01.");
  const loc = `[${lat.toFixed(2)},${lon.toFixed(2)}]`;
  const url = `${GIOVANNI}?data=${data}&location=${encodeURIComponent(loc)}&time=${start}T00:00:00/${end}T23:59:59`;
  const r = await getText(url, { headers: { Authorization: "Bearer " + env.EARTHDATA_TOKEN } });
  if (r.status === 401 || r.status === 403)
    throw new RelayError("NASA rejected the Earthdata token. It has probably expired — generate a new one and update the EARTHDATA_TOKEN secret.");
  if (!r.ok || !/^\d{4}-\d{2}-\d{2}/m.test(r.text))
    throw new RelayError("NASA Giovanni returned no data for this request: " + r.text.slice(0, 200));
  return { body: r.text, ttl: DAY };
}

/* ---------- ERDDAP helper: returns [{date:"YYYY-MM-DD", value}] averaged over the cells returned ---------- */
function parseErddap(text) {
  const by = new Map();
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^(\d{4}-\d{2}-\d{2})T[^,]*,(.*)$/); if (!m) continue;
    const cells = m[2].split(","), v = Number(cells[cells.length - 1]);
    if (!by.has(m[1])) by.set(m[1], []);
    if (isNum(v) && Math.abs(v) < 1e20) by.get(m[1]).push(v);
  }
  return [...by.entries()].filter(([, a]) => a.length).map(([date, a]) => ({ date, value: a.reduce((s, x) => s + x, 0) / a.length }));
}
const toCsv = (label, rows, digits) =>
  `source,${label}\ndate,value\n` + rows.map(r => `${r.date},${r.value.toFixed(digits)}`).join("\n") + "\n";

/* ---------- Sea ice: HadISST monthly concentration, 1 degree, 1979 → latest ---------- */
async function seaIce(lat, lon) {
  const url = `${ERDDAP}/erdHadISSTIce.csv?` + enc(`sic[(1979-01-16):1:(last)][(${lat.toFixed(2)})][(${lon.toFixed(2)})]`);
  const r = await getText(url);
  if (!r.ok) throw new RelayError("The sea-ice server (NOAA ERDDAP) answered " + r.status + ": " + r.text.slice(0, 200));
  const rows = parseErddap(r.text).map(d => ({ date: d.date, value: d.value * 100 }));   // fraction → percent
  if (!rows.length) throw new RelayError("No sea-ice values here (this grid cell is land).");
  return { body: toCsv("HadISST sea ice concentration (percent), NOAA CoastWatch ERDDAP erdHadISSTIce", rows, 2), ttl: 7 * DAY };
}

/* ---------- Chlorophyll: MODIS-Aqua monthly, 4 km, averaged over a small box (cloud gaps) ---------- */
async function chlorophyll(lat, lon) {
  const d = 0.06, hi = (lat + d).toFixed(3), lo = (lat - d).toFixed(3), w = (lon - d).toFixed(3), e = (lon + d).toFixed(3);
  const tries = [];
  for (const v of ["chlor_a", "chlorophyll"]) {
    tries.push(`${v}[0:1:last][(${hi}):1:(${lo})][(${w}):1:(${e})]`);   // latitude stored north → south
    tries.push(`${v}[0:1:last][(${lo}):1:(${hi})][(${w}):1:(${e})]`);   // latitude stored south → north
  }
  let last = "";
  for (const t of tries) {
    const r = await getText(`${ERDDAP}/erdMH1chlamday_R2022SQ.csv?` + enc(t));
    if (r.ok) {
      const rows = parseErddap(r.text);
      if (!rows.length) throw new RelayError("No chlorophyll values here (land, ice, or always cloudy).");
      return { body: toCsv("MODIS-Aqua chlorophyll-a (mg m-3), NOAA CoastWatch ERDDAP erdMH1chlamday_R2022SQ", rows, 4), ttl: 7 * DAY };
    }
    last = r.status + ": " + r.text.slice(0, 200);
  }
  throw new RelayError("The chlorophyll server (NOAA ERDDAP) answered " + last);
}

/* ---------- NDVI: MODIS Terra MOD13Q1 (16-day, 250 m), ~2 km box, up to 6 years per call ---------- */
async function ndvi(q, lat, lon) {
  const now = new Date(), y0 = Math.max(2000, Number(q.get("y0")) || 2000), y1 = Math.min(now.getUTCFullYear(), Number(q.get("y1")) || y0);
  if (!(y1 >= y0) || y1 - y0 > 5) throw new RelayError("Ask for at most 6 years at a time (y0, y1).");
  const dates = [];
  for (let y = y0; y <= y1; y++) for (let doy = 1; doy <= 353; doy += 16) {
    if (y === 2000 && doy < 49) continue;                                   // Terra record starts 18 Feb 2000
    if (Date.UTC(y, 0, doy) > now.getTime()) continue;
    dates.push("A" + y + String(doy).padStart(3, "0"));
  }
  const groups = []; for (let i = 0; i < dates.length; i += 10) groups.push(dates.slice(i, i + 10));   // service limit: 10 dates per request
  // Be gentle with the NDVI server: at most 3 requests at a time, and retry each one up to 3 times.
  const debug = q.get("debug") === "1", notes = [];
  const one = async g => {
    const url = `${ORNL}/MOD13Q1/subset?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&startDate=${g[0]}&endDate=${g[g.length - 1]}&kmAboveBelow=1&kmLeftRight=1`;
    let err = "";
    for (let attempt = 1; attempt <= 3; attempt++) {
      const t0 = Date.now();
      try {
        const r = await getText(url, { headers: { Accept: "application/json", "User-Agent": "EarthTrendDetective-relay/2 (student project)" } });
        notes.push(`${g[0]} try ${attempt}: HTTP ${r.status} in ${Date.now() - t0} ms, ${r.text.length} bytes: ${r.text.slice(0, 80).replace(/\s+/g, " ")}`);
        if (r.ok) return JSON.parse(r.text);
        err = r.status + ": " + r.text.slice(0, 160);
      } catch (e) { err = String(e.message || e); notes.push(`${g[0]} try ${attempt}: ${err}`); }
      await new Promise(res => setTimeout(res, 600 * attempt));
    }
    throw new RelayError(err);
  };
  const results = new Array(groups.length); let next = 0;
  await Promise.all(Array.from({ length: Math.min(3, groups.length) }, async () => {
    while (next < groups.length) { const i = next++; try { results[i] = { status: "fulfilled", value: await one(groups[i]) }; } catch (e) { results[i] = { status: "rejected", reason: e }; } }
  }));
  if (debug) return { body: "NDVI debug — one line per request to modis.ornl.gov\n" + notes.join("\n") + "\n", ttl: 0, nocache: true };
  const ok = results.filter(r => r.status === "fulfilled");
  if (ok.length < Math.ceil(groups.length / 2)) {
    const bad = results.find(r => r.status === "rejected");
    throw new RelayError("The NDVI server (NASA ORNL DAAC) answered " + (bad ? bad.reason.message : "nothing"));
  }
  const rows = [];
  for (const res of ok) for (const s of (res.value.subset || [])) {
    if (!/NDVI/i.test(s.band || "")) continue;
    const m = String(s.modis_date || "").match(/^A(\d{4})(\d{3})$/); if (!m) continue;
    const vals = (s.data || []).map(Number).filter(v => isNum(v) && v > -2001 && v <= 10000);     // fill value is -3000
    if (!vals.length) continue;
    const dt = new Date(Date.UTC(+m[1], 0, +m[2]));
    rows.push({ date: dt.toISOString().slice(0, 10), value: vals.reduce((a, b) => a + b, 0) / vals.length * 0.0001 });
  }
  rows.sort((a, b) => a.date < b.date ? -1 : 1);
  if (!rows.length) throw new RelayError("No NDVI values here (open water or permanent ice).");
  // Only remember complete answers; if some requests failed, a later try can fill the gaps.
  return { body: toCsv("MODIS Terra MOD13Q1 NDVI, NASA ORNL DAAC subset service", rows, 4), ttl: y1 >= now.getUTCFullYear() - 1 ? DAY : 30 * DAY, nocache: ok.length < groups.length };
}

/* ---------- Live global map layers: one coarse (2 degree) snapshot of the whole planet ---------- */
const NX = 180, NY = 91;                                   // longitude -180…178, latitude -90…90, every 2 degrees
async function erddapGrid(dataset, vars, timeSel, stride, hasDepth) {
  const q = vars.map(v => `${v}[${timeSel}]${hasDepth ? "[0]" : ""}[0:${stride}:last][0:${stride}:last]`).join(",");
  const r = await getText(`${ERDDAP}/${dataset}.csv?` + enc(q));
  if (!r.ok) throw new RelayError(`The map-layer server (NOAA ERDDAP, ${dataset}) answered ${r.status}: ${r.text.slice(0, 200)}`);
  const lines = r.text.split(/\r?\n/), head = lines[0].split(",");
  const iLat = head.indexOf("latitude"), iLon = head.indexOf("longitude"), cols = vars.map(v => head.indexOf(v));
  if (iLat < 0 || iLon < 0 || cols.some(c => c < 0)) throw new RelayError(`Unexpected columns from ${dataset}: ${lines[0].slice(0, 120)}`);
  const grids = vars.map(() => new Array(NX * NY).fill(null)); let time = "";
  for (let k = 2; k < lines.length; k++) {
    const c = lines[k].split(","); if (c.length < head.length) continue;
    if (!time) time = c[0];
    const lat = Number(c[iLat]), lon = Number(c[iLon]); if (!isNum(lat) || !isNum(lon)) continue;
    const j = Math.round((lat + 90) / 2), i = Math.round((((lon + 180) % 360 + 360) % 360) / 2) % NX;
    if (j < 0 || j >= NY) continue;
    cols.forEach((ci, n) => { const v = Number(c[ci]); if (c[ci] !== "NaN" && c[ci] !== "" && isNum(v) && Math.abs(v) < 1e20) grids[n][j * NX + i] = v; });
  }
  if (!time) throw new RelayError(`No rows came back from ${dataset}.`);
  return { time, grids };
}
const rounded = (g, f, digits) => g.map(v => v === null ? null : +f(v).toFixed(digits));

async function field(name) {
  if (name === "atmos") {
    const now = new Date().toISOString().slice(0, 13) + ":00:00Z";
    const { time, grids } = await erddapGrid("NCEP_Global_Best", ["tmp2m", "pratesfc", "ugrd10m", "vgrd10m"], `(${now})`, 4, false);
    return { name, time, source: "NOAA GFS weather model (NCEP_Global_Best)", ttl: 3600, vars: {
      temp: rounded(grids[0], k => k - 273.15, 1), rain: rounded(grids[1], x => x * 86400, 1), u: rounded(grids[2], x => x, 1), v: rounded(grids[3], x => x, 1) } };
  }
  if (name === "ocean") {
    let got, ds = "ncdcOisst21NrtAgg_LonPM180";
    try { got = await erddapGrid(ds, ["sst", "anom"], "last", 8, true); }
    catch (e) { ds = "ncdcOisst21Agg_LonPM180"; got = await erddapGrid(ds, ["sst", "anom"], "last", 8, true); }
    const anom = got.grids[1]; let sum = 0, n = 0;                  // Niño-3.4 box: 5°S–5°N, 170°W–120°W
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const lat = -90 + 2 * j, lon = -180 + 2 * i, v = anom[j * NX + i];
      if (v !== null && Math.abs(lat) <= 4 && lon >= -170 && lon <= -120) { sum += v; n++; } }
    return { name, time: got.time, source: `NOAA OISST v2.1 sea surface temperature (${ds})`, ttl: 6 * 3600, nino34: n ? +(sum / n).toFixed(2) : null,
      vars: { sst: rounded(got.grids[0], x => x, 1), anom: rounded(anom, x => x, 2) } };
  }
  if (name === "currents") {
    const { time, grids } = await erddapGrid("miamicurrents", ["u_current", "v_current"], "last", 10, false);
    return { name, time, source: "NOAA near-real-time geostrophic ocean currents (miamicurrents)", ttl: 12 * 3600, vars: { u: rounded(grids[0], x => x, 2), v: rounded(grids[1], x => x, 2) } };
  }
  throw new RelayError("Unknown map layer. Use name=atmos, ocean or currents.");
}

const TRACK_FILES = {
  nepac: "https://www.nhc.noaa.gov/data/hurdat/hurdat2-nepac-1949-2025-092926.txt",
  jma: "https://www.jma.go.jp/jma/jma-eng/jma-center/rsmc-hp-pub-eg/Besttracks/bst_all.zip",
};
/* ---------- Economy: yearly national figures from the World Bank ---------- */
const WB_IND = ["ER.FSH.CAPT.MT", "ER.FSH.AQUA.MT", "AG.YLD.CREL.KG", "NV.AGR.TOTL.CD"];   // wild fish catch, fish farming, cereal yield, farm+forest+fishing output (US$)
async function worldBank(country) {
  if (!/^[A-Za-z]{3}$/.test(country)) throw new RelayError("country must be a three-letter code such as BRA.");
  const out = { country: country.toUpperCase(), name: "", series: {} };
  const got = await Promise.allSettled(WB_IND.map(async id => {
    const r = await getText(`https://api.worldbank.org/v2/country/${country}/indicator/${id}?format=json&per_page=200&date=1980:2030`);
    if (!r.ok) throw new RelayError(r.status + "");
    const j = JSON.parse(r.text), rows = Array.isArray(j) && Array.isArray(j[1]) ? j[1] : [];
    const pts = rows.filter(x => x && x.value !== null && isNum(Number(x.value))).map(x => [Number(x.date), Number(x.value)]).sort((a, b) => a[0] - b[0]);
    if (rows[0] && rows[0].country) out.name = rows[0].country.value;
    if (pts.length) out.series[id] = pts;
  }));
  if (!Object.keys(out.series).length) throw new RelayError(got.every(g => g.status === "rejected") ? "The World Bank data service did not answer." : "The World Bank has no figures for this country.");
  return out;
}

export default {
  async fetch(request, env, ctx) {
    const cors = { "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Vary": "Origin" };
    const reply = (body, status) => new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8", ...cors } });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "GET") return reply("Only GET is supported.", 405);

    const q = new URL(request.url).searchParams;
    const source = q.get("source") || (q.get("data") ? "giovanni" : "");
    const lat = Number(q.get("lat")), lon = Number(q.get("lon"));
    if (!["giovanni", "seaice", "chl", "ndvi", "field", "wb", "tracks"].includes(source)) return reply("Unknown source. Use source=seaice, chl, ndvi, field or wb, or data=<Giovanni dataset>.", 400);
    if (source === "tracks") {      // storm-track archives, passed through unchanged for the data collector page
      const u = TRACK_FILES[q.get("name") || ""]; if (!u) return reply("name must be nepac or jma.", 400);
      let r; try { r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 (EarthTrendDetective relay)" } }); } catch (e) { return reply("The storm archive did not answer.", 502); }
      if (!r.ok) return reply("The storm archive answered " + r.status + ".", 502);
      return new Response(r.body, { status: 200, headers: { "Content-Type": "application/octet-stream", ...cors } });
    }
    if (source === "wb") {
      const country = (q.get("country") || "").toUpperCase(), cache = typeof caches !== "undefined" && caches.default, key = new Request(`https://relay.cache/wb/${country}`);
      const json = { "Content-Type": "application/json; charset=utf-8", ...cors };
      if (cache) { const hit = await cache.match(key); if (hit) return new Response(hit.body, { status: 200, headers: { ...json, "X-Relay-Cache": "hit" } }); }
      let out;
      try { out = await worldBank(country); } catch (e) { return reply(e instanceof RelayError ? e.message : "Relay error: " + String(e && e.message || e).slice(0, 200), 502); }
      const body = JSON.stringify(out);
      if (cache) ctx.waitUntil(cache.put(key, new Response(body, { headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${7 * DAY}` } })));
      return new Response(body, { status: 200, headers: { ...json, "X-Relay-Cache": "miss" } });
    }
    if (source === "field") {
      const name = q.get("name") || "", slot = Math.floor(Date.now() / 3600000);
      const cache = typeof caches !== "undefined" && caches.default, key = new Request(`https://relay.cache/field/${name}?h=${name === "atmos" ? slot : Math.floor(slot / 6)}`);
      const json = { "Content-Type": "application/json; charset=utf-8", ...cors };
      if (cache) { const hit = await cache.match(key); if (hit) return new Response(hit.body, { status: 200, headers: { ...json, "X-Relay-Cache": "hit" } }); }
      let out;
      try { out = await field(name); } catch (e) { return reply(e instanceof RelayError ? e.message : "Relay error: " + String(e && e.message || e).slice(0, 200), 502); }
      const body = JSON.stringify({ nx: NX, ny: NY, lon0: -180, lat0: -90, step: 2, ...out });
      if (cache) ctx.waitUntil(cache.put(key, new Response(body, { headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${out.ttl}` } })));
      return new Response(body, { status: 200, headers: { ...json, "X-Relay-Cache": "miss" } });
    }
    if (q.get("lat") === null || q.get("lon") === null || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180))
      return reply("lat and lon are required (lat −90…90, lon −180…180).", 400);

    // Cache finished answers so repeat clicks are instant and the data servers aren't hammered.
    const cache = typeof caches !== "undefined" && caches.default;
    const key = new Request("https://relay.cache/" + source + "?" + ["data", "start", "end", "y0", "y1"].map(k => k + "=" + (q.get(k) || "")).join("&") + `&lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`);
    if (cache) { const hit = await cache.match(key); if (hit) return new Response(hit.body, { status: 200, headers: { "Content-Type": "text/csv; charset=utf-8", ...cors, "X-Relay-Cache": "hit" } }); }

    let out;
    try {
      out = source === "giovanni" ? await giovanni(q, lat, lon, env)
          : source === "seaice" ? await seaIce(lat, lon)
          : source === "chl" ? await chlorophyll(lat, lon)
          : await ndvi(q, lat, lon);
    } catch (e) {
      return reply(e instanceof RelayError ? e.message : "Relay error: " + String(e && e.message || e).slice(0, 200), 502);
    }
    const headers = { "Content-Type": "text/csv; charset=utf-8", "Cache-Control": `public, max-age=${out.ttl}` };
    if (out.nocache) return new Response(out.body, { status: 200, headers: { "Content-Type": out.ttl ? "text/csv; charset=utf-8" : "text/plain; charset=utf-8", ...cors, "X-Relay-Cache": "skip" } });
    if (cache) ctx.waitUntil(cache.put(key, new Response(out.body, { headers })));
    return new Response(out.body, { status: 200, headers: { ...headers, ...cors, "X-Relay-Cache": "miss" } });
  },
};
