"use strict";
/* =====================================================================
   VARIABLES (NASA POWER monthly point API: MERRA-2 reanalysis + CERES)
   ===================================================================== */
const VARS = {
  T2M:{name:"Air temperature", unit:"°C", scale:1, start:1981, src:"MERRA-2 reanalysis",
    def:"How warm the air is about 2 meters above the surface — roughly head height.", up:"Warming", down:"Cooling", upW:"warmer", downW:"cooler"},
  T2M_MAX:{name:"Hottest temperature each month", unit:"°C", scale:1, start:1981, src:"MERRA-2 reanalysis",
    def:"The single highest air temperature reached during each month. Tracks heat extremes.", up:"Heat extremes rising", down:"Heat extremes falling", upW:"hotter at its peak", downW:"less extreme"},
  T2M_MIN:{name:"Coldest temperature each month", unit:"°C", scale:1, start:1981, src:"MERRA-2 reanalysis",
    def:"The single lowest air temperature reached during each month. Tracks cold extremes.", up:"Cold extremes easing", down:"Cold extremes deepening", upW:"milder at its coldest", downW:"colder at its coldest"},
  TS:{name:"Surface temperature", unit:"°C", scale:1, start:1981, src:"MERRA-2 reanalysis",
    def:"The temperature of the surface itself — ground, ice, or the top of the ocean (skin temperature).", up:"Surface warming", down:"Surface cooling", upW:"warmer", downW:"cooler"},
  SST:{param:"TS", name:"Sea surface temperature", unit:"°C", scale:1, start:1981, src:"MERRA-2 reanalysis (ocean skin temperature)",
    def:"How warm the very top of the ocean is. Warmer seas fuel stronger storms and stress coral reefs.", up:"Ocean warming", down:"Ocean cooling", upW:"warmer", downW:"cooler"},
  PRECTOTCORR:{name:"Precipitation", unit:"mm/day", scale:1, start:1981, src:"MERRA-2 (bias-corrected)",
    def:"Rain and melted snow reaching the surface, as the average millimeters per day.", up:"Getting wetter", down:"Getting drier", upW:"wetter", downW:"drier"},
  GWETROOT:{name:"Root-zone soil moisture", unit:"%", scale:100, start:1981, src:"MERRA-2 land model",
    def:"How full of water the soil is where plant roots grow (0% = bone dry, 100% = saturated).", up:"Soil getting wetter", down:"Soil drying out", upW:"wetter", downW:"drier"},
  GWETTOP:{name:"Surface soil moisture", unit:"%", scale:100, start:1981, src:"MERRA-2 land model",
    def:"How wet the top few centimeters of soil are. Reacts quickly to rain and heat.", up:"Surface getting wetter", down:"Surface drying out", upW:"wetter", downW:"drier"},
  RH2M:{name:"Relative humidity", unit:"%", scale:1, start:1981, src:"MERRA-2 reanalysis",
    def:"How close the air is to being saturated with water vapor, as a percent.", up:"More humid", down:"Less humid", upW:"more humid", downW:"less humid"},
  QV2M:{name:"Water vapor in the air", unit:"g/kg", scale:1, start:1981, src:"MERRA-2 reanalysis",
    def:"Grams of water vapor in each kilogram of air. Warmer air can hold more, and more evaporates from warm seas.", up:"More water vapor", down:"Less water vapor", upW:"moister", downW:"drier"},
  ALLSKY_SFC_SW_DWN:{name:"Sunlight at the surface", unit:"kWh/m²/day", scale:1, start:1984, src:"CERES / GEWEX SRB satellites",
    def:"Solar energy reaching the surface each day after clouds, haze, dust and smoke block some of it.", up:"Sunnier", down:"Dimmer", upW:"sunnier", downW:"dimmer"},
  CLOUD_AMT:{name:"Cloud cover", unit:"%", scale:1, start:1984, src:"CERES / GEWEX SRB satellites",
    def:"The percent of the sky covered by clouds, averaged over the month.", up:"Cloudier", down:"Clearer skies", upW:"cloudier", downW:"clearer"},
  WS2M:{name:"Wind speed near the ground", unit:"m/s", scale:1, start:1981, src:"MERRA-2 reanalysis",
    def:"Average wind speed 2 meters above the ground.", up:"Windier", down:"Calmer", upW:"windier", downW:"calmer"},
  WS10M:{name:"Wind speed", unit:"m/s", scale:1, start:1981, src:"MERRA-2 reanalysis",
    def:"Average wind speed 10 meters above the surface — the standard height for weather and ocean winds.", up:"Windier", down:"Calmer", upW:"windier", downW:"calmer"},
  /* Built-in satellite records from NASA Giovanni / GES DISC (see GIO below) */
  NO2:{gio:"no2", gid:"OMNO2d_003_ColumnAmountNO2TropCloudScreened", liveScale:1e-15, name:"Nitrogen dioxide (NO₂) pollution", lname:"NO₂ pollution", unit:"×10¹⁵ molecules/cm²", scale:0.01, start:2005, end:2025, cellKm:25,
    src:"OMI instrument on NASA's Aura satellite (OMNO2d v003, cloud-screened tropospheric NO₂ column)",
    def:"A gas from car exhaust, power plants and factories. The satellite measures how much of it sits in the column of air above the city.", up:"NO₂ pollution rising", down:"NO₂ pollution falling", upW:"more polluted with NO₂", downW:"cleaner"},
  AOD:{gio:"aod", gid:"OMAERUVd_003_FinalAerosolOpticalDepth500", liveScale:1, name:"Aerosols (haze, smoke and dust)", lname:"aerosol optical depth", unit:"AOD", scale:0.001, start:2005, end:2025, cellKm:100,
    src:"OMI instrument on NASA's Aura satellite (OMAERUVd v003, aerosol optical depth at 500 nm)",
    def:"Aerosol optical depth (AOD): how much tiny particles in the air — haze, smoke, dust — block sunlight. Near 0 is crystal clear; above 0.5 is very hazy.", up:"Getting hazier", down:"Air clearing", upW:"hazier", downW:"clearer"},
  /* Live-only records fetched through the relay (no built-in copy) */
  SEAICE:{gio:"seaice", live:"seaice", minN:1, liveScale:1, name:"Sea ice cover", lname:"sea ice cover", unit:"%", scale:1, start:1979, cellKm:100, prov:"NOAA CoastWatch ERDDAP",
    src:"HadISST sea-ice concentration (UK Met Office Hadley Centre), monthly",
    about:"about 100 km across. HadISST blends satellite microwave measurements (since late 1978) with ice charts into a complete monthly record, so there are no gaps. A yearly mean mixes the frozen and melted seasons — tick “Show monthly values” to see the seasonal swing",
    def:"The percent of the sea surface covered by floating ice, averaged over each month. 0% is open water; 100% is solid pack ice.", up:"Sea ice growing", down:"Sea ice shrinking", upW:"icier", downW:"less icy"},
  CHL:{gio:"chl", live:"chl", minN:1, liveScale:1, name:"Chlorophyll (ocean plant life)", lname:"chlorophyll", unit:"mg/m³", scale:1, start:2003, cellKm:12, prov:"NOAA CoastWatch ERDDAP",
    src:"MODIS instrument on NASA's Aqua satellite (chlorophyll-a, monthly, 4 km)",
    about:"about 12 km across (a 3 × 3 block of 4 km pixels). The satellite sees ocean colour only through clear sky, so cloudy months are missing; MODIS-Aqua has measured since mid-2002",
    def:"The green pigment in phytoplankton — the microscopic plants at the base of the ocean food web. More chlorophyll means more plant life in the water.", up:"More phytoplankton", down:"Less phytoplankton", upW:"richer in phytoplankton", downW:"poorer in phytoplankton"},
  NDVI:{gio:"ndvi", live:"ndvi", minN:1, liveScale:1, allowNeg:true, maxPts:1, name:"Vegetation greenness (NDVI)", lname:"vegetation greenness (NDVI)", unit:"NDVI", scale:1, start:2000, cellKm:2, prov:"NASA ORNL DAAC",
    src:"MODIS instrument on NASA's Terra satellite (MOD13Q1 NDVI, 16-day, 250 m)",
    about:"about 2 km across (a block of 250 m pixels). MODIS-Terra has measured since February 2000; each value is the best clear view in a 16-day window, averaged by month",
    def:"How green the land is, from 0 (bare rock, sand or snow) to about 0.9 (dense forest). Satellites measure it from the way leaves reflect light.", up:"Greening", down:"Browning", upW:"greener", downW:"less green"},
};
VARS.SO2={gio:"so2", gid:"OMSO2e_003_ColumnAmountSO2", liveScale:1, minN:2, keepDays:5, allowNeg:true, name:"Sulfur dioxide (SO₂)", lname:"sulfur dioxide", unit:"DU", scale:1, start:2005, cellKm:25,
  src:"OMI instrument on NASA's Aura satellite (OMSO2e v003, SO₂ column)", about:"about 25 km across. OMI has measured once a day since late 2004; each monthly value averages the clear-sky days. Ordinary SO₂ levels are close to the instrument's noise, so small wiggles mean little, but eruption plumes and big smelters stand out clearly",
  def:"A sharp-smelling gas from volcanoes, coal burning and metal smelting, measured in Dobson Units (DU). A sudden spike usually means an eruption plume passed over.", up:"SO₂ rising", down:"SO₂ falling", upW:"more polluted with SO₂", downW:"cleaner"};
VARS.SO2.id="SO2"; VARS.SO2.param="SO2";
const LIVE_EXTRA={
  polarOcean:[["SEAICE","Shrinking sea ice is one of the clearest signs of polar warming."],["CHL","Less ice lets in more light for plankton blooms."]],
  ocean:[["CHL","Phytoplankton feed the ocean food web and respond to warming and runoff."]],
  dry:[["NDVI","Shows whether the land is greening or turning to desert."]],
  tropical:[["NDVI","Tracks forest loss, regrowth and drought stress."]],
  temperate:[["NDVI","Shows longer growing seasons, farming changes and drought."]],
  polar:[["NDVI","Tundra is greening as the Arctic warms."]],
  urban:[["NDVI","Shows whether the city is gaining or losing green space."]],
};
const GIO_WHY={NO2:"Traffic and industry show up from space — many cities are getting cleaner, others dirtier.", AOD:"Haze, smoke and dust change with pollution rules, fires and drought."};
Object.entries(VARS).forEach(([k,v])=>{ v.id=k; v.param=v.param||k; });

/* Place types → which variables are relevant there (first three are suggested) */
const PLACE = {
  ocean:{label:"Ocean", icon:"〰", why:"Over open water, the ocean's temperature, winds and rainfall are the big stories. Soil readings don't apply here.",
    vars:[["SST","Warming seas are one of the clearest climate signals."],["WS10M","Ocean winds drive waves, currents and upwelling."],["PRECTOTCORR","Rain over the ocean shifts as the climate warms."],"T2M","QV2M","CLOUD_AMT","ALLSKY_SFC_SW_DWN"],
    upload:"Have chlorophyll, sea-ice or sea-level data from NASA Giovanni or PO.DAAC? Load the CSV here."},
  polarOcean:{label:"Polar ocean", icon:"❄", why:"Polar seas are where warming shows up fastest — and where sea ice is shrinking.",
    vars:[["T2M","The Arctic is warming several times faster than the global average."],["SST","Open water absorbs more sunlight than ice, speeding up warming."],["WS10M","Winds push sea ice around and mix the ocean."],"PRECTOTCORR","CLOUD_AMT","ALLSKY_SFC_SW_DWN","QV2M"],
    upload:"Have sea-ice concentration data (e.g. MERRA-2 FRSEAICE from Giovanni)? Load the CSV here."},
  polar:{label:"Polar / ice", icon:"❄", why:"High-latitude places are warming faster than almost anywhere on Earth, especially in winter.",
    vars:[["T2M","Polar amplification makes temperature the strongest signal here."],["T2M_MIN","Winters are warming fastest, so the coldest days change most."],["TS","Shows whether the ice and snow surface itself is warming."],"PRECTOTCORR","CLOUD_AMT","ALLSKY_SFC_SW_DWN","WS10M"],
    upload:"Have snow-cover data (e.g. MODIS from Giovanni)? Load the CSV here."},
  urban:{label:"City", icon:"▦", why:"Cities trap heat and change local weather. Heat extremes, humidity and sunlight dimmed by haze are worth testing.",
    vars:[["T2M_MAX","Heat waves are the most dangerous weather change for cities."],["T2M","The overall warming trend, including urban heat."],["RH2M","Heat plus humidity raises health risk."],"PRECTOTCORR","ALLSKY_SFC_SW_DWN","TS","WS2M","CLOUD_AMT"],
    upload:"Have other air-quality data from Giovanni (ozone, PM2.5, SO₂)? Load the CSV here.",
    uploadNoGio:"NO₂ and aerosol records are built in for cities above 300,000 people. For this place, download them from NASA Giovanni and load the CSV here."},
  dry:{label:"Dry land / desert", icon:"◌", why:"In dry regions small changes in rain and soil water matter a lot — many are getting drier and hotter.",
    vars:[["PRECTOTCORR","In dry places every millimeter of rain counts."],["GWETROOT","Shows whether drought is deepening for plants."],["T2M_MAX","Desert heat extremes are intensifying in many regions."],"GWETTOP","T2M","ALLSKY_SFC_SW_DWN","RH2M","WS2M"],
    upload:"Have vegetation (MODIS NDVI) or dust (aerosol) data from Giovanni? Load the CSV here."},
  tropical:{label:"Humid tropics", icon:"♣", why:"In the tropics, rainfall and soil water shape rainforests and farms; changes here affect the whole planet.",
    vars:[["PRECTOTCORR","Tropical rainfall patterns are shifting."],["GWETROOT","Rainforests depend on deep soil water during dry seasons."],["T2M","Even small warming stresses tropical ecosystems."],"RH2M","QV2M","CLOUD_AMT","ALLSKY_SFC_SW_DWN","GWETTOP"],
    upload:"Have vegetation (MODIS NDVI) or fire data from Giovanni? Load the CSV here."},
  temperate:{label:"Mid-latitude land", icon:"◍", why:"In the mid-latitudes, temperature, rainfall and soil moisture all show changes worth testing.",
    vars:[["T2M","A clear place to start — most mid-latitude land is warming."],["PRECTOTCORR","Some regions are getting wetter, others drier."],["GWETROOT","Soil moisture links rain and heat to crops and drought."],"T2M_MAX","T2M_MIN","QV2M","CLOUD_AMT","ALLSKY_SFC_SW_DWN","WS2M","GWETTOP"],
    upload:"Have other NASA data (GPM rainfall, GLDAS, MODIS) from Giovanni? Load the CSV here."},
};

const EXAMPLES = [
  {label:"Arctic warming", sub:"Svalbard", lat:80.1, lon:32.5, v:"T2M"},
  {label:"City heat", sub:"Kuwait City", city:"Kuwait City", v:"T2M_MAX"},
  {label:"City air", sub:"Tehran", city:"Tehran", v:"NO2"},
  {label:"Sea ice", sub:"Kara Sea", lat:80, lon:75, v:"SEAICE", live:true},
  {label:"Forest greenness", sub:"Rondônia", lat:-10.5, lon:-63.2, v:"NDVI", live:true},
  {label:"Warming sea", sub:"Gulf of Maine", lat:43, lon:-68, v:"SST"},
  {label:"Drying soils", sub:"Central Chile", lat:-34.5, lon:-71.0, v:"GWETROOT"},
];

/* =====================================================================
   STATISTICS
   ===================================================================== */
const S = {};
S.mean = a => a.reduce((s,x)=>s+x,0)/a.length;
S.median = a => { const b=[...a].sort((x,y)=>x-y), n=b.length; return n%2?b[(n-1)/2]:(b[n/2-1]+b[n/2])/2; };
S.erf = x => { const t=1/(1+0.3275911*Math.abs(x)); const y=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x); return x>=0?y:-y; };
S.normCdf = z => 0.5*(1+S.erf(z/Math.SQRT2));
S.lgamma = x => { const c=[76.18009172947146,-86.50532032941677,24.01409824083091,-1.231739572450155,0.1208650973866179e-2,-0.5395239384953e-5]; let y=x, tmp=x+5.5; tmp-=(x+0.5)*Math.log(tmp); let ser=1.000000000190015; for(const k of c) ser+=k/++y; return -tmp+Math.log(2.5066282746310005*ser/x); };
S.betacf = (a,b,x) => { const MAXIT=200,EPS=3e-14,FPMIN=1e-300; let qab=a+b,qap=a+1,qam=a-1,c=1,d=1-qab*x/qap; if(Math.abs(d)<FPMIN)d=FPMIN; d=1/d; let h=d;
  for(let m=1;m<=MAXIT;m++){ const m2=2*m; let aa=m*(b-m)*x/((qam+m2)*(a+m2)); d=1+aa*d; if(Math.abs(d)<FPMIN)d=FPMIN; c=1+aa/c; if(Math.abs(c)<FPMIN)c=FPMIN; d=1/d; h*=d*c;
    aa=-(a+m)*(qab+m)*x/((a+m2)*(qap+m2)); d=1+aa*d; if(Math.abs(d)<FPMIN)d=FPMIN; c=1+aa/c; if(Math.abs(c)<FPMIN)c=FPMIN; d=1/d; const del=d*c; h*=del; if(Math.abs(del-1)<EPS)break; } return h; };
S.ibeta = (a,b,x) => { if(x<=0)return 0; if(x>=1)return 1; const bt=Math.exp(S.lgamma(a+b)-S.lgamma(a)-S.lgamma(b)+a*Math.log(x)+b*Math.log(1-x));
  return x<(a+1)/(a+b+2) ? bt*S.betacf(a,b,x)/a : 1-bt*S.betacf(b,a,1-x)/b; };
S.tP2 = (t,df) => S.ibeta(df/2, 0.5, df/(df+t*t));
S.tCrit = (df,alpha=0.05) => { let lo=0,hi=50; for(let i=0;i<100;i++){ const mid=(lo+hi)/2; if(S.tP2(mid,df)>alpha) lo=mid; else hi=mid; } return (lo+hi)/2; };
S.ols = (x,y) => {
  const n=x.length, mx=S.mean(x), my=S.mean(y);
  let sxx=0,sxy=0,syy=0; for(let i=0;i<n;i++){ sxx+=(x[i]-mx)**2; sxy+=(x[i]-mx)*(y[i]-my); syy+=(y[i]-my)**2; }
  const b=sxy/sxx, a=my-b*mx; let sse=0; const res=[];
  for(let i=0;i<n;i++){ const r=y[i]-(a+b*x[i]); res.push(r); sse+=r*r; }
  const df=n-2, se=Math.sqrt(sse/df/sxx), t=b/se, p=S.tP2(Math.abs(t),df), tc=S.tCrit(df);
  return {n,mx,my,sxx,sxy,syy,sse,b,a,df,se,t,p,tc,lo:b-tc*se,hi:b+tc*se,r2:syy>0?1-sse/syy:0,res};
};
S.lag1 = r => { const m=S.mean(r); let num=0,den=0; for(let i=0;i<r.length;i++){ den+=(r[i]-m)**2; if(i>0) num+=(r[i]-m)*(r[i-1]-m); } return den>0?num/den:0; };
S.mannKendall = (x,y) => {
  const n=y.length; let s=0; const slopes=[];
  for(let i=0;i<n-1;i++) for(let j=i+1;j<n;j++){ const d=y[j]-y[i]; s+=d>0?1:d<0?-1:0; slopes.push(d/(x[j]-x[i])); }
  const counts={}; y.forEach(v=>{ const k=v.toFixed(6); counts[k]=(counts[k]||0)+1; });
  let tieSum=0; Object.values(counts).forEach(t=>{ if(t>1) tieSum+=t*(t-1)*(2*t+5); });
  const varS=(n*(n-1)*(2*n+5)-tieSum)/18;
  const z = s>0?(s-1)/Math.sqrt(varS) : s<0?(s+1)/Math.sqrt(varS) : 0;
  const p = 2*(1-S.normCdf(Math.abs(z)));
  const tau = s/(n*(n-1)/2);
  slopes.sort((a,b)=>a-b);
  const N=slopes.length, sen=S.median(slopes), C=1.959964*Math.sqrt(varS);
  const M1=Math.max(0,Math.round((N-C)/2)-1), M2=Math.min(N-1,Math.round((N+C)/2));
  const senInt = S.median(y.map((v,i)=>v-sen*x[i]));
  return {n,s,varS,z,p,tau,N,sen,senLo:slopes[M1],senHi:slopes[M2],senInt,tieSum,M1:M1+1,M2:M2+1};
};

/* =====================================================================
   DATA (live NASA POWER; region = average of sample points)
   ===================================================================== */
const cache = new Map();
const POWER = "https://power.larc.nasa.gov/api/temporal";
async function fetchPower(lat, lon, v){
  const key = `${v.param}|${lat.toFixed(2)}|${lon.toFixed(2)}`;
  if(cache.has(key)) return cache.get(key);
  let end = new Date().getFullYear()-1, lastErr;
  for(let tries=0; tries<3; tries++, end--){
    const url = `${POWER}/monthly/point?parameters=${v.param}&community=AG&longitude=${lon.toFixed(3)}&latitude=${lat.toFixed(3)}&start=${v.start}&end=${end}&format=JSON`;
    let r;
    try { r = await fetch(url); }
    catch(e){ const err=new Error("network"); err.kind="network"; err.url=url; throw err; }
    if(!r.ok){ lastErr = new Error("HTTP "+r.status); lastErr.kind="http"; lastErr.url=url; if(r.status===422||r.status===400) continue; throw lastErr; }
    const j = await r.json();
    const raw = j?.properties?.parameter?.[v.param];
    if(!raw){ lastErr=new Error("No values in response"); lastErr.kind="empty"; lastErr.url=url; continue; }
    const fill = j?.header?.fill_value ?? -999;
    const monthly = [];
    for(const [k,val] of Object.entries(raw)){
      const yr=+k.slice(0,4), mo=+k.slice(4,6);
      if(mo<1||mo>12||val===fill||val==null||val<=-998) continue;
      monthly.push({year:yr, month:mo, t:yr+(mo-0.5)/12, value:val*v.scale});
    }
    monthly.sort((a,b)=>a.t-b.t);
    const out = {monthly, url};
    cache.set(key,out); return out;
  }
  throw lastErr || new Error("No data");
}
async function fetchSeries(v, points){
  const res = await Promise.allSettled(points.map(p=>fetchPower(p[1],p[0],v)));
  const ok = res.map((r,i)=>({r,p:points[i]})).filter(o=>o.r.status==="fulfilled" && o.r.value.monthly.length);
  if(!ok.length){ const bad=res.find(r=>r.status==="rejected"); throw bad ? bad.reason : new Error("No data"); }
  if(ok.length===1) return {...ok[0].r.value, points:[ok[0].p], tried:points.length};
  const by=new Map();
  ok.forEach(o=>o.r.value.monthly.forEach(m=>{ const k=m.year*100+m.month; if(!by.has(k)) by.set(k,{year:m.year,month:m.month,t:m.t,vals:[]}); by.get(k).vals.push(m.value); }));
  const need=Math.ceil(ok.length/2);
  const monthly=[...by.values()].filter(d=>d.vals.length>=need).map(d=>({year:d.year,month:d.month,t:d.t,value:S.mean(d.vals)})).sort((a,b)=>a.t-b.t);
  return {monthly, url:ok[0].r.value.url, points:ok.map(o=>o.p), tried:points.length};
}
/* ---- Built-in Giovanni / GES DISC records (OMI NO₂ and aerosols for big cities) ---- */
const GIO = window.GIO || {t0:0,n:0,made:"",no2:{res:0.25,cells:{}},aod:{res:1,cells:{}}};
const GIO_MINPOP = 3e5;
/* LIVE DATA: paste the address of your Giovanni relay (the Cloudflare Worker) between the quotes,
   e.g. "https://earth-relay.yourname.workers.dev". Leave it empty to use only the built-in records. */
const GIO_RELAY = (window.TERRATREND_CONFIG && window.TERRATREND_CONFIG.relayUrl) || "";   // set in js/config.js
const gioLive = () => !!GIO_RELAY;
async function fetchGioLive(v,lat,lon){
  const key=`gio|${v.id}|${lat.toFixed(2)}|${lon.toFixed(2)}`; if(cache.has(key)) return cache.get(key);
  const end=new Date().toISOString().slice(0,10);
  const base=GIO_RELAY.replace(/\/+$/,""), ll=`lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`, urls=[];
  if(v.live==="ndvi"){ const yN=new Date().getFullYear(); for(let y=2000;y<=yN;y+=6) urls.push(`${base}/?source=ndvi&${ll}&y0=${y}&y1=${Math.min(yN,y+5)}`); }
  else if(v.live) urls.push(`${base}/?source=${v.live}&${ll}`);
  else urls.push(`${base}/?data=${v.gid}&${ll}&start=2004-10-01&end=${end}`);
  // Two requests at a time, so a slow data server isn't flooded; a few failed pieces are tolerated.
  const got=[], fails=[]; let nx=0;
  await Promise.all([0,1].map(async()=>{ while(nx<urls.length){ const url=urls[nx++];
    try{ let r; try{ r=await fetch(url); }catch(e){ throw new Error("network"); }
      const t=await r.text(); if(!r.ok) throw new Error(t.slice(0,200)); got.push(t); }
    catch(e){ fails.push(e.message); } } }));
  if(fails.length>urls.length*0.4) throw Object.assign(new Error(fails[0]),{kind:"relay"});
  const text=got.join("\n");
  const by=new Map(), days=[];
  for(const line of text.split(/\r?\n/)){
    const m=line.match(/^(\d{4})-(\d{2})-\d{2}[^,]*,(.+)$/); if(!m) continue;
    const val=+m[3]; if(!Number.isFinite(val)||Math.abs(val)>1e29||val<=-9000) continue;
    const k=+m[1]*12+(+m[2]-1); if(!by.has(k)) by.set(k,[]); by.get(k).push(val);
    if(v.keepDays&&val>=v.keepDays) days.push({date:line.slice(0,10),year:+m[1],month:+m[2],value:val*v.liveScale});
  }
  const monthly=[...by.entries()].filter(([k,a])=>a.length>=(v.minN||3)).sort((x,y)=>x[0]-y[0])
    .map(([k,a])=>{ const yr=Math.floor(k/12), mo=k%12+1; return {year:yr,month:mo,t:yr+(mo-0.5)/12,value:(v.allowNeg?S.mean(a):Math.max(0,S.mean(a)))*v.liveScale}; });
  const out={monthly,days}; cache.set(key,out); return out;
}
function gioKey(kind,lat,lon){ const r=GIO[kind].res; return Math.floor(lat/r)+","+Math.floor(lon/r); }
function gioCellAt(kind,lat,lon){ const k=gioKey(kind,lat,lon); return GIO[kind].cells[k]?k:null; }
function gioPoints(v,a){
  const kind=v.gio, out=new Map();
  if(!GIO[kind]) return [];
  if(a.f){
    for(const c of CITIES){ if(c.pop<GIO_MINPOP||!inBounds(a.f._b,c.lon,c.lat)) continue; const k=gioCellAt(kind,c.lat,c.lon); if(!k||out.has(k)) continue;
      if(d3.geoContains(a.f,[c.lon,c.lat])) out.set(k,{k,name:c.name,lon:c.lon,lat:c.lat}); }
  } else {
    const [lon,lat]=a.pts[0]; let k=gioCellAt(kind,lat,lon);
    if(k) out.set(k,{k,name:st.title,lon,lat});
    else { const near=nearestCity(lat,lon,40,GIO_MINPOP); const c=near&&near.city; k=c&&gioCellAt(kind,c.lat,c.lon); if(k) out.set(k,{k,name:c.name,lon:c.lon,lat:c.lat,nearKm:near.km}); }
  }
  return [...out.values()];
}
function gioSeries(v,k){
  const arr=GIO[v.gio].cells[k], out=[];
  for(let i=0;i<arr.length;i++){ if(arr[i]<0) continue; const mi=GIO.t0+i, yr=Math.floor(mi/12), mo=mi%12+1; out.push({year:yr,month:mo,t:yr+(mo-0.5)/12,value:arr[i]*v.scale}); }
  return out;
}
function ndviNearest(){
  const L=(window.NDVI_FALLBACK&&window.NDVI_FALLBACK.places)||[]; let best=null;
  for(const p of L){ const R=Math.PI/180, q=Math.sin((p.lat-st.lat)*R/2)**2+Math.cos(st.lat*R)*Math.cos(p.lat*R)*Math.sin((p.lon-st.lon)*R/2)**2, km=12742*Math.asin(Math.sqrt(q)); if(km<=150&&(!best||km<best.km)) best={p,km}; }
  return best&&{name:best.p.name,lat:best.p.lat,lon:best.p.lon,km:best.km,monthly:best.p.m.map(r=>({year:r[0],month:r[1],t:r[0]+(r[1]-0.5)/12,value:r[2]}))};
}
async function fetchGio(v,a){
  if(gioLive()){
    const pts=a.f?samplePoints(a.f,v.maxPts||9):a.pts;
    const res=await Promise.allSettled(pts.map(p=>fetchGioLive(v,p[1],p[0])));
    const ok=res.map((r,i)=>({r,p:pts[i]})).filter(o=>o.r.status==="fulfilled"&&o.r.value.monthly.length>=36);
    if(ok.length&&a.f){ samplePts=ok.map(o=>o.p); needs=true; }
    if(ok.length){
      let monthly=ok[0].r.value.monthly;
      if(ok.length>1){ const by=new Map();
        ok.forEach(o=>o.r.value.monthly.forEach(m=>{ const k=m.year*100+m.month; if(!by.has(k)) by.set(k,{year:m.year,month:m.month,t:m.t,vals:[]}); by.get(k).vals.push(m.value); }));
        const need=Math.ceil(ok.length/2);
        monthly=[...by.values()].filter(d=>d.vals.length>=need).map(d=>({year:d.year,month:d.month,t:d.t,value:S.mean(d.vals)})).sort((x,y)=>x.t-y.t); }
      return {monthly, points:ok.map(o=>o.p), live:true};
    }
    const bad=res.find(r=>r.status==="rejected"); st.relayErr=bad?bad.reason.message:"";
    if(!gioPoints(v,a).length&&!(v.id==="NDVI"&&ndviNearest())) throw Object.assign(new Error(st.relayErr||"No data"),{kind:bad?"relay":"gio"});
  }
  if(v.id==="NDVI"){ const nb=ndviNearest(); if(nb) return {monthly:nb.monthly, points:[[nb.lon,nb.lat]], gio:[{name:nb.name,lon:nb.lon,lat:nb.lat,nearKm:nb.km>5?nb.km:0}]}; }
  const P=gioPoints(v,a);
  if(!P.length) throw Object.assign(new Error("none"),{kind:"gio"});
  const series=P.map(p=>gioSeries(v,p.k)); let monthly;
  if(P.length===1) monthly=series[0];
  else { const by=new Map();
    series.forEach(sr=>sr.forEach(m=>{ const k=m.year*100+m.month; if(!by.has(k)) by.set(k,{year:m.year,month:m.month,t:m.t,vals:[]}); by.get(k).vals.push(m.value); }));
    const need=Math.ceil(P.length/2);
    monthly=[...by.values()].filter(d=>d.vals.length>=need).map(d=>({year:d.year,month:d.month,t:d.t,value:S.mean(d.vals)})).sort((x,y)=>x.t-y.t); }
  return {monthly, points:P.map(p=>[p.lon,p.lat]), gio:P};
}
function gioCSV(v){
  const rows=["month,"+v.name.replace(/,/g,"")+" ("+v.unit+")"].concat(st.data.monthly.map(m=>`${m.year}-${String(m.month).padStart(2,"0")},${+m.value.toFixed(4)}`));
  return "data:text/csv;charset=utf-8,"+encodeURIComponent(rows.join("\n"));
}
function gioSrc(v){
  const a=curArea();
  if(st.data.live){ const n=st.data.points.length;
    return `Live data: ${v.prov||`<a href="https://giovanni.gsfc.nasa.gov/giovanni/" target="_blank" rel="noopener">NASA Giovanni</a> / GES DISC`} · ${v.src} · ${n>1?`average of ${n} points spread across ${a.f.properties.name}`:`grid cell (about ${v.cellKm} km) at ${fmtLat(st.lat)}, ${fmtLon(st.lon)}`}. <a href="${gioCSV(v)}" download="${v.id}_${st.title.replace(/[^A-Za-z0-9]+/g,"_")}.csv">Download this data (CSV)</a>`; }
  const P=st.data.gio;
  const where=P.length>1?`average of the satellite grid cells over ${P.length} big cities in ${a.f.properties.name}`
    :`satellite grid cell (about ${v.cellKm} km) over ${P[0].name}${P[0].nearKm?`, ${Math.round(P[0].nearKm)} km away`:""}`;
  return `Data: <a href="https://giovanni.gsfc.nasa.gov/giovanni/" target="_blank" rel="noopener">NASA Giovanni</a> / GES DISC · ${v.src} · ${where}. Built into this page on ${GIO.made}, so it works offline but won't update${gioLive()?" (the live relay couldn't be reached"+(st.relayErr&&st.relayErr!=="network"?": "+st.relayErr.replace(/[<>&]/g,""):"")+")":""}. <a href="${gioCSV(v)}" download="${v.id}_${st.title.replace(/[^A-Za-z0-9]+/g,"_")}.csv">Download this data (CSV)</a>`;
}

async function climatology(lat,lon){
  const url=`${POWER}/climatology/point?parameters=T2M,PRECTOTCORR&community=AG&longitude=${lon.toFixed(3)}&latitude=${lat.toFixed(3)}&format=JSON`;
  const ctl=new AbortController(); const to=setTimeout(()=>ctl.abort(),5000);
  try{ const r=await fetch(url,{signal:ctl.signal}); if(!r.ok) return null; const j=await r.json(); const p=j?.properties?.parameter; if(!p) return null;
    return {t:p.T2M?.ANN, pr:p.PRECTOTCORR?.ANN}; }
  catch(e){ return null; } finally{ clearTimeout(to); }
}
function parseCSV(text){
  const monthly=[];
  for(const line of text.split(/\r?\n/)){
    const cells=line.split(/[,;\t]/).map(s=>s.trim().replace(/^"|"$/g,""));
    if(cells.length<2) continue;
    const m=cells[0].match(/^(\d{4})[-\/]?(\d{1,2})?/); if(!m) continue;
    const val=cells.slice(1).map(Number).find(n=>Number.isFinite(n));
    if(val===undefined || val<=-998) continue;
    const yr=+m[1], mo=m[2]?+m[2]:6; if(mo<1||mo>12) continue;
    monthly.push({year:yr, month:mo, t:yr+(mo-0.5)/12, value:val});
  }
  // daily → monthly averages
  const by=new Map(); monthly.forEach(d=>{ const k=d.year*100+d.month; if(!by.has(k)) by.set(k,{...d,vals:[]}); by.get(k).vals.push(d.value); });
  return [...by.values()].map(d=>({year:d.year,month:d.month,t:d.t,value:S.mean(d.vals)})).sort((a,b)=>a.t-b.t);
}
function parsePowerCSV(text, scale=1){
  const lines=text.split(/\r?\n/); const hi=lines.findIndex(l=>/^PARAMETER,YEAR,JAN/i.test(l)); if(hi<0) return [];
  const out=[];
  for(const l of lines.slice(hi+1)){ const c=l.split(","); const yr=+c[1]; if(!yr) continue;
    for(let m=1;m<=12;m++){ const v=+c[1+m]; if(Number.isFinite(v)&&v>-998) out.push({year:yr,month:m,t:yr+(m-0.5)/12,value:v*scale}); } }
  return out;
}
/* Satellite records have gaps (cloud, polar night). Compare each month with its own long-term
   average first, so a missing winter or summer month can't skew that year's mean. */
function annualMeansGappy(monthly){
  const cl=Array.from({length:13},()=>[]); monthly.forEach(d=>cl[d.month].push(d.value));
  const cm=cl.map(a=>a.length>=3?S.mean(a):NaN), seen=cm.filter(Number.isFinite).length;
  if(!seen) return {annual:[],dropped:[],need:0,seen:0};
  const base=S.mean(cm.filter(Number.isFinite)), need=Math.ceil(seen*2/3);
  const by=new Map(); monthly.forEach(d=>{ if(!Number.isFinite(cm[d.month])) return; if(!by.has(d.year)) by.set(d.year,[]); by.get(d.year).push(d.value-cm[d.month]); });
  const out=[], dropped=[];
  [...by.keys()].sort((a,b)=>a-b).forEach(y=>{ const a=by.get(y); if(a.length>=need) out.push({year:y,value:base+S.mean(a),n:a.length}); else dropped.push(y); });
  return {annual:out,dropped,need,seen,gaps:seen<12||out.some(d=>d.n<12)};
}
function annualMeans(monthly){
  const by=new Map(); monthly.forEach(d=>{ if(!by.has(d.year)) by.set(d.year,[]); by.get(d.year).push(d.value); });
  const years=[...by.keys()].sort((a,b)=>a-b);
  const maxM = Math.max(...years.map(y=>by.get(y).length));
  const need = maxM>=12 ? 12 : 1;
  const out=[], dropped=[];
  years.forEach(y=>{ const a=by.get(y); if(a.length>=need) out.push({year:y, value:S.mean(a), n:a.length}); else dropped.push(y); });
  return {annual:out, dropped};
}

/* =====================================================================
   GEOGRAPHY
   ===================================================================== */
function rewind(fc){
  fc.features.forEach(f=>{
    const g=f.geometry; const polys = g.type==="Polygon"?[g.coordinates]:g.coordinates;
    polys.forEach(p=>{ if(d3.geoArea({type:"Polygon",coordinates:p}) > 2*Math.PI) p.forEach(r=>r.reverse()); });
  });
  return fc.features;
}
function prep(f){
  const b=d3.geoBounds(f); f._b=b;
  const c=d3.geoCentroid(f); f._c=[f.properties.lx||c[0], f.properties.ly||c[1]];
  if(!isFinite(f._c[0])) f._c=c;
  const corners=[[b[0][0],b[0][1]],[b[1][0],b[1][1]],[b[0][0],b[1][1]],[b[1][0],b[0][1]]];
  f._r=Math.max(...corners.map(p=>d3.geoDistance(p,f._c)), 0.002);
  return f;
}
const C110 = rewind(G.c110).map(prep);
const C50 = rewind(G.c50).map(prep);
const A1 = rewind(G.a1).map(prep);
const A1byIso = d3.group(A1, f=>f.properties.iso);
const C50byIso = new Map(C50.map(f=>[f.properties.iso,f]));
const CITIES = G.cities.map(c=>({name:c[0], country:c[1], admin1:c[2], pop:c[3], lat:c[4], lon:c[5], rank:c[6], iso:c[7]}));
const isoName = iso => C50byIso.get(iso)?.properties.name || "";

function inBounds(b,lon,lat){
  if(lat<b[0][1]-0.01||lat>b[1][1]+0.01) return false;
  const w=b[0][0], e=b[1][0];
  return w<=e ? (lon>=w-0.01&&lon<=e+0.01) : (lon>=w-0.01||lon<=e+0.01);
}
function findCountry(lat,lon){ const p=[lon,lat]; return C50.find(f=>inBounds(f._b,lon,lat)&&d3.geoContains(f,p))||null; }
function findAdmin1(lat,lon,iso){ const p=[lon,lat]; const list=A1byIso.get(iso)||A1; return list.find(f=>inBounds(f._b,lon,lat)&&d3.geoContains(f,p))||null; }
function kmBetween(a,b){ return d3.geoDistance(a,b)*6371; }
function nearestCity(lat,lon,maxKm,minPop=0){
  let best=null, bd=maxKm; const dlat=maxKm/111+0.5;
  for(const c of CITIES){ if(c.pop<minPop||Math.abs(c.lat-lat)>dlat) continue; const d=kmBetween([lon,lat],[c.lon,c.lat]); if(d<bd){ bd=d; best=c; } }
  return best?{city:best, km:bd}:null;
}
function oceanName(lat,lon){
  if(lat<=-60) return "Southern Ocean";
  if(lat>=66) return "Arctic Ocean";
  if(lat>30&&lat<46&&lon>-6&&lon<37) return "Mediterranean Sea";
  if(lat>18&&lat<31&&lon>-98&&lon<-80) return "Gulf of Mexico";
  if(lat>9&&lat<=22&&lon>-88&&lon<-60) return "Caribbean Sea";
  if(lat>12&&lat<30&&lon>32&&lon<44) return "Red Sea";
  if(lat>53&&lat<66&&lon>9&&lon<31) return "Baltic Sea";
  if(lon>=20&&lon<=120&&lat<=30&&!(lon>100&&lat>-5)) return "Indian Ocean";
  const hemi=lat>=0?"North":"South";
  if((lon>-65&&lon<20)||(lat>=8&&lon>-82&&lon<=-65)) return hemi+" Atlantic Ocean";
  return hemi+" Pacific Ocean";
}
function samplePoints(f, max=9){
  if(max<9) return samplePoints(f,9).filter((p,i,a)=>a.length<=max||(max===1?[Math.floor(a.length/2)]:[0,Math.floor(a.length/2),a.length-1].slice(0,max)).includes(i));
  const b=f._b; let w=b[0][0], e=b[1][0]; if(e<w) e+=360;
  const s=b[0][1], n=b[1][1]; let pts=[];
  for(let g=3; g<=9; g++){
    pts=[];
    for(let i=0;i<g;i++) for(let j=0;j<g;j++){
      let lon=w+(i+0.5)*(e-w)/g; const lat=s+(j+0.5)*(n-s)/g; if(lon>180) lon-=360;
      if(d3.geoContains(f,[lon,lat])) pts.push([lon,lat]);
    }
    if(pts.length>=max) break;
  }
  if(pts.length>max){ const step=pts.length/max; pts=Array.from({length:max},(_,i)=>pts[Math.floor(i*step+step/2)]); }
  if(!pts.length) pts=[f._c];
  return pts;
}

/* =====================================================================
   GLOBE (canvas)
   ===================================================================== */
const canvas=document.getElementById("globe"), ctx=canvas.getContext("2d");
const projection=d3.geoOrthographic().clipAngle(90).precision(0.5);
const path=d3.geoPath(projection,ctx);
const grat=d3.geoGraticule10();
let W=0,H=0,DPR=1, baseScale=1, zoomK=1, needs=true;
let pin=null, selRegion=null, samplePts=[], hoverCity=null, drawnCities=[];
const isMobile=()=>window.matchMedia("(max-width:820px)").matches;

function layout(){
  DPR=Math.min(2,window.devicePixelRatio||1); W=innerWidth; H=innerHeight;
  canvas.width=W*DPR; canvas.height=H*DPR;
  const open=document.body.classList.contains("panel-open");
  let cx=W/2, cy=H/2+20, avail=Math.min(W,H-90);
  if(open&&!isMobile()){ const pw=Math.min(460,W); cx=(W-pw)/2; avail=Math.min(W-pw-40,H-90); }
  if(open&&isMobile()){ cy=H*0.2+30; avail=Math.min(W,H*0.32); }
  if(document.body.classList.contains("analysis")&&!isMobile()){ cx=LEFTW/2; cy=H-150; avail=LEFTW-90; }
  baseScale=Math.max(80,avail/2*0.92);
  projection.translate([cx,cy]).scale(baseScale*zoomK);
  needs=true;
}
function viewCenter(){ const r=projection.rotate(); return [-r[0],-r[1]]; }
function viewRadius(){ const r=projection.scale(); return zoomK<1.6 ? Math.PI/2 : Math.min(Math.PI/2, Math.asin(Math.min(1,Math.hypot(W,H)/r))+0.05); }
function visible(f,ctr,vr){ return d3.geoDistance(f._c,ctr)-f._r < vr; }
function ptVisible(ll,ctr){ return d3.geoDistance(ll,ctr) < Math.PI/2-0.01; }

function draw(){
  needs=false;
  ctx.setTransform(DPR,0,0,DPR,0,0); ctx.clearRect(0,0,W,H);
  const [cx,cy]=projection.translate(), r=projection.scale(), ctr=viewCenter(), vr=viewRadius();
  // glow + ocean
  let g=ctx.createRadialGradient(cx,cy,r*0.9,cx,cy,r*1.15); g.addColorStop(0,"rgba(96,170,255,.42)"); g.addColorStop(1,"rgba(96,170,255,0)");
  ctx.fillStyle=g; ctx.beginPath(); ctx.arc(cx,cy,r*1.15,0,7); ctx.fill();
  g=ctx.createRadialGradient(cx-r*.25,cy-r*.3,r*.1,cx,cy,r); g.addColorStop(0,"#4a9cf0"); g.addColorStop(1,"#1d62c4");
  ctx.fillStyle=g; ctx.beginPath(); path({type:"Sphere"}); ctx.fill();
  ctx.strokeStyle="rgba(255,255,255,.12)"; ctx.lineWidth=.6; ctx.beginPath(); path(grat); ctx.stroke();
  if(LAY.color&&COLOR_LAYERS[LAY.color].field==="ocean") drawColorLayer(!!tween||autoSpin||ptrs.size>0);   // ocean layers go under the land, so coastlines stay crisp
  // land
  const C = zoomK>=2.2 ? C50 : C110;
  ctx.beginPath(); for(const f of C) if(visible(f,ctr,vr)) path(f);
  ctx.fillStyle="#f2efe9"; ctx.fill();
  if(LAND.px){ ctx.save(); ctx.clip(); drawLandTexture(!!tween||autoSpin||ptrs.size>0); ctx.restore(); }
  if(LAY.color&&COLOR_LAYERS[LAY.color].field!=="ocean") drawColorLayer(!!tween||autoSpin||ptrs.size>0);
  // provinces
  if(zoomK>=2.2){
    ctx.beginPath(); for(const f of A1) if(visible(f,ctr,vr)) path(f);
    ctx.strokeStyle="rgba(154,160,166,.6)"; ctx.lineWidth=zoomK>=6?0.8:0.5; ctx.stroke();
  }
  ctx.beginPath(); for(const f of C) if(visible(f,ctr,vr)) path(f);
  ctx.strokeStyle="#8f959c"; ctx.lineWidth=zoomK>=4?1.3:0.7; ctx.stroke();
  // selected region
  if(selRegion){ ctx.beginPath(); path(selRegion); ctx.fillStyle="rgba(251,188,4,.45)"; ctx.fill(); ctx.strokeStyle="#e37400"; ctx.lineWidth=1.5; ctx.stroke(); }
  // shading
  g=ctx.createRadialGradient(cx-r*.3,cy-r*.35,r*.2,cx,cy,r); g.addColorStop(0,"rgba(0,0,0,0)"); g.addColorStop(.7,"rgba(0,0,0,0)"); g.addColorStop(1,"rgba(0,0,0,.2)");
  ctx.fillStyle=g; ctx.beginPath(); path({type:"Sphere"}); ctx.fill();
  drawLabels(ctr,vr);
  // sample points
  for(const p of samplePts){ if(!ptVisible(p,ctr)) continue; const [x,y]=projection(p); ctx.beginPath(); ctx.arc(x,y,3.2,0,7); ctx.fillStyle="#fff"; ctx.fill(); ctx.lineWidth=1.5; ctx.strokeStyle="#3987e5"; ctx.stroke(); }
  // pin
  if(pin && ptVisible(pin,ctr)){ const [x,y]=projection(pin);
    ctx.beginPath(); ctx.arc(x,y,13,0,7); ctx.strokeStyle="rgba(255,255,255,.45)"; ctx.lineWidth=1.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(x,y,6,0,7); ctx.fillStyle="#fff"; ctx.fill(); ctx.lineWidth=3; ctx.strokeStyle="#d95926"; ctx.stroke(); }
}
function cityThreshold(){ const k=zoomK; return k<1.3?8e6:k<2?3e6:k<3.5?1e6:k<6?4e5:k<10?1.5e5:k<20?5e4:0; }
function drawLabels(ctr,vr){
  const boxes=[]; drawnCities=[]; ctx.lineJoin="round";
  const free=(x,y,w,h)=>{ for(const b of boxes) if(x<b[0]+b[2]&&x+w>b[0]&&y<b[1]+b[3]&&y+h>b[1]) return false; boxes.push([x,y,w,h]); return true; };
  const r=projection.scale();
  // cities
  const th=cityThreshold(); let n=0;
  ctx.textAlign="left"; ctx.textBaseline="middle";
  for(const c of CITIES){
    if(c.pop<th||n>180) break;
    const ll=[c.lon,c.lat]; if(!ptVisible(ll,ctr)) continue;
    const [x,y]=projection(ll); if(x<-20||x>W+20||y<-20||y>H+20) continue;
    const big=c.pop>=5e6; ctx.font=(big?"600 12px":"500 11px")+" 'IBM Plex Sans',sans-serif";
    const w=ctx.measureText(c.name).width;
    if(!free(x-4,y-8,w+12,16)) continue;
    n++; drawnCities.push({c,x,y});
    ctx.beginPath(); ctx.arc(x,y,big?3:2.3,0,7); ctx.fillStyle=c===hoverCity?"#d93025":"#3c4043"; ctx.fill();
    ctx.lineWidth=3; ctx.strokeStyle="rgba(255,255,255,.92)"; ctx.strokeText(c.name,x+6,y);
    ctx.fillStyle=c===hoverCity?"#d93025":"#202124"; ctx.fillText(c.name,x+6,y);
  }
  // country labels
  if(zoomK>=1&&zoomK<7){
    ctx.font="600 10.5px 'IBM Plex Sans',sans-serif"; ctx.textAlign="center"; ctx.textBaseline="middle";
    const list=C50.filter(f=>f._r*r>34 && ptVisible(f._c,ctr)).sort((a,b)=>b._r-a._r);
    for(const f of list){ const [x,y]=projection(f._c); const t=f.properties.name.toUpperCase(); const w=ctx.measureText(t).width+6;
      if(!free(x-w/2,y-7,w,14)) continue; ctx.lineWidth=2.5; ctx.strokeStyle="rgba(255,255,255,.75)"; ctx.strokeText(t,x,y); ctx.fillStyle="rgba(60,64,67,.95)"; ctx.fillText(t,x,y); }
  }
  // province labels
  if(zoomK>=4){
    ctx.font="italic 10.5px 'IBM Plex Sans',sans-serif"; ctx.textAlign="center"; ctx.textBaseline="middle";
    for(const f of A1){ if(f._r*r<38||!visible(f,ctr,vr)||!ptVisible(f._c,ctr)) continue; const [x,y]=projection(f._c); if(x<0||x>W||y<0||y>H) continue;
      const t=f.properties.name; const w=ctx.measureText(t).width+6; if(!free(x-w/2,y-7,w,14)) continue; ctx.lineWidth=2.5; ctx.strokeStyle="rgba(255,255,255,.7)"; ctx.strokeText(t,x,y); ctx.fillStyle="rgba(95,99,104,.95)"; ctx.fillText(t,x,y); }
  }
}

const LAND_SRC=window.TERRATREND_LAND_TEXTURE;   // data/land-texture.js
/* =====================================================================
   LIVE MAP LAYERS — today's temperature, rain, sea temperature, winds and
   ocean currents for the whole planet, fetched through the relay.
   ===================================================================== */
const COLOR_LAYERS={
  temp:{label:"Temperature", field:"atmos", key:"temp", unit:"°C", name:"Air temperature right now",
    stops:[[-40,[62,38,140]],[-20,[47,111,214]],[0,[168,222,244]],[10,[126,207,122]],[20,[244,228,92]],[30,[240,138,44]],[45,[168,18,42]]], alpha:()=>210, ticks:[-40,-20,0,20,45]},
  rain:{label:"Rain & snow", field:"atmos", key:"rain", unit:"mm/day", name:"Rain and snow falling right now", sqrt:true,
    stops:[[0,[240,248,255]],[4,[150,215,255]],[15,[70,96,230]],[35,[140,70,210]],[60,[232,70,170]]], alpha:v=>v<0.5?0:Math.min(235,90+v*14), ticks:[0,5,15,35,60]},
  sst:{label:"Sea temperature", field:"ocean", key:"sst", unit:"°C", name:"Sea surface temperature",
    stops:[[-2,[40,44,140]],[6,[45,130,220]],[14,[60,200,200]],[20,[120,210,110]],[26,[246,222,84]],[32,[226,70,40]]], alpha:()=>225, ticks:[-2,6,14,20,26,32]},
  enso:{label:"El Niño watch", field:"ocean", key:"anom", unit:"°C vs normal", name:"Sea temperature compared with normal",
    stops:[[-4,[30,70,190]],[-1.5,[110,170,240]],[0,[245,245,245]],[1.5,[245,150,110]],[4,[190,25,35]]], alpha:v=>Math.min(235,70+Math.abs(v)*110), ticks:[-4,-2,0,2,4]},
};
const FLOW_LAYERS={
  wind:{label:"Winds", field:"atmos", name:"Wind at 10 m above the surface", speed:0.022, fast:"25 m/s (90 km/h)", n:2600},
  currents:{label:"Ocean currents", field:"currents", name:"Ocean surface currents", speed:0.55, fast:"1.5 m/s", n:2200},
};
const LAY={color:null, flow:null, fields:{}, err:"", loading:false, lut:null, parts:[], img:null, imgKey:""};
const flowCv=document.getElementById("flow"), fctx=flowCv.getContext("2d");

function buildLUT(L){
  const lut=new Uint8ClampedArray(256*4), s=L.stops, lo=s[0][0], hi=s[s.length-1][0], f=x=>L.sqrt?Math.sqrt(Math.max(0,x)):x;
  for(let i=0;i<256;i++){
    const t=i/255, v=L.sqrt?(f(lo)+t*(f(hi)-f(lo)))**2:lo+t*(hi-lo);
    let k=0; while(k<s.length-2&&v>s[k+1][0]) k++;
    const a=s[k], b=s[k+1], u=Math.max(0,Math.min(1,(f(v)-f(a[0]))/(f(b[0])-f(a[0])||1)));
    for(let c=0;c<3;c++) lut[i*4+c]=a[1][c]+(b[1][c]-a[1][c])*u;
    lut[i*4+3]=L.alpha(v);
  }
  return {lut, lo:f(lo), span:f(hi)-f(lo), f};
}
function rampCSS(L){ const f=x=>L.sqrt?Math.sqrt(Math.max(0,x)):x, lo=f(L.stops[0][0]), hi=f(L.stops[L.stops.length-1][0]);
  return "linear-gradient(90deg,"+L.stops.map(s=>`rgb(${s[1].join(",")}) ${((f(s[0])-lo)/(hi-lo)*100).toFixed(1)}%`).join(",")+")"; }

// bilinear sample of a 2-degree global grid (null = no data)
function sampleGrid(F,arr,lon,lat){
  const x=((lon-F.lon0)/F.step%F.nx+F.nx)%F.nx, y=Math.max(0,Math.min(F.ny-1.001,(lat-F.lat0)/F.step));
  const i0=Math.floor(x), j0=Math.floor(y), i1=(i0+1)%F.nx, j1=j0+1, fx=x-i0, fy=y-j0;
  const a=arr[j0*F.nx+i0], b=arr[j0*F.nx+i1], c=arr[j1*F.nx+i0], d=arr[j1*F.nx+i1];
  if(a!==null&&b!==null&&c!==null&&d!==null) return (a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy;
  // next to missing cells (coastlines, ice edge): blend whichever corners exist, so edges stay smooth instead of blocky
  let w=0, t=0; const add=(v,k)=>{ if(v!==null){ w+=k; t+=v*k; } };
  add(a,(1-fx)*(1-fy)); add(b,fx*(1-fy)); add(c,(1-fx)*fy); add(d,fx*fy);
  return w>=0.3?t/w:null;
}
// spread ocean values a few cells inland, so an ocean layer reaches the coastline once the land is drawn over it
function fillInland(F,arr,passes){
  let cur=arr.slice(); const nx=F.nx, ny=F.ny;
  for(let p=0;p<passes;p++){ const nxt=cur.slice();
    for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ if(cur[j*nx+i]!==null) continue; let t=0,n=0;
      for(const [dj,di] of [[0,1],[0,-1],[1,0],[-1,0]]){ const jj=j+dj; if(jj<0||jj>=ny) continue; const v=cur[jj*nx+(i+di+nx)%nx]; if(v!==null){ t+=v; n++; } }
      if(n) nxt[j*nx+i]=t/n; }
    cur=nxt; }
  return cur;
}
async function loadField(name){
  const have=LAY.fields[name]; if(have&&Date.now()-have.at<30*60000) return have;
  let r; try{ r=await fetch(GIO_RELAY.replace(/\/+$/,"")+"/?source=field&name="+name); }catch(e){ throw new Error("The relay didn't answer. Check your connection."); }
  if(!r.ok) throw new Error((await r.text()).slice(0,220));
  const F=await r.json(); F.at=Date.now();
  if(name==="ocean"){ F.fill={}; for(const k of Object.keys(F.vars)) F.fill[k]=fillInland(F,F.vars[k],4); }
  LAY.fields[name]=F; return F;
}
function fmtFieldTime(t){ const d=new Date(t); return isNaN(d)?"":d.toLocaleString(undefined,{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"UTC"})+" UTC"; }

function ensoHTML(F){
  if(!F||F.nino34===null||F.nino34===undefined) return "";
  const v=F.nino34, state=v>=0.5?"El Niño-like (warmer than normal)":v<=-0.5?"La Niña-like (cooler than normal)":"neutral";
  return `<div class="enso"><b>Tropical Pacific today: ${state}</b><br>The boxed area is ${v>0?"+":"−"}${Math.abs(v).toFixed(1)} °C from normal. Beyond ±0.5 °C for several months is an El Niño or La Niña; it shifts weather around the world.</div>`;
}
function renderLegend(){
  const el=document.getElementById("lay-legend"), parts=[];
  if(LAY.loading) { el.innerHTML="Loading today's data…"; return; }
  if(LAY.err){ el.innerHTML=`<span class="lay-err">${LAY.err.replace(/[<>&]/g,"")}</span>`; return; }
  if(!LAY.color&&!LAY.flow){ el.innerHTML="Pick a weather pattern to explore conditions across the planet."; return; }
  const srcs=new Set();
  if(LAY.color){ const L=COLOR_LAYERS[LAY.color], F=LAY.fields[L.field];
    parts.push(`<b>${L.name}</b> (${L.unit})<div class="ramp" style="background:${rampCSS(L)}"></div><div class="ticks">${L.ticks.map(t=>`<span>${t}</span>`).join("")}</div>`);
    if(LAY.color==="enso") parts.push(ensoHTML(F));
    if(F) srcs.add(`${F.source}, ${fmtFieldTime(F.time)}`); }
  if(LAY.flow){ const L=FLOW_LAYERS[LAY.flow], F=LAY.fields[L.field];
    parts.push(`<div style="margin-top:${LAY.color?8:0}px"><b>${L.name}</b><br>Each streak follows the flow; longer, faster streaks mean stronger ${LAY.flow==="wind"?"wind":"current"} (the fastest are about ${L.fast}).${LAY.flow==="wind"?" Look for the trade winds blowing west along the equator — they weaken during El Niño.":""}</div>`);
    if(F) srcs.add(`${F.source}, ${fmtFieldTime(F.time)}`); }
  el.innerHTML=parts.join("")+`<div class="lay-src">Live: ${[...srcs].join(" · ")}</div>`;
}
function renderLayerButtons(){
  const cur=LAY.color||LAY.flow||"", all=[["","None"]].concat(Object.entries(COLOR_LAYERS).map(([id,L])=>[id,L.label]),Object.entries(FLOW_LAYERS).map(([id,L])=>[id,L.label]));
  document.getElementById("lay-all").innerHTML=all.map(([id,l])=>`<button class="opt${cur===id?" on":""}" data-id="${id}">${l}</button>`).join("");
}
// the palette shows one thing at a time: a colour layer, a movement layer, or nothing
function pickLayer(id){ LAY.color=COLOR_LAYERS[id]?id:null; LAY.flow=FLOW_LAYERS[id]?id:null; return setLayer(LAY.color?"color":"flow",LAY.color||LAY.flow); }
async function setLayer(kind,id){
  LAY[kind]=id||null; LAY.err=""; LAY.imgKey=""; LAY.parts=[]; fctx.clearRect(0,0,flowCv.width,flowCv.height);
  renderLayerButtons();
  const need=[LAY.color&&COLOR_LAYERS[LAY.color].field, LAY.flow&&FLOW_LAYERS[LAY.flow].field].filter(Boolean);
  if(LAY.flow) autoSpin=false;
  if(need.length){ LAY.loading=true; renderLegend();
    try{ await Promise.all(need.map(loadField)); }catch(e){ LAY.err=e.message; LAY.color=null; LAY.flow=null; renderLayerButtons(); }
    LAY.loading=false; }
  LAY.lut=LAY.color?buildLUT(COLOR_LAYERS[LAY.color]):null;
  renderLegend(); needs=true;
}

/* ---- colour layer: for each screen pixel on the globe, find its lat/lon and look the value up ---- */
function drawColorLayer(moving){
  const L=COLOR_LAYERS[LAY.color], F=LAY.fields[L.field]; if(!F||!LAY.lut) return;
  const arr=(F.fill&&F.fill[L.key])||F.vars[L.key], [cx,cy]=projection.translate(), r=projection.scale(), rot=projection.rotate();
  const lon0=-rot[0]*Math.PI/180, lat0=-rot[1]*Math.PI/180, s0=Math.sin(lat0), c0=Math.cos(lat0);
  const step=moving?4:2, x0=Math.max(0,Math.floor(cx-r)), x1=Math.min(W,Math.ceil(cx+r)), y0=Math.max(0,Math.floor(cy-r)), y1=Math.min(H,Math.ceil(cy+r));
  const w=Math.max(1,Math.ceil((x1-x0)/step)), h=Math.max(1,Math.ceil((y1-y0)/step));
  if(!LAY.img||LAY.img.width!==w||LAY.img.height!==h){ LAY.off=document.createElement("canvas"); LAY.off.width=w; LAY.off.height=h; LAY.img=LAY.off.getContext("2d").createImageData(w,h); }
  const px=LAY.img.data, {lut,lo,span,f}=LAY.lut, D=180/Math.PI; px.fill(0);
  for(let j=0;j<h;j++){ const Y=-((y0+(j+.5)*step)-cy)/r;
    for(let i=0;i<w;i++){ const X=((x0+(i+.5)*step)-cx)/r, q=1-X*X-Y*Y; if(q<=0) continue;
      const Z=Math.sqrt(q), lat=Math.asin(Z*s0+Y*c0)*D, lon=(lon0+Math.atan2(X,Z*c0-Y*s0))*D;
      const v=sampleGrid(F,arr,((lon+540)%360)-180,lat); if(v===null) continue;
      const t=Math.max(0,Math.min(255,Math.round((f(v)-lo)/span*255)))*4, o=(j*w+i)*4;
      px[o]=lut[t]; px[o+1]=lut[t+1]; px[o+2]=lut[t+2]; px[o+3]=lut[t+3]; } }
  LAY.off.getContext("2d").putImageData(LAY.img,0,0);
  ctx.save(); ctx.beginPath(); path({type:"Sphere"}); ctx.clip(); ctx.imageSmoothingEnabled=true;
  ctx.drawImage(LAY.off,x0,y0,w*step,h*step); ctx.restore();
  if(LAY.color==="enso"){ ctx.beginPath(); path({type:"Polygon",coordinates:[[[-170,-5],[-170,5],[-145,5],[-120,5],[-120,-5],[-145,-5],[-170,-5]]]}); ctx.strokeStyle="rgba(20,20,30,.9)"; ctx.lineWidth=1.6; ctx.setLineDash([5,4]); ctx.stroke(); ctx.setLineDash([]);
    const at=[-145,6.6]; if(ptVisible(at,viewCenter())){ const [lx,ly]=projection(at); ctx.save(); ctx.font="600 13px 'IBM Plex Sans',sans-serif"; ctx.textAlign="center"; ctx.textBaseline="bottom"; ctx.lineJoin="round";
      ctx.lineWidth=3.5; ctx.strokeStyle="rgba(255,255,255,.9)"; ctx.strokeText("Niño-3.4 region",lx,ly); ctx.fillStyle="#14141e"; ctx.fillText("Niño-3.4 region",lx,ly); ctx.restore(); } }
}

/* ---- moving streaks: particles carried along by the wind or current ---- */
function spawn(p){
  const [cx,cy]=projection.translate(), r=projection.scale();
  for(let k=0;k<6;k++){ const a=Math.random()*6.283, d=Math.sqrt(Math.random())*r*0.985, x=cx+Math.cos(a)*d, y=cy+Math.sin(a)*d;
    if(x<0||x>W||y<0||y>H) continue; const ll=projection.invert([x,y]); if(!ll) continue; p.lon=ll[0]; p.lat=ll[1]; p.age=Math.random()*60|0; p.x=x; p.y=y; return; }
  p.age=999;
}
function stepFlow(moved){
  if(flowCv.width!==W*DPR||flowCv.height!==H*DPR){ flowCv.width=W*DPR; flowCv.height=H*DPR; }
  fctx.setTransform(DPR,0,0,DPR,0,0);
  if(!LAY.flow){ return; }
  const L=FLOW_LAYERS[LAY.flow], F=LAY.fields[L.field]; if(!F) return;
  if(moved){ fctx.clearRect(0,0,W,H); for(const p of LAY.parts) p.x=null; }
  else { fctx.globalCompositeOperation="destination-in"; fctx.fillStyle="rgba(0,0,0,.92)"; fctx.fillRect(0,0,W,H); fctx.globalCompositeOperation="source-over"; }
  if(LAY.parts.length!==L.n){ LAY.parts=Array.from({length:L.n},()=>({age:999})); }
  const ctr=viewCenter(), k=L.speed/Math.max(1,Math.sqrt(zoomK)), U=F.vars.u, V=F.vars.v;
  fctx.lineWidth=1.1; fctx.lineCap="round"; fctx.strokeStyle=LAY.flow==="wind"?"rgba(255,255,255,.75)":"rgba(210,255,250,.85)"; fctx.beginPath();
  for(const p of LAY.parts){
    if(p.age>90){ spawn(p); continue; }
    const u=sampleGrid(F,U,p.lon,p.lat), v=sampleGrid(F,V,p.lon,p.lat);
    if(u===null||v===null){ p.age=999; continue; }
    p.lon+=u*k/Math.max(0.2,Math.cos(p.lat*Math.PI/180)); p.lat+=v*k; p.age++;
    if(p.lon>180) p.lon-=360; if(p.lon<-180) p.lon+=360;
    if(Math.abs(p.lat)>89||!ptVisible([p.lon,p.lat],ctr)){ p.age=999; continue; }
    const xy=projection([p.lon,p.lat]);
    if(p.x!==null&&p.x!==undefined&&Math.hypot(xy[0]-p.x,xy[1]-p.y)<40){ fctx.moveTo(p.x,p.y); fctx.lineTo(xy[0],xy[1]); }
    p.x=xy[0]; p.y=xy[1];
  }
  fctx.stroke();
}

function initLayers(){
  const box=document.getElementById("layers"); if(!gioLive()) return;
  box.hidden=false; renderLayerButtons();
  document.getElementById("lay-toggle").onclick=()=>{ const o=box.classList.toggle("open"); document.getElementById("lay-toggle").setAttribute("aria-expanded",o); };
  box.addEventListener("click",e=>{ const b=e.target.closest(".opt"); if(b) pickLayer(b.dataset.id); });
}

/* ---- land colours: Natural Earth land-cover picture (forest green, desert tan, ice white) wrapped onto the globe ---- */
const LAND={px:null,w:0,h:0,off:null,img:null};
(function(){ const im=new Image(); im.onload=()=>{ const c=document.createElement("canvas"); c.width=im.width; c.height=im.height; const x=c.getContext("2d",{willReadFrequently:true}); x.drawImage(im,0,0);
  try{ LAND.px=x.getImageData(0,0,im.width,im.height).data; LAND.w=im.width; LAND.h=im.height; needs=true; }catch(e){} }; im.src=LAND_SRC; })();
function drawLandTexture(moving){
  // the picture is coarse (about 50 km), so fade it out to plain map beige as you zoom in to city level
  const fade=Math.max(0,Math.min(1,(zoomK-3)/5)); if(fade>=1) return;
  const [cx,cy]=projection.translate(), r=projection.scale(), rot=projection.rotate();
  const lon0=-rot[0]*Math.PI/180, lat0=-rot[1]*Math.PI/180, s0=Math.sin(lat0), c0=Math.cos(lat0);
  const step=moving?4:2, x0=Math.max(0,Math.floor(cx-r)), x1=Math.min(W,Math.ceil(cx+r)), y0=Math.max(0,Math.floor(cy-r)), y1=Math.min(H,Math.ceil(cy+r));
  const w=Math.max(1,Math.ceil((x1-x0)/step)), h=Math.max(1,Math.ceil((y1-y0)/step));
  if(!LAND.img||LAND.img.width!==w||LAND.img.height!==h){ LAND.off=document.createElement("canvas"); LAND.off.width=w; LAND.off.height=h; LAND.img=LAND.off.getContext("2d").createImageData(w,h); }
  const out=LAND.img.data, src=LAND.px, sw=LAND.w, sh=LAND.h, PI=Math.PI; out.fill(0);
  for(let j=0;j<h;j++){ const Y=-((y0+(j+.5)*step)-cy)/r;
    for(let i=0;i<w;i++){ const X=((x0+(i+.5)*step)-cx)/r, q=1-X*X-Y*Y; if(q<=0) continue;
      const Z=Math.sqrt(q), lat=Math.asin(Z*s0+Y*c0), lon=lon0+Math.atan2(X,Z*c0-Y*s0);
      let fx=((lon/PI+1)/2*sw-.5)%sw; if(fx<0) fx+=sw; const fy=Math.max(0,Math.min(sh-1.001,(0.5-lat/PI)*sh-.5));
      const i0=Math.floor(fx), j0=Math.floor(fy), i1=(i0+1)%sw, tx=fx-i0, ty=fy-j0, a=(j0*sw+i0)*4, b=(j0*sw+i1)*4, c=a+sw*4, d=b+sw*4, o=(j*w+i)*4;
      const R=(src[a]*(1-tx)+src[b]*tx)*(1-ty)+(src[c]*(1-tx)+src[d]*tx)*ty, G=(src[a+1]*(1-tx)+src[b+1]*tx)*(1-ty)+(src[c+1]*(1-tx)+src[d+1]*tx)*ty, B=(src[a+2]*(1-tx)+src[b+2]*tx)*(1-ty)+(src[c+2]*(1-tx)+src[d+2]*tx)*ty, m=(R+G+B)/3;
      out[o]=(m+(R-m)*1.7+8)*(1-fade)+242*fade; out[o+1]=(m+(G-m)*1.7+8)*(1-fade)+239*fade; out[o+2]=(m+(B-m)*1.7+8)*(1-fade)+233*fade;   // boost the colours a little so forest, desert and ice read clearly
      out[o+3]=255; } }
  LAND.off.getContext("2d").putImageData(LAND.img,0,0);
  ctx.imageSmoothingEnabled=true; ctx.drawImage(LAND.off,x0,y0,w*step,h*step);
}

// render loop
let autoSpin=true, last=0, tween=null;
function frame(t){
  const dt=Math.min(50,t-last); last=t;
  if(tween){ const k=Math.min(1,(t-tween.t0)/tween.dur), e=d3.easeCubicInOut(k);
    projection.rotate(tween.rot(e)); zoomK=tween.zoom(e); projection.scale(baseScale*zoomK); needs=true; if(k>=1) tween=null; }
  else if(autoSpin){ const r=projection.rotate(); projection.rotate([r[0]+dt*0.006,r[1],0]); needs=true; }
  const moved=needs;
  if(needs) draw();
  stepFlow(moved);
  requestAnimationFrame(frame);
}
function flyTo(lat,lon,k){
  autoSpin=false; const from=projection.rotate(), to=[-lon,-lat,0];
  to[0]=from[0]+(((to[0]-from[0]+540)%360)-180);
  const z0=zoomK, z1=k??zoomK; const ri=d3.interpolate(from,to);
  tween={t0:performance.now(), dur:1200, rot:ri, zoom:e=>z0+(z1-z0)*e};
}
function zoomFor(f){ return Math.max(1, Math.min(30, 0.62/Math.sin(Math.min(f._r*1.15,1.35)))); }

// pointer interaction (rotate, pinch zoom, click)
const ptrs=new Map(); let dragStart=null, pinch=null, moved=false;
canvas.addEventListener("pointerdown",e=>{
  canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  autoSpin=false; tween=null;
  if(ptrs.size===1){ dragStart={x:e.clientX,y:e.clientY,rot:projection.rotate()}; moved=false; canvas.classList.add("dragging"); }
  if(ptrs.size===2){ const [a,b]=[...ptrs.values()]; pinch={d:Math.hypot(a.x-b.x,a.y-b.y),k:zoomK}; moved=true; }
});
canvas.addEventListener("pointermove",e=>{
  if(!ptrs.has(e.pointerId)){ hover(e); return; }
  ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(ptrs.size===2&&pinch){ const [a,b]=[...ptrs.values()]; setZoom(pinch.k*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d); return; }
  if(dragStart){ const dx=e.clientX-dragStart.x, dy=e.clientY-dragStart.y; if(Math.abs(dx)+Math.abs(dy)>4) moved=true;
    const f=57.3/projection.scale(); projection.rotate([dragStart.rot[0]+dx*f, Math.max(-89,Math.min(89,dragStart.rot[1]-dy*f)),0]); needs=true; }
});
function endPtr(e){
  const wasSingle=ptrs.size===1; ptrs.delete(e.pointerId);
  if(ptrs.size<2) pinch=null;
  if(ptrs.size===0){ canvas.classList.remove("dragging"); if(wasSingle&&!moved&&dragStart) handleClick(e); dragStart=null; }
  else if(ptrs.size===1){ const p=[...ptrs.values()][0]; dragStart={x:p.x,y:p.y,rot:projection.rotate()}; }
}
canvas.addEventListener("pointerup",endPtr); canvas.addEventListener("pointercancel",endPtr);
canvas.addEventListener("wheel",e=>{ e.preventDefault(); autoSpin=false; tween=null; setZoom(zoomK*Math.exp(-e.deltaY*0.0018)); },{passive:false});
function setZoom(k){ zoomK=Math.max(0.6,Math.min(30,k)); projection.scale(baseScale*zoomK); needs=true; }
document.getElementById("zin").onclick=()=>{ const c=viewCenter(); flyTo(c[1],c[0],Math.min(30,zoomK*2)); };
document.getElementById("zout").onclick=()=>{ const c=viewCenter(); flyTo(c[1],c[0],Math.max(0.6,zoomK/2)); };
document.getElementById("zreset").onclick=()=>{ const c=viewCenter(); flyTo(c[1],c[0],1); };
addEventListener("resize",layout);

const tip=document.getElementById("map-tip");
function cityAt(x,y){ let best=null,bd=10; for(const d of drawnCities){ const dd=Math.hypot(d.x-x,d.y-y); if(dd<bd){bd=dd;best=d.c;} } return best; }
function hover(e){
  const c=cityAt(e.clientX,e.clientY);
  if(c!==hoverCity){ hoverCity=c; needs=true; canvas.classList.toggle("on-city",!!c); }
  if(c){ tip.innerHTML=`<b>${c.name}</b> <small>${c.admin1?c.admin1+", ":""}${c.country} · pop. ${fmtPop(c.pop)}</small>`; tip.style.left=(e.clientX+14)+"px"; tip.style.top=(e.clientY+12)+"px"; tip.style.opacity=1; }
  else tip.style.opacity=0;
}
const fmtPop=p=>p>=1e6?(p/1e6).toFixed(1)+"M":p>=1e3?Math.round(p/1e3)+"k":String(p);
function handleClick(e){
  const c=cityAt(e.clientX,e.clientY); if(c){ selectCity(c); return; }
  const [cx,cy]=projection.translate(); if(Math.hypot(e.clientX-cx,e.clientY-cy)>projection.scale()) return;
  const ll=projection.invert([e.clientX,e.clientY]); if(!ll||ll.some(isNaN)) return;
  selectPoint(ll[1],ll[0],{how:"Clicked point"});
}

/* =====================================================================
   SEARCH (offline gazetteer + optional online geocoder)
   ===================================================================== */
const norm=s=>s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
const aliases={"usa":"united states of america","us":"united states of america","united states":"united states of america","america":"united states of america","uk":"united kingdom","britain":"united kingdom","great britain":"united kingdom","uae":"united arab emirates","drc":"dem rep congo","czech republic":"czechia","ivory coast":"cote d ivoire","nyc":"new york","la":"los angeles","dc":"washington d c"};
const PLACES=[
  ...C50.map(f=>({kind:"country", name:f.properties.name, n:norm(f.properties.name), sub:f.properties.cont||"Country", f, w:3e9})),
  ...A1.map(f=>({kind:"admin1", name:f.properties.name, n:norm(f.properties.name), sub:`${f.properties.type||"Region"} · ${isoName(f.properties.iso)}`, f, w:2e6})),
  ...CITIES.map(c=>({kind:"city", name:c.name, n:norm(c.name), sub:`${c.admin1?c.admin1+", ":""}${c.country}`, c, w:c.pop})),
];
const qEl=document.getElementById("q"), sugEl=document.getElementById("suggest"), msgEl=document.getElementById("search-msg");
let sugItems=[], sugIdx=-1, onlineTimer=null, onlineSeq=0;
function parseLatLon(s){
  const m=s.trim().match(/^(-?\d+(?:\.\d+)?)\s*°?\s*([NnSs])?\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*°?\s*([EeWw])?$/);
  if(!m) return null; let lat=+m[1], lon=+m[3];
  if(m[2]&&/s/i.test(m[2])) lat=-Math.abs(lat); if(m[4]&&/w/i.test(m[4])) lon=-Math.abs(lon);
  if(Math.abs(lat)>90||Math.abs(lon)>180) return {bad:true}; return {lat,lon};
}
function localMatches(q,limit=9){
  let n=norm(q); if(!n) return []; n=aliases[n]||n;
  const parts=n.split(" , ").join(" ");
  const out=[];
  for(const p of PLACES){
    let sc = p.n===n?0 : p.n.startsWith(n)?1 : p.n.includes(" "+n)?2 : n.length>=4&&p.n.includes(n)?3 : 9;
    if(sc===9){ const full=norm(p.name+" "+p.sub); if(n.includes(" ")&&full.startsWith(parts)) sc=2; else if(n.length>=4&&n.includes(" ")&&full.includes(parts)) sc=3; }
    if(sc<9) out.push({p,sc});
  }
  out.sort((a,b)=>a.sc-b.sc || b.p.w-a.p.w);
  return out.slice(0,limit).map(o=>o.p);
}
function renderSuggest(online=[]){
  const items=[...sugItems.filter(i=>i.kind!=="online"), ...online]; sugItems=items;
  if(!items.length){ sugEl.classList.remove("open"); return; }
  const label={country:"Country",admin1:"",city:"",online:""};
  let html="", lastOnline=false;
  items.forEach((p,i)=>{ if(p.kind==="online"&&!lastOnline){ html+=`<div class="sec">More places (online)</div>`; lastOnline=true; }
    html+=`<div class="it ${i===sugIdx?"active":""}" data-i="${i}" role="option"><span>${p.name}</span><small>${p.kind==="country"?"Country":p.sub}</small></div>`; });
  sugEl.innerHTML=html; sugEl.classList.add("open");
}
qEl.addEventListener("input",()=>{
  msgEl.textContent=""; const v=qEl.value;
  if(parseLatLon(v)){ sugItems=[]; sugEl.classList.remove("open"); return; }
  sugItems=localMatches(v); sugIdx=-1; renderSuggest();
  clearTimeout(onlineTimer);
  if(norm(v).length>=3) onlineTimer=setTimeout(()=>onlineSearch(v),350);
});
async function onlineSearch(v){
  const seq=++onlineSeq;
  try{
    if(document.activeElement!==qEl) return;
    const r=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(v)}&count=6&language=en&format=json`);
    if(!r.ok) return; const j=await r.json(); if(seq!==onlineSeq||document.activeElement!==qEl||qEl.value!==v) return;
    const have=new Set(sugItems.map(p=>norm(p.name+(p.sub||""))));
    const online=(j.results||[]).map(x=>({kind:"online", name:x.name, sub:[x.admin1,x.country].filter(Boolean).join(", "), lat:x.latitude, lon:x.longitude}))
      .filter(p=>!sugItems.some(s=>s.kind==="city"&&norm(s.name)===norm(p.name)&&Math.abs(s.c.lat-p.lat)<0.3));
    if(online.length) renderSuggest(online);
  }catch(e){ /* offline or blocked: local results only */ }
}
qEl.addEventListener("keydown",e=>{
  if(!sugItems.length) return;
  if(e.key==="ArrowDown"){ sugIdx=(sugIdx+1)%sugItems.length; e.preventDefault(); }
  else if(e.key==="ArrowUp"){ sugIdx=(sugIdx-1+sugItems.length)%sugItems.length; e.preventDefault(); }
  else if(e.key==="Escape"){ sugEl.classList.remove("open"); return; } else return;
  sugEl.querySelectorAll(".it").forEach(c=>c.classList.toggle("active",+c.dataset.i===sugIdx));
});
sugEl.addEventListener("mousedown",e=>{ const d=e.target.closest("[data-i]"); if(d){ e.preventDefault(); choose(sugItems[+d.dataset.i]); } });
qEl.addEventListener("blur",()=>setTimeout(()=>sugEl.classList.remove("open"),150));
document.getElementById("search-form").addEventListener("submit",e=>{
  e.preventDefault(); const v=qEl.value.trim(); if(!v) return;
  const ll=parseLatLon(v);
  if(ll?.bad){ msgEl.textContent="Latitude must be −90 to 90 and longitude −180 to 180."; return; }
  if(ll){ sugEl.classList.remove("open"); qEl.blur(); selectPoint(ll.lat,ll.lon,{how:"Entered point"}); return; }
  const pick = sugIdx>=0 ? sugItems[sugIdx] : (sugItems[0] || localMatches(v)[0]);
  if(pick) choose(pick); else msgEl.textContent=`Couldn't find “${v}”. Try another spelling, or enter coordinates.`;
});
function choose(p){
  qEl.value=p.name; onlineSeq++; clearTimeout(onlineTimer); sugEl.classList.remove("open"); qEl.blur();
  if(p.kind==="city") selectCity(p.c);
  else if(p.kind==="online") selectPoint(p.lat,p.lon,{name:p.name, how:p.sub, isCity:true});
  else selectRegion(p.f, p.kind);
}

/* =====================================================================
   SELECTION + PANEL
   ===================================================================== */
const body=document.getElementById("p-body");
const st={lat:0,lon:0,title:"",areas:[],area:"spot",ptype:"temperate",v:null,data:null,y0:null,y1:null,showMonthly:false,mathOpen:false,csvName:null,how:""};
const fmtLat=lat=>`${Math.abs(lat).toFixed(2)}°${lat>=0?"N":"S"}`;
const fmtLon=lon=>`${Math.abs(lon).toFixed(2)}°${lon>=0?"E":"W"}`;

function describe(lat,lon){
  const country=findCountry(lat,lon);
  const admin1=country?findAdmin1(lat,lon,country.properties.iso):null;
  const near=country?nearestCity(lat,lon,40):null;
  return {country, admin1, near, ocean:country?null:oceanName(lat,lon)};
}
function selectPoint(lat,lon,opt={}){
  const D=describe(lat,lon);
  let title, crumbs=[];
  if(opt.name){ title=opt.name; }
  else if(D.near&&D.near.km<12){ title=D.near.city.name; }
  else if(D.admin1){ title=D.admin1.properties.name; }
  else if(D.country){ title=D.country.properties.name; }
  else title=D.ocean;
  if(D.near && D.near.city.name!==title && D.near.km>=1) crumbs.push(`${Math.round(D.near.km)} km from ${D.near.city.name}`);
  if(D.admin1 && D.admin1.properties.name!==title) crumbs.push(D.admin1.properties.name);
  if(D.country && D.country.properties.name!==title) crumbs.push(D.country.properties.name);
  const areas=[{id:"spot", label:D.country?"This spot":"This spot (≈50 km)", pts:[[lon,lat]]}];
  if(D.admin1) areas.push({id:"admin1", label:"All of "+D.admin1.properties.name, f:D.admin1});
  if(D.country) areas.push({id:"country", label:"All of "+D.country.properties.name, f:D.country});
  const nearBig=D.near&&D.near.km<25&&D.near.city.pop>=3e5;
  setSelection({lat,lon,title,crumbs,areas,area:"spot",how:opt.how||"",D,isCity:!!opt.isCity||nearBig});
  flyTo(lat,lon,Math.max(zoomK,opt.isCity?8:zoomK));
}
function selectCity(c){
  const D=describe(c.lat,c.lon);
  if(!D.country&&c.iso){ const f=C50byIso.get(c.iso);
    if(f){ D.country=f; D.ocean=null; D.admin1=(A1byIso.get(c.iso)||[]).find(a=>a.properties.name===c.admin1)||null; } }
  const crumbs=[c.admin1, c.country].filter(Boolean); crumbs.push("pop. "+fmtPop(c.pop));
  const areas=[{id:"spot", label:"City (≈50 km cell)", pts:[[c.lon,c.lat]]}];
  if(D.admin1) areas.push({id:"admin1", label:"All of "+D.admin1.properties.name, f:D.admin1});
  if(D.country) areas.push({id:"country", label:"All of "+D.country.properties.name, f:D.country});
  setSelection({lat:c.lat,lon:c.lon,title:c.name,crumbs,areas,area:"spot",how:"City",D,isCity:true,cityPop:c.pop});
  flyTo(c.lat,c.lon,Math.max(zoomK,8));
}
function selectRegion(f,kind){
  const [lon,lat]=f._c; const D=describe(lat,lon);
  const crumbs = kind==="admin1" ? [f.properties.type, isoName(f.properties.iso)].filter(Boolean) : [f.properties.cont].filter(Boolean);
  const areas=[{id:kind, label:"Whole "+(kind==="country"?"country":(f.properties.type||"region").toLowerCase()), f}];
  if(kind==="admin1"){ const c=C50byIso.get(f.properties.iso); if(c) areas.push({id:"country", label:"All of "+c.properties.name, f:c}); }
  areas.push({id:"spot", label:"Just the center point", pts:[[lon,lat]]});
  setSelection({lat,lon,title:f.properties.name,crumbs,areas,area:kind,how:kind==="country"?"Country":"Region",D,regionF:f});
  flyTo(lat,lon,zoomFor(f));
}
async function setSelection(s){
  Object.assign(st,s,{v:null,data:null,csvName:null,mathOpen:false});
  pin=[s.lon,s.lat]; applyArea(false);
  document.getElementById("p-title").textContent=s.title;
  document.getElementById("p-crumbs").textContent=s.crumbs.join(" · ");
  document.getElementById("p-coords").textContent=`${fmtLat(s.lat)}, ${fmtLon(s.lon)}${s.how?" · "+s.how:""}`;
  renderAreas();
  document.getElementById("p-type").innerHTML="";
  body.innerHTML=`<div class="loading"><div class="spin"></div>Working out what kind of place this is…</div>`;
  openPanel();
  const my=s; st.ptype=await placeType(s);
  if(st.title!==my.title||st.lat!==my.lat) return;
  const P=PLACE[st.ptype];
  document.getElementById("p-type").innerHTML=`<span class="ptype">${P.icon} ${P.label}${st.climNote?` <span style="font-weight:400;color:var(--text-muted)">· ${st.climNote}</span>`:""}</span>`;
  renderVarList();
}
async function placeType(s){
  const D=s.D, lat=s.lat; st.climNote="";
  if(!D.country&&s.isCity&&Math.abs(lat)<62) return "urban";
  if(!D.country) return Math.abs(lat)>=60 ? "polarOcean" : "ocean";
  const iso=D.country.properties.iso;
  if(iso==="ATA"||iso==="GRL"||Math.abs(lat)>=62) return "polar";
  if(s.isCity) return "urban";
  const c=await climatology(s.lat,s.lon);
  if(c&&isFinite(c.pr)&&isFinite(c.t)){
    st.climNote=`avg ${c.t.toFixed(1)} °C, ${c.pr.toFixed(1)} mm/day`;
    if(c.pr<1.0) return "dry";
    if(c.t>=20&&c.pr>=3.0) return "tropical";
    if(c.t<=-2) return "polar";
    if(Math.abs(lat)<23.5&&c.t>=18) return c.pr>=1.5?"tropical":"dry";
    return "temperate";
  }
  return Math.abs(lat)<23.5 ? "tropical" : "temperate";
}
function renderAreas(){
  const el=document.getElementById("p-areas");
  if(st.areas.length<2){ el.innerHTML=""; return; }
  el.innerHTML=`<span>Analyze:</span>`+st.areas.map(a=>`<button class="area ${a.id===st.area?"on":""}" data-a="${a.id}">${a.label}</button>`).join("");
  el.querySelectorAll(".area").forEach(b=>b.onclick=()=>{ st.area=b.dataset.a; renderAreas(); applyArea(true); });
}
function curArea(){ return st.areas.find(a=>a.id===st.area)||st.areas[0]; }
function applyArea(refetch){
  const a=curArea();
  selRegion=a.f||null; samplePts=a.f?samplePoints(a.f):[]; needs=true;
  if(a.f) flyTo(a.f._c[1],a.f._c[0],zoomFor(a.f));
  if(refetch&&st.v&&!st.csvName) chooseVar(st.v);
  else if(refetch&&!st.v&&body.querySelector(".var-list")) renderVarList();
}
function openPanel(){ if(!document.body.classList.contains("panel-open")){ document.body.classList.add("panel-open"); layout(); } }
document.getElementById("close").onclick=()=>{ document.body.classList.remove("panel-open"); document.body.classList.remove("analysis"); snapStop(); setHeadline(null); pin=null; selRegion=null; samplePts=[]; layout(); };

function renderVarList(){
  setAnalysis(false);
  const P=PLACE[st.ptype];
  const gv=["NO2","AOD"].filter(id=>gioLive()||gioPoints(VARS[id],curArea()).length);
  let extra=gioLive()?(LIVE_EXTRA[st.ptype]||[]):[];
  if(st.ptype==="ocean"&&Math.abs(st.lat)>=50&&gioLive()) extra=[["SEAICE","At high latitudes, winter sea ice may reach this far."],...extra];
  if(st.ptype==="urban") extra=[...gv.map(id=>[id,GIO_WHY[id]]),...extra.map(x=>x[0])];
  const list=[...P.vars.slice(0,3), ...extra, ...P.vars.slice(3), ...(st.ptype==="urban"?[]:gv), ...(gioLive()?["SO2"]:[])];
  const items=list.map((x,i)=>Array.isArray(x)?{v:VARS[x[0]],why:x[1],sug:true}:{v:VARS[x],sug:false});
  const upText=st.ptype==="urban"&&!gv.length ? P.uploadNoGio : gioLive() ? "Have other data from NASA Giovanni or another source? Load a monthly CSV here." : P.upload;
  samplePts=selRegion?samplePoints(selRegion):[]; needs=true;
  body.innerHTML=`
    <div class="step-label">What do you want to analyze?</div>
    <p class="why">${P.why}</p>
    <div class="var-list">${items.map(o=>`
      <button class="var" data-id="${o.v.id}">
        <div class="t"><b>${o.v.name}${o.sug?'<span class="tag">SUGGESTED</span>':''}</b><small>${o.v.unit} · ${o.v.start}–${gioLive()?"now":o.v.end||"now"}</small></div>
        <p>${o.v.def}</p>${o.sug?`<span class="whyv">${o.why}</span>`:""}
      </button>`).join("")}
    </div>
    <label class="upload">${upText}<input type="file" accept=".csv,.txt,text/csv" class="csv-in"></label>
    <div class="src">Live data: <a href="https://power.larc.nasa.gov/" target="_blank" rel="noopener">NASA POWER</a> monthly values from the MERRA-2 reanalysis and CERES satellites. Regions are averaged over several points spread across them.${gv.length?` NO₂ and aerosols: OMI satellite records from <a href="https://giovanni.gsfc.nasa.gov/giovanni/" target="_blank" rel="noopener">NASA Giovanni</a> (GES DISC)${gioLive()?", fetched live":`, built into this page on ${GIO.made}`}.`:""}${gioLive()?" Sea ice and chlorophyll: live from NOAA CoastWatch. NDVI: live from NASA's ORNL DAAC.":""}</div>`;
  body.querySelectorAll(".var").forEach(b=>b.onclick=()=>chooseVar(VARS[b.dataset.id]));
  body.scrollTop=0;
}

async function chooseVar(v){
  st.v=v; st.mathOpen=false; st.csvName=null;
  const a=curArea(); const pts=a.f?samplePoints(a.f):a.pts;
  body.innerHTML=`<button class="back">← Choose a different variable</button>
    <div class="card"><div class="var-title"><h3>${v.name}</h3><small>${v.unit}</small></div><p class="def">${v.def}</p>
    <div class="loading"><div class="spin"></div>${(v.maxPts?Math.min(pts.length,v.maxPts):pts.length)>1?`Fetching ${v.start}–present data for ${pts.length} points across ${a.f.properties.name}…`:v.gio?`Fetching the ${v.start}–present satellite record${v.live==="ndvi"?" (this one can take up to a minute)":""}…`:`Fetching ${v.start}–present monthly data from NASA…`}</div></div>`;
  try{
    st.relayErr=""; const d=v.gio?await fetchGio(v,a):await fetchSeries(v,pts);
    if(st.v!==v) return;
    samplePts=v.gio&&a.f&&!d.live?d.points:a.f?samplePoints(a.f):[]; needs=true;
    if(d.monthly.length<36) throw Object.assign(new Error("Too few values"),{kind:"empty"});
    st.data=d; const ys=[...new Set(d.monthly.map(m=>m.year))]; st.y0=ys[0]; st.y1=ys[ys.length-1];
    renderAnalysis();
  }catch(err){ if(st.v!==v) return; renderError(v,err); }
}
function renderError(v,err){
  const net=err.kind==="network";
  if(err.kind==="relay"){
    body.innerHTML=`<button class="back">← Choose a different variable</button>
    <div class="card err"><h4>Couldn't get live satellite data</h4>
      <p>${err.message==="network"?"The Giovanni relay didn't answer. Check your connection, or that the relay address in this page is right.":err.message.replace(/[<>&]/g,"")}</p>
      <p>There's no built-in record for this spot to fall back on. You can still load a monthly CSV from NASA Giovanni:</p>
      <label class="upload">Load a CSV file<input type="file" accept=".csv,.txt,text/csv" class="csv-in"></label>
      <button class="primary-btn ghost" id="retry">Try again</button></div>`;
    document.getElementById("retry").onclick=()=>chooseVar(v); return; }
  if(err.kind==="gio"){ const a=curArea();
    body.innerHTML=`<button class="back">← Choose a different variable</button>
    <div class="card err"><h4>${gioLive()?"Not enough satellite data here":"No built-in satellite record here"}</h4>
      <p>${gioLive()?"The data service answered, but there are fewer than three years of usable measurements here"+(st.relayErr&&st.relayErr!=="network"?" ("+st.relayErr.replace(/[<>&]/g,"")+")":"")+". That's common over open ocean, ice and very cloudy places for satellite records. Try a nearby spot or a different area, or load a monthly CSV:":`${v.name} is built in for cities above 300,000 people. ${a.f?`None of them fall inside ${a.f.properties.name}.`:"This spot isn't close enough to one."} Pick a city or a different area above, or load a monthly CSV from NASA Giovanni:`}</p>
      <label class="upload">Load a CSV file<input type="file" accept=".csv,.txt,text/csv" class="csv-in"></label></div>`;
    return; }
  body.innerHTML=`<button class="back">← Choose a different variable</button>
    <div class="card err">
      <h4>${net?"Couldn't reach NASA's data server":"NASA POWER didn't return usable data"}</h4>
      <p>${net?"This page asks <b>power.larc.nasa.gov</b> for data directly from your browser. Some environments — including the claude.ai preview — block requests to outside sites. Open the HTML file in your browser (or host it on GitHub Pages) and it will fetch live data."
        :"The server answered but didn't send values for this place and variable ("+(err.message||"")+"). Try another variable or a nearby point."}</p>
      <p>You can still run the full analysis by loading a monthly CSV (for example from NASA Giovanni, or this request as CSV):</p>
      <p class="mono" style="font-size:11px;word-break:break-all;color:var(--text-muted)">${(err.url||"").replace("format=JSON","format=CSV")}</p>
      <label class="upload">Load a CSV file<input type="file" accept=".csv,.txt,text/csv" class="csv-in"></label>
      <button class="primary-btn ghost" id="retry">Try again</button>
    </div>`;
  document.getElementById("retry").onclick=()=>chooseVar(v);
}
function onCSV(file){
  const reader=new FileReader();
  reader.onload=()=>{
    const text=reader.result; let monthly=parsePowerCSV(text, st.v?.scale||1); if(!monthly.length) monthly=parseCSV(text);
    if(monthly.length<24){ flash("That file didn't contain at least two years of dated values (first column a date such as 2001-01, then a number)."); return; }
    const nm=file.name.replace(/\.[^.]+$/,"");
    if(!st.v) st.v={id:"CSV", name:nm, unit:"", scale:1, src:"your file", def:"Values loaded from your CSV file.", up:"Increasing", down:"Decreasing", upW:"higher", downW:"lower"};
    st.csvName=file.name; st.mathOpen=false; st.data={monthly};
    const ys=[...new Set(monthly.map(m=>m.year))]; st.y0=ys[0]; st.y1=ys[ys.length-1];
    renderAnalysis();
  };
  reader.readAsText(file);
}
function flash(msg){ const n=document.createElement("div"); n.className="note"; n.innerHTML="<b>Hmm.</b> "+msg; body.prepend(n); setTimeout(()=>n.remove(),6000); }

function compute(){
  const mon=st.data.monthly.filter(m=>m.year>=st.y0&&m.year<=st.y1);
  const gap=!st.csvName&&st.v.gio?annualMeansGappy(mon):null;
  const {annual,dropped}=gap||annualMeans(mon);
  if(annual.length<8) return {mon,annual,dropped,tooShort:true,gap};
  const x=annual.map(d=>d.year), y=annual.map(d=>d.value);
  const ols=S.ols(x,y), mk=S.mannKendall(x,y), r1=S.lag1(ols.res);
  return {mon,annual,dropped,x,y,ols,mk,r1,gap};
}
function classify(R){
  const v=st.v, p=R.mk.p, dir=R.mk.sen>0?"up":R.mk.sen<0?"down":"flat";
  let level,color,sig;
  if(p<0.05){ level="significant"; color="var(--good)"; sig="Statistically significant (p < 0.05)"; }
  else if(p<0.10){ level="weak"; color="var(--warn)"; sig="Weak evidence (0.05 ≤ p < 0.10)"; }
  else { level="none"; color="var(--none)"; sig="Not significant (p ≥ 0.10)"; }
  const icon=level==="none"?"≈":dir==="up"?"↗":"↘";
  const title=level==="none"?"No clear trend":(dir==="up"?v.up:v.down)+(level==="weak"?" (possibly)":"");
  return {level,color,icon,sig,title,dir};
}
const fmt=(x,dp=3)=>{ if(!Number.isFinite(x)) return "—"; const a=Math.abs(x); const d=a>=100?1:a>=10?2:dp; return (x<0?"−":"")+Math.abs(x).toFixed(d); };
const fmtSigned=(x,dp)=>(x>0?"+":"")+fmt(x,dp);
const fmtP=p=>p<0.001?"< 0.001":p.toFixed(3);
const pEq=p=>p<0.001?"< 0.001":"= "+p.toFixed(3);
function chanceText(p){ if(p<0.001) return "less than 1 time in 1,000"; const n=Math.max(1,Math.round(1/p)); return p<0.5?`about 1 time in ${n.toLocaleString()}`:"more often than not"; }
function whereText(){
  if(st.csvName) return "In your data";
  const a=curArea();
  if(a.f) return `Across ${a.f.properties.name}`;
  if(!st.D.country&&!st.isCity) return `In this part of the ${st.title}`;
  return `In ${st.title}`;
}

/* =====================================================================
   MODELS — (1) what lines up with the ups and downs, (2) the next 20 years.
   Trained offline in Python (see train.py) on NASA POWER records at ~400
   places plus NOAA Atlantic hurricane tracks; the results are in ETD_MODEL.
   ===================================================================== */
/* =====================================================================
   ANALYSIS PAGE — snapshot with a year slider, chart marks, equation
   ===================================================================== */
const LEFTW=372;
function setAnalysis(on){
  const b=document.body, was=b.classList.contains("analysis"); if(on===was) { if(on) snapUpdate(true); return; }
  b.classList.toggle("analysis",on); layout(); if(on) snapUpdate(true); else { snapStop(); setHeadline(null); closeYear(); SNAP.series=null; }
}
/* ---- satellite snapshot from NASA GIBS (Worldview imagery), one picture per year ---- */
const SNAP={year:2025, shift:0, timer:null, key:"", shown:false, series:null, parts:[], fx:"pulse"};
const SNAP_LAYER="MODIS_Terra_CorrectedReflectance_TrueColor", SNAP_FIRST=2000;
function snapBox(){
  const a=curArea();
  if(a.f){ const [[w,s],[e,n]]=d3.geoBounds(a.f); if(e>w&&e-w<200){ const p=Math.max(0.3,(n-s)*0.06), h=Math.max(n-s,(e-w))/2+p, cy=(n+s)/2, cx=(e+w)/2, hl=h; return [Math.max(-90,cy-h),cx-hl,Math.min(90,cy+h),cx+hl]; } }
  const h=0.7, hl=h/Math.max(0.25,Math.cos(st.lat*Math.PI/180)); return [st.lat-h,st.lon-hl,st.lat+h,st.lon+hl];
}
function snapPhotoYear(){ return Math.max(SNAP_FIRST,Math.min(new Date().getFullYear(),SNAP.year)); }
function snapDate(){
  const y=snapPhotoYear(), d=new Date(Date.UTC(y,st.lat>=0?6:0,15+SNAP.shift)), now=new Date(Date.now()-3*864e5); return (d>now?now:d).toISOString().slice(0,10);
}
/* which animated picture goes with which measurement */
const FX_OF={PRECTOTCORR:"rain",GWETROOT:"soil",GWETTOP:"soil",T2M:"heat",T2M_MAX:"heat",T2M_MIN:"heat",TS:"heat",WS2M:"wind",WS10M:"wind",CLOUD_AMT:"cloud",ALLSKY_SFC_SW_DWN:"sun",RH2M:"mist",QV2M:"mist",NO2:"haze",AOD:"haze",SO2:"haze",NDVI:"green",SEAICE:"ice",CHL:"plankton"};
const FX_INFO={rain:["🌧️","more drops = more rain"],soil:["💧","more drops = wetter soil"],heat:["🌡️","flames and red = hotter than usual, snowflakes and blue = colder"],wind:["💨","faster streaks = stronger wind"],cloud:["☁️","more clouds = cloudier"],
  sun:["☀️","brighter glow = more sunshine"],mist:["💦","more mist = more humid"],haze:["🏭","thicker haze = more pollution"],green:["🌿","more leaves = greener land"],ice:["❄️","more ice = more of the sea frozen"],plankton:["🦠","more dots = more plankton"],pulse:["📈","bigger ring = higher value"]};
function snapSetSeries(R){
  const v=st.v, ann=(R&&R.annual)||[]; SNAP.series=ann.length?ann:null; SNAP.fx=FX_OF[st.csvName?"":(v.param||v.id)]||"pulse"; SNAP.parts=[];
  if(SNAP.series){ const vals=ann.map(d=>d.value), mean=vals.reduce((a,b)=>a+b,0)/vals.length; SNAP.st={min:Math.min(...vals),max:Math.max(...vals),mean,sd:Math.sqrt(vals.reduce((a,b)=>a+(b-mean)**2,0)/vals.length)||1};
    SNAP.marks=[]; try{ const A=ML&&R.mk?mlAttribution(R):null; if(A) SNAP.marks=A.years.filter(y=>Math.abs(y.z)>=1.4).sort((a,b)=>Math.abs(b.z)-Math.abs(a.z)).slice(0,4).map(y=>({y:y.y,ico:(mlYearShort(y,A).match(/^\D+?(?= )/)||["⭐"])[0]})); }catch(e){}
    const id=(st.csvName||v.id)+"|"+st.lat+"|"+st.lon+"|"+st.areaIdx; if(id!==SNAP.id||!ann.some(d=>d.year===SNAP.year)){ SNAP.id=id; snapStop(); SNAP.year=ann[ann.length-1].year; } }   // a new measurement or place starts at the latest year
  snapUpdate(true);
}
function snapValue(){ const d=SNAP.series&&SNAP.series.find(x=>x.year===SNAP.year); return d?d.value:null; }
function snapUpdate(reset){
  const im=document.getElementById("snap-im"); if(!im||st.lat===undefined) return;
  const sl=document.getElementById("snap-slider"), S=SNAP.series;
  if(reset){ SNAP.shift=0; }
  sl.min=S?S[0].year:SNAP_FIRST; sl.max=S?S[S.length-1].year:new Date().getFullYear(); SNAP.year=Math.max(+sl.min,Math.min(+sl.max,SNAP.year)); sl.value=SNAP.year;
  const [s,w,n,e]=snapBox(), date=snapDate();
  const url=`https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=${SNAP_LAYER}&STYLES=&CRS=EPSG:4326&BBOX=${s.toFixed(3)},${w.toFixed(3)},${n.toFixed(3)},${e.toFixed(3)}&WIDTH=512&HEIGHT=512&FORMAT=image/jpeg&TIME=${date}`;
  document.getElementById("snap-year").textContent=SNAP.year;
  const km=Math.round((n-s)*111/10)*10, when=new Date(date).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}), info=FX_INFO[SNAP.fx];
  document.getElementById("snap-cap").innerHTML=(S&&st.v?`The moving picture shows ${st.v.lname||st.v.name.toLowerCase()} for the chosen year: ${info[1]}. `:"")+`Photo: NASA Terra satellite, ${when}${SNAP.year<SNAP_FIRST?" (the earliest available)":""}, about ${km} km across. Drag the picture to turn it.`;
  snapBadge(); snapSpark(); const xs=SNAP.xs, ln=document.getElementById("yrline"); if(xs&&ln){ const x=xs(SNAP.year+0.5); ln.setAttribute("x1",x); ln.setAttribute("x2",x); }
  if(url===SNAP.key) return; SNAP.key=url;
  // load the new picture quietly in the background and swap it in when it's ready; the old one stays up meanwhile
  const msg=document.getElementById("snap-msg"), pre=new Image();
  pre.onload=()=>{ if(SNAP.key!==url) return; im.src=url; SNAP.shown=true; msg.hidden=true; };
  pre.onerror=()=>{ if(SNAP.key===url&&!SNAP.shown){ msg.hidden=false; msg.textContent="Satellite image unavailable right now."; } };
  pre.src=url;
}
/* the value for the chosen year, as a badge with a gauge */
function snapBadge(){
  const el=document.getElementById("snap-badge"), val=snapValue(), v=st.v; if(!SNAP.series||!v||val===null){ el.hidden=true; return; }
  const T=SNAP.st, pct=T.mean?Math.round((val-T.mean)/Math.abs(T.mean)*100):0, pos=Math.max(0,Math.min(100,(val-T.min)/((T.max-T.min)||1)*100));
  const rel=Math.abs(val-T.mean)<0.15*T.sd?"about average for this place":`${Math.abs(pct)>=1?Math.abs(pct)+"% ":""}${val>T.mean?"above":"below"} this place's average`;
  el.hidden=false; el.innerHTML=`<span class="bi">${FX_INFO[SNAP.fx][0]}</span><div><b>${fmt(val)} <small>${v.unit}</small></b><i>${rel}</i><div class="gauge"><span style="left:${pos}%"></span></div></div>`;
}
/* small graph of every year with a moving dot and icons on the standout years */
function snapSpark(){
  const el=document.getElementById("snap-spark"), S=SNAP.series; if(!S){ el.innerHTML=""; return; }
  const w=316, h=64, T=SNAP.st, x=y=>8+(y-S[0].year)/((S[S.length-1].year-S[0].year)||1)*(w-16), yy=v=>h-10-(v-T.min)/((T.max-T.min)||1)*(h-30);
  const path=S.map((d,i)=>(i?"L":"M")+x(d.year).toFixed(1)+" "+yy(d.value).toFixed(1)).join(" "), cur=S.find(d=>d.year===SNAP.year);
  const icons=(SNAP.marks||[]).map(m=>{ const d=S.find(q=>q.year===m.y); return d?`<text x="${x(d.year).toFixed(1)}" y="${Math.max(13,yy(d.value)-7).toFixed(1)}" text-anchor="middle" font-size="13">${m.ico}</text>`:""; }).join("");
  el.innerHTML=`<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="Every year's value"><path d="${path}" fill="none" stroke="var(--series-1)" stroke-width="1.8"/>${icons}`+
    (cur?`<line x1="${x(cur.year)}" x2="${x(cur.year)}" y1="6" y2="${h-4}" stroke="#f2c14e" stroke-opacity=".5"/><circle cx="${x(cur.year)}" cy="${yy(cur.value)}" r="5" fill="#f2c14e" stroke="#0b1220" stroke-width="1.5"><animate attributeName="r" values="5;7.5;5" dur="1.2s" repeatCount="indefinite"/></circle>`:"")+`</svg>`;
}
/* the moving picture on top of the photo */
function snapFrame(){
  requestAnimationFrame(snapFrame);
  const cv=document.getElementById("snap-fx"); if(!cv||!document.body.classList.contains("analysis")) return;
  const g=cv.getContext("2d"), W2=cv.width, H2=cv.height, val=snapValue(); g.clearRect(0,0,W2,H2); if(val===null||!SNAP.series) return;
  const T=SNAP.st, t=Math.max(0,Math.min(1,(val-T.min)/((T.max-T.min)||1))), a=(val-T.mean)/T.sd, k=SNAP.fx, P=SNAP.parts, now=performance.now()/1000;
  const want={rain:10+t*110,soil:6+t*50,heat:5+Math.min(3,Math.abs(a))*9,wind:16+t*60,cloud:1+Math.round(t*11),sun:0,mist:10+t*90,haze:5+t*32,green:4+t*56,ice:Math.round(t*42),plankton:10+t*120,pulse:0}[k]|0;
  while(P.length<want) P.push({x:Math.random()*W2,y:Math.random()*H2,s:0.5+Math.random(),r:Math.random()}); P.length=Math.min(P.length,want);
  const emoji=(ch,x,y,size,al)=>{ g.globalAlpha=al; g.font=size+"px serif"; g.textAlign="center"; g.textBaseline="middle"; g.fillText(ch,x,y); g.globalAlpha=1; };
  if(k==="rain"||k==="soil"){ if(k==="soil"){ g.fillStyle=`rgba(60,120,200,${0.05+t*0.25})`; g.fillRect(0,0,W2,H2); }
    g.strokeStyle="rgba(150,210,255,.9)"; g.lineWidth=2; g.beginPath(); for(const p of P){ p.y+=5+p.s*5; p.x-=1; if(p.y>H2){ p.y=-10; p.x=Math.random()*W2; } g.moveTo(p.x,p.y); g.lineTo(p.x-3,p.y+11); } g.stroke(); }
  else if(k==="heat"){ g.fillStyle=a>0?`rgba(255,70,20,${Math.min(.5,.08+.13*a)})`:`rgba(40,130,255,${Math.min(.5,.08+.13*-a)})`; g.fillRect(0,0,W2,H2);
    for(const p of P){ if(a>0){ p.y-=0.6+p.s; if(p.y<-12){ p.y=H2+12; p.x=Math.random()*W2; } emoji("🔥",p.x+Math.sin(now*2+p.r*6)*4,p.y,18+p.s*8,.9); } else { p.y+=0.5+p.s*0.8; if(p.y>H2+12){ p.y=-12; p.x=Math.random()*W2; } emoji("❄️",p.x+Math.sin(now+p.r*6)*5,p.y,16+p.s*8,.95); } } }
  else if(k==="wind"){ g.strokeStyle="rgba(255,255,255,.8)"; g.lineWidth=2; g.lineCap="round"; g.beginPath(); for(const p of P){ const sp=1.2+t*6*p.s; p.x+=sp; if(p.x>W2+30){ p.x=-30; p.y=Math.random()*H2; } g.moveTo(p.x,p.y); g.lineTo(p.x-(12+t*26),p.y+Math.sin(now+p.r*9)*2); } g.stroke(); }
  else if(k==="cloud"){ for(const p of P){ p.x+=0.25*p.s; if(p.x>W2+40) p.x=-40; emoji("☁️",p.x,p.y,46+p.r*26,.92); } }
  else if(k==="sun"){ const gr=g.createRadialGradient(W2*.25,H2*.22,6,W2*.25,H2*.22,W2*.95); gr.addColorStop(0,`rgba(255,225,90,${0.25+0.6*t})`); gr.addColorStop(1,"rgba(255,225,90,0)"); g.fillStyle=gr; g.fillRect(0,0,W2,H2); emoji("☀️",W2*.25,H2*.22,54+t*36+Math.sin(now*2)*3,1); }
  else if(k==="mist"){ g.fillStyle="rgba(190,225,255,.6)"; for(const p of P){ p.y-=0.3*p.s; p.x+=Math.sin(now+p.r*8)*0.4; if(p.y<-5){ p.y=H2+5; p.x=Math.random()*W2; } g.beginPath(); g.arc(p.x,p.y,2+p.r*3,0,6.3); g.fill(); } }
  else if(k==="haze"){ g.fillStyle=`rgba(125,95,60,${0.06+0.34*t})`; g.fillRect(0,0,W2,H2); for(const p of P){ p.x+=0.3*p.s; if(p.x>W2+40) p.x=-40; emoji("🌫️",p.x,p.y,40+p.r*28,.5+.4*t); } }
  else if(k==="green"){ g.fillStyle=`rgba(40,190,80,${0.04+0.36*t})`; g.fillRect(0,0,W2,H2); for(const p of P) emoji("🌿",p.x,p.y+Math.sin(now*1.5+p.r*9)*3,18+p.r*12,.95); }
  else if(k==="ice"){ g.fillStyle=`rgba(235,245,255,${0.5*t})`; g.fillRect(0,0,W2,H2); for(const p of P) emoji("❄️",p.x+Math.sin(now*.8+p.r*9)*3,p.y,18+p.r*14,.95); }
  else if(k==="plankton"){ g.fillStyle="rgba(90,235,140,.85)"; for(const p of P){ const an=now*0.5*p.s+p.r*6.3; g.beginPath(); g.arc(p.x+Math.cos(an)*6,p.y+Math.sin(an)*6,2+p.r*2.5,0,6.3); g.fill(); } }
  else { const r=30+t*110, ph=(now%2)/2; g.strokeStyle=`rgba(242,193,78,${1-ph})`; g.lineWidth=4; g.beginPath(); g.arc(W2/2,H2/2,r*(0.6+0.4*ph),0,6.3); g.stroke(); }
}
function snapStop(){ if(SNAP.timer){ clearInterval(SNAP.timer); SNAP.timer=null; const b=document.getElementById("snap-play"); if(b) b.textContent="▶"; } }
function initSnap(){
  const sl=document.getElementById("snap-slider"); if(!sl) return;
  sl.oninput=()=>{ SNAP.year=+sl.value; SNAP.shift=0; snapUpdate(false); };
  document.getElementById("snap-day").onclick=()=>{ SNAP.shift=(SNAP.shift+6)%48; snapUpdate(false); };
  requestAnimationFrame(snapFrame);
  document.getElementById("snap-play").onclick=()=>{ if(SNAP.timer){ snapStop(); return; }
    document.getElementById("snap-play").textContent="❚❚"; const last=+sl.max; if(SNAP.year>=last) SNAP.year=+sl.min-1;
    SNAP.timer=setInterval(()=>{ if(SNAP.year>=+sl.max){ snapStop(); return; } SNAP.year++; SNAP.shift=0; snapUpdate(false); },800); };
  // drag the picture to turn and tilt it
  const stage=document.getElementById("snap-stage"), plane=document.getElementById("snap-plane"); let rx=52, rz=-20, drag=null;
  const apply=()=>{ plane.style.transform=`rotateX(${rx}deg) rotateZ(${rz}deg)`; }; apply();
  stage.addEventListener("pointerdown",e=>{ drag={x:e.clientX,y:e.clientY,rx,rz}; stage.setPointerCapture(e.pointerId); stage.classList.add("drag"); });
  stage.addEventListener("pointermove",e=>{ if(!drag) return; rz=drag.rz-(e.clientX-drag.x)*0.5; rx=Math.max(0,Math.min(70,drag.rx-(e.clientY-drag.y)*0.4)); apply(); });
  const end=()=>{ drag=null; stage.classList.remove("drag"); }; stage.addEventListener("pointerup",end); stage.addEventListener("pointercancel",end);
  // pop-up for the mathematical analysis
  const mm=document.getElementById("math-modal"), closeMath=()=>{ mm.hidden=true; };
  document.getElementById("mm-x").onclick=closeMath; document.getElementById("mm-back").onclick=closeMath;
  document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&!mm.hidden) closeMath(); });
}
let MATHCTX=null;
function openMath(){ if(!MATHCTX) return; document.getElementById("mm-body").innerHTML=mathHTML(MATHCTX.R,MATHCTX.C); document.getElementById("math-modal").hidden=false; document.querySelector("#math-modal .mm-box").scrollTop=0; }
// the trend verdict lives in the header on wide screens: significance, plain-words summary and maths button in the middle, the three numbers on the right
function trendToHead(){
  const host=document.getElementById("p-trend"), head=document.querySelector(".p-head"); if(!host) return; host.innerHTML=""; head.classList.remove("has-trend");
  const sec=document.querySelector("#p-body .s-trend"), card=sec&&sec.querySelector(".card");
  if(!card||!document.body.classList.contains("analysis")||innerWidth<1180) return;
  const mid=document.createElement("div"); mid.className="pt-mid"; const sig=card.querySelector(".sig"), p=card.querySelector("p"), btn=card.querySelector("#mathbtn"), stats=card.querySelector(".stats-row");
  if(!sig||!p||!btn||!stats) return;
  const back=document.querySelector("#p-body > .back"), name=document.createElement("div"), right=document.createElement("div"); name.className="pt-var"; name.textContent=st.csvName||st.v.name; right.className="pt-right";
  if(back) mid.append(back); mid.append(name,sig,p); const kh=document.createElement("div"); kh.className="pt-key"; kh.textContent="Key Statistics"; right.append(kh,...stats.children,btn); host.append(mid,right); sec.remove(); head.classList.add("has-trend");
}
function setHeadline(C){ if(!C) trendToHead(); const el=document.getElementById("p-headline"); if(!el) return;
  if(!C){ el.innerHTML=""; el.style.display="none"; return; }
  el.style.display=""; el.style.color=C.color; el.style.borderColor=C.color; el.innerHTML=`${C.icon} ${C.title}`; }
/* ---- equation of the trend line ---- */
function eqHTML(R){
  if(!R||!R.mk) return ""; const x0=R.x[0], b=R.mk.sen, a=R.mk.senInt+b*x0, v=st.v;
  return `<div class="eq-line"><b style="color:var(--text-primary)">Line of best fit</b> (the dashed line):<br><code>${v.unit==="%"||v.unit.length<8?v.unit+" ":"value "}= ${fmt(a)} ${b<0?"−":"+"} ${fmt(Math.abs(b),4)} × (year − ${x0})</code><br>It starts at ${fmt(a)} ${v.unit} in ${x0} and changes by ${fmtSigned(b,4)} ${v.unit} each year.</div>`;
}
/* ---- circle and label the standout years on the main chart ---- */
/* ---- pop-up for a standout year: opens when its circle on the graph is clicked ---- */
function closeYear(){ const p=document.getElementById("yr-pop"); if(p) p.hidden=true; document.querySelectorAll("#chart .yr-hit.on").forEach(c=>c.classList.remove("on")); }
function openYear(y,cx,cy,hit){
  const li=document.querySelector(`#ml-years li[data-y="${y}"]`), p=document.getElementById("yr-pop"); if(!li||!p) return;
  closeYear(); document.getElementById("yr-body").innerHTML=li.innerHTML; p.hidden=false; if(hit) hit.classList.add("on");
  const w=p.offsetWidth, h=p.offsetHeight; let left=Math.max(12,Math.min(innerWidth-w-12,cx-w/2)), topY=cy+18; if(topY+h>innerHeight-12) topY=Math.max(12,cy-h-18);
  p.style.left=left+"px"; p.style.top=topY+"px";
}
document.addEventListener("click",e=>{ const t=e.target; if(!t||!t.closest) return;
  const hit=t.closest("#chart .yr-hit"); if(hit){ const r=hit.getBoundingClientRect(); openYear(hit.getAttribute("data-y"),r.left+r.width/2,r.top+r.height/2,hit); return; }
  if(t.closest("#yr-x")) closeYear(); });
document.addEventListener("keydown",e=>{ if(e.key==="Escape") closeYear(); });
function annotateChart(sv,xs,ys,R){
  closeYear();
  SNAP.xs=xs; const [yb,yt]=ys.range(), x0=xs(SNAP.year+0.5);
  sv.append("line").attr("id","yrline").attr("x1",x0).attr("x2",x0).attr("y1",yt).attr("y2",yb).attr("stroke","#f2c14e").attr("stroke-opacity",.45).attr("stroke-width",1.5);
  if(!ML||!R.mk) return; let A; try{ A=mlAttribution(R); }catch(e){ return; } if(!A) return;
  const odd=A.years.filter(y=>Math.abs(y.z)>=1.4).sort((a,b)=>Math.abs(b.z)-Math.abs(a.z)).slice(0,4);
  const g=sv.append("g").attr("class","mark"), [xa,xb]=xs.range();
  for(const yr of odd){ const d=R.annual.find(a=>a.year===yr.y); if(!d) continue;
    const x=xs(d.year+0.5), y=ys(d.value), up=yr.z>0, label=mlYearShort(yr,A);
    g.append("circle").attr("cx",x).attr("cy",y).attr("r",9).attr("fill","transparent").attr("stroke","#f2c14e").attr("stroke-width",2).attr("data-y",yr.y).attr("class","yr-hit");
    g.append("text").attr("x",Math.max(xa+30,Math.min(xb-30,x))).attr("y",up?y-15:y+24).attr("text-anchor","middle").text(label); }
  setTimeout(()=>g.raise(),0);     // above the hover layer, so the circles take clicks
}

const ML=window.ETD_MODEL||null;
const mlMean=a=>a.reduce((s,x)=>s+x,0)/a.length;
function mlDrivers(y){ const i=(y-ML.years[0])*12; if(i<0||i+11>=ML.nino.length) return null;
  return {en:mlMean(ML.nino.slice(i,i+12)), djf:mlMean([ML.nino[Math.max(0,i-1)],ML.nino[i],ML.nino[i+1]]), vo:mlMean(ML.volc.slice(i,i+12))}; }
// least squares with standard errors: returns {b, se, r2}
function mlOLS(X,y){
  const n=X.length, k=X[0].length, A=Array.from({length:k},()=>new Array(2*k).fill(0)), g=new Array(k).fill(0);
  for(let r=0;r<n;r++) for(let i=0;i<k;i++){ g[i]+=X[r][i]*y[r]; for(let j=0;j<k;j++) A[i][j]+=X[r][i]*X[r][j]; }
  for(let i=0;i<k;i++) A[i][k+i]=1;
  for(let c=0;c<k;c++){ let p=c; for(let r=c+1;r<k;r++) if(Math.abs(A[r][c])>Math.abs(A[p][c])) p=r; if(Math.abs(A[p][c])<1e-12) return null;
    [A[c],A[p]]=[A[p],A[c]]; const d=A[c][c]; for(let j=0;j<2*k;j++) A[c][j]/=d;
    for(let r=0;r<k;r++) if(r!==c){ const f=A[r][c]; if(f) for(let j=0;j<2*k;j++) A[r][j]-=f*A[c][j]; } }
  const inv=A.map(r=>r.slice(k)), b=inv.map(r=>r.reduce((s,x,j)=>s+x*g[j],0));
  const ybar=mlMean(y); let sse=0, sst=0; for(let r=0;r<n;r++){ const f=X[r].reduce((s,x,j)=>s+x*b[j],0); sse+=(y[r]-f)**2; sst+=(y[r]-ybar)**2; }
  const s2=sse/Math.max(1,n-k); return {b, se:inv.map((r,i)=>Math.sqrt(Math.max(0,r[i]*s2))), r2:sst>0?1-sse/sst:0, sse, sst};
}
const mlKm=(la1,lo1,la2,lo2)=>{ const R=Math.PI/180, a=Math.sin((la2-la1)*R/2)**2+Math.cos(la1*R)*Math.cos(la2*R)*Math.sin((lo2-lo1)*R/2)**2; return 12742*Math.asin(Math.sqrt(a)); };
const MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
// major eruptions: [name, lat, lon, year, month]
const ERUPTIONS=[["El Chichón",17.36,-93.23,1982,3],["Nevado del Ruiz",4.89,-75.32,1985,11],["Pinatubo",15.14,120.35,1991,6],["Soufrière Hills",16.72,-62.18,1997,6],["Nyiragongo",-1.52,29.25,2002,1],
  ["Kilauea",19.42,-155.29,2008,3],["Chaitén",-42.83,-72.65,2008,5],["Okmok",53.43,-168.13,2008,7],["Kasatochi",52.18,-175.51,2008,8],["Sarychev",48.09,153.2,2009,6],["Eyjafjallajökull",63.63,-19.62,2010,4],["Merapi",-7.54,110.45,2010,10],
  ["Grímsvötn",64.42,-17.33,2011,5],["Puyehue-Cordón Caulle",-40.59,-72.12,2011,6],["Nabro",13.37,41.7,2011,6],["Sinabung",3.17,98.39,2014,1],["Kelud",-7.93,112.31,2014,2],["Bárðarbunga (Holuhraun)",64.87,-16.83,2014,9],
  ["Calbuco",-41.33,-72.61,2015,4],["Kilauea",19.42,-155.29,2018,5],["Fuego",14.47,-90.88,2018,6],["Sierra Negra",-0.83,-91.17,2018,6],["Anak Krakatau",-6.1,105.42,2018,12],["Raikoke",48.29,153.25,2019,6],["Ulawun",-5.05,151.33,2019,6],
  ["Taal",14.0,120.99,2020,1],["Etna",37.75,14.99,2021,2],["La Soufrière",13.33,-61.18,2021,4],["Nyiragongo",-1.52,29.25,2021,5],["Cumbre Vieja (La Palma)",28.57,-17.84,2021,9],["Hunga Tonga",-20.55,-175.39,2022,1],["Mauna Loa",19.48,-155.6,2022,11],["Shiveluch",56.65,161.36,2023,4]];
// the area being analysed: a single spot, or a region with its rough radius and a few sample points inside it
function mlArea(){ const a=curArea(); if(!a.f) return {f:null,km:0,pts:[[st.lon,st.lat]]};
  const [[w,s],[e,n]]=d3.geoBounds(a.f), dx=(e>=w?e-w:360-(w-e))*Math.cos((n+s)/2*Math.PI/180); return {f:a.f, km:Math.min(2500,Math.max(n-s,dx)*111/2), pts:samplePoints(a.f,3)}; }
function mlEruptionsNear(year,maxKm=1500){ const reach=maxKm+mlArea().km; return ERUPTIONS.map(e=>({name:e[0],y:e[3],mo:e[4],km:mlKm(st.lat,st.lon,e[1],e[2])})).filter(e=>e.km<=reach&&(year===undefined||e.y===year)).sort((a,b)=>a.km-b.km); }

/* ---- 1. how much of the year-to-year story follows the long-term trend, El Niño/La Niña, and big eruptions ---- */
function mlAttribution(R){
  if(!ML) return null;
  const rows=R.annual.map(d=>({y:d.year,v:d.value,d:mlDrivers(d.year)})).filter(r=>r.d); if(rows.length<15) return null;
  const tm=mlMean(rows.map(r=>r.y)), y=rows.map(r=>r.v), vid=st.csvName?"":(st.v.param||st.v.id);
  const hasV=["T2M","T2M_MAX","T2M_MIN","TS","ALLSKY_SFC_SW_DWN"].includes(vid)&&rows.some(r=>r.d.vo>0.05);
  const col={one:r=>1, t:r=>r.y-tm, en:r=>r.d.en, djf:r=>r.d.djf, vo:r=>r.d.vo};
  const fit=keys=>mlOLS(rows.map(r=>keys.map(k=>col[k](r))),y);
  const all=["one","t","en","djf"].concat(hasV?["vo"]:[]), F=fit(all); if(!F) return null;
  const drop=ks=>{ const f=fit(all.filter(k=>!ks.includes(k))); return f?Math.max(0,F.r2-f.r2):0; };
  let sh={trend:drop(["t"]), enso:drop(["en","djf"]), volc:hasV?drop(["vo"]):0};
  const tot=sh.trend+sh.enso+sh.volc, k=tot>0?Math.max(0,F.r2)/tot:0; sh={trend:sh.trend*k, enso:sh.enso*k, volc:sh.volc*k}; sh.other=Math.max(0,1-sh.trend-sh.enso-sh.volc);
  const i=n=>all.indexOf(n), tEn=Math.max(Math.abs(F.b[i("en")]/F.se[i("en")]),Math.abs(F.b[i("djf")]/F.se[i("djf")]));
  const T=fit(["one","t"]), res=rows.map((r,j)=>r.v-(T.b[0]+T.b[1]*(r.y-tm))), sd=Math.sqrt(res.reduce((s,x)=>s+x*x,0)/(res.length-2));
  const ensoOK=tEn>=2&&sh.enso>=0.03, volcOK=hasV&&Math.abs(F.b[i("vo")]/F.se[i("vo")])>=2.5&&sh.volc>=0.02;
  if(!ensoOK){ sh.other+=sh.enso; sh.enso=0; } if(!volcOK){ sh.other+=sh.volc; sh.volc=0; }      // a link that isn't statistically clear counts as "everything else"
  return {n:rows.length, y0:rows[0].y, y1:rows[rows.length-1].y, r2:F.r2, sh, ensoClear:ensoOK, ensoEffect:F.b[i("en")]+F.b[i("djf")],
    volcClear:volcOK, hasV, volcEffect:hasV?F.b[i("vo")]*0.8:0, sd,
    years:rows.map((r,j)=>({y:r.y, z:res[j]/sd, res:res[j], d:r.d}))};
}
// strong tornadoes (EF2+) from NOAA's Storm Prediction Center record: inside the region, or within 100 km of the spot
function mlTornadoes(){
  const T=window.ETD_TORN; if(!T||!T.t.length) return null; const f=curArea().f, key="torn|"+(f?"r"+st.areaIdx+"|":"")+st.lat.toFixed(2)+"|"+st.lon.toFixed(2); if(cache.has(key)) return cache.get(key);
  const by=new Map(); let n=0;
  for(const t of T.t){ if(f?!(inBounds(f._b,t[3],t[2])&&d3.geoContains(f,[t[3],t[2]])):(Math.abs(t[2]-st.lat)>1.2||mlKm(st.lat,st.lon,t[2],t[3])>100)) continue;
    n++; const o=by.get(t[0])||{n:0,mag:0,mo:0,fat:0}; o.n++; o.fat+=t[5]; if(t[4]>o.mag){ o.mag=t[4]; o.mo=t[1]; } by.set(t[0],o); }
  const out=n?{by,n,mean:n/(T.y1-T.y0+1),y0:T.y0,y1:T.y1,reg:!!f}:null; cache.set(key,out); return out;
}
// large floods from the Dartmouth Flood Observatory record: the spot lies inside the flooded area, or the flood's centre lies inside the region
function mlFloods(){
  const T=window.ETD_FLOOD; if(!T||!T.f.length) return null; const f=curArea().f, key="flood|"+(f?"r"+st.areaIdx+"|":"")+st.lat.toFixed(2)+"|"+st.lon.toFixed(2); if(cache.has(key)) return cache.get(key);
  const by=new Map(); let n=0;
  for(const t of T.f){ if(f?!(inBounds(f._b,t[3],t[2])&&d3.geoContains(f,[t[3],t[2]])):(Math.abs(t[2]-st.lat)>4||mlKm(st.lat,st.lon,t[2],t[3])>t[4])) continue;
    n++; const a=by.get(t[0])||[]; a.push({mo:t[1],fat:t[5],dis:t[6],cause:T.causes[t[7]]||"Heavy rain"}); by.set(t[0],a); }
  const out=n?{by,n,y0:T.y0,y1:T.y1,reg:!!f}:null; cache.set(key,out); return out;
}
const FLOOD_VARS=["PRECTOTCORR","GWETTOP","GWETROOT","RH2M","QV2M"];
const TORN_SKIP=["NO2","AOD","SO2","NDVI","CHL","SEAICE","SST"];
function mlStormHit(s){   // closest approach of a storm: inside the region, or within 300 km of the spot
  const f=curArea().f; let best=1e9, mo=0;
  if(f){ for(const p of s[3]) if(inBounds(f._b,p[2],p[1])&&d3.geoContains(f,[p[2],p[1]])) return {km:0,mo:p[0],inside:true}; return null; }
  for(const p of s[3]){ const d=mlKm(st.lat,st.lon,p[1],p[2]); if(d<best){ best=d; mo=p[0]; } }
  return best<=300?{km:best,mo}:null;
}
function mlStormsNear(year){
  if(!ML) return []; const out=[];
  for(const s of ML.storms){ if(s[1]!==year) continue; const h=mlStormHit(s); if(h) out.push({name:s[0], wind:s[2], basin:s[4]||"AL", ...h}); }
  return out.sort((a,b)=>a.inside?b.wind-a.wind:a.km-b.km).slice(0,3);
}
// storm-likeness of each month at this spot, from the trained classifier (needs ten weather variables from NASA POWER)
async function mlFpPoint(lat,lon){
  const key=`fp|${lat.toFixed(2)}|${lon.toFixed(2)}`; if(cache.has(key)) return cache.get(key);
  const S=ML.storm, url=`${POWER}/monthly/point?parameters=${S.features.join(",")}&community=AG&longitude=${lon.toFixed(3)}&latitude=${lat.toFixed(3)}&start=1984&end=${ML.years[1]}&format=JSON`;
  let P; try{ const r=await fetch(url); if(!r.ok) return null; P=(await r.json()).properties.parameter; }catch(e){ return null; }
  const z={}, zy={}; for(const f of S.features){ const src=P[f]||{}, by=Array.from({length:13},()=>[]);
    for(const [k,val] of Object.entries(src)){ const m=+k.slice(4), yr=+k.slice(0,4); if(m>=1&&m<=12&&val>-900&&yr>=1991&&yr<=2020) by[m].push(val); }
    const mu=by.map(a=>a.length?mlMean(a):NaN), sd=by.map((a,m)=>a.length>2?Math.sqrt(mlMean(a.map(x=>(x-mu[m])**2))):NaN);
    z[f]={}; const yr={}; for(const [k,val] of Object.entries(src)){ const m=+k.slice(4); if(m>=1&&m<=12&&val>-900&&sd[m]>1e-9){ const x=Math.max(-6,Math.min(6,(val-mu[m])/sd[m])); z[f][k]=x; (yr[k.slice(0,4)]=yr[k.slice(0,4)]||[]).push(x); } }
    zy[f]={}; for(const [y,a] of Object.entries(yr)) if(a.length>=10) zy[f][y]=mlMean(a); }       // how far each year as a whole sat from normal
  const p=new Map(); if(Math.abs(lat)>=8&&Math.abs(lat)<=45) for(const k of Object.keys(z[S.features[0]])){ let t=S.b, ok=true; S.features.forEach((f,i)=>{ const x=z[f][k]; if(x===undefined) ok=false; else t+=S.w[i]*x; });
    if(ok&&(P.PRECTOTCORR[k]||0)>=3) p.set(k,1/(1+Math.exp(-t))); }
  const out={p,zy}; cache.set(key,out); return out;
}
async function mlFingerprint(){
  if(!ML) return null; const Ar=mlArea();
  if(!Ar.f) return mlFpPoint(st.lat,st.lon);
  const got=(await Promise.all(Ar.pts.map(p=>mlFpPoint(p[1],p[0])))).filter(Boolean); if(!got.length) return null;
  const zy={}; for(const f of ML.storm.features){ zy[f]={}; const ys=new Set(got.flatMap(g=>Object.keys(g.zy[f]||{})));
    for(const y of ys){ const a=got.map(g=>(g.zy[f]||{})[y]).filter(x=>x!==undefined); if(a.length>=Math.ceil(got.length/2)) zy[f][y]=mlMean(a); } }
  return {p:null,zy};      // the storm detector reads one spot at a time, so regions use the storm tracks instead
}
// local weather that was far from normal in a given year (from the ten measurements above)
const WX={PRECTOTCORR:{fam:"rain",hi:["🌧️","A very wet year","rainfall ran well above normal"],lo:["🏜️","Drought","rainfall ran well below normal"]},
  CLOUD_AMT:{fam:"sky",hi:["☁️","Cloudier skies","cloud cover was well above normal"],lo:["🌤️","Clearer skies","cloud cover was well below normal"]},
  ALLSKY_SFC_SW_DWN:{fam:"sky",hi:["☀️","Extra sunshine","more sunlight than normal reached the ground"],lo:["🌥️","Dimmer skies","less sunlight than normal reached the ground"]},
  T2M:{fam:"temp",hi:["🔥","A hot year","air temperature ran well above normal"],lo:["🧊","A cold year","air temperature ran well below normal"]},
  T2M_MAX:{fam:"temp",hi:["🔥","Hot days","daytime highs ran well above normal"],lo:["🧊","Cool days","daytime highs ran well below normal"]},
  WS10M:{fam:"wind",hi:["💨","A windy year","winds were stronger than normal"],lo:["🍃","Calm winds","winds were weaker than normal"]},
  WS2M:{fam:"wind",hi:["💨","A windy year","winds were stronger than normal"],lo:["🍃","Calm winds","winds were weaker than normal"]},
  QV2M:{fam:"humid",hi:["💧","Humid air","the air held more moisture than normal"],lo:["🌵","Dry air","the air held less moisture than normal"]},
  RH2M:{fam:"humid",hi:["💧","Humid air","relative humidity ran above normal"],lo:["🌵","Dry air","relative humidity ran below normal"]},
  PS:{fam:"press",hi:["🔼","High pressure","settled, high-pressure weather dominated"],lo:["🔽","Low pressure","stormy, low-pressure weather dominated"]}};
// which kinds of weather push each measurement, and in which direction (+1: more of it pushes the measurement up)
const WXREL={T2M:[["ALLSKY_SFC_SW_DWN",1],["CLOUD_AMT",-1],["PRECTOTCORR",-1]], PRECTOTCORR:[["PS",-1],["CLOUD_AMT",1],["QV2M",1]], GWETROOT:[["PRECTOTCORR",1],["T2M",-1]],
  CLOUD_AMT:[["PS",-1],["PRECTOTCORR",1]], ALLSKY_SFC_SW_DWN:[["CLOUD_AMT",-1],["PRECTOTCORR",-1]], WS10M:[["PS",-1]], QV2M:[["PRECTOTCORR",1],["T2M",1]], RH2M:[["PRECTOTCORR",1],["T2M",-1]],
  NDVI:[["PRECTOTCORR",1]], AOD:[["PRECTOTCORR",-1]], NO2:[["WS10M",-1]], SEAICE:[["T2M",-1]]};
Object.assign(WXREL,{T2M_MAX:WXREL.T2M,T2M_MIN:WXREL.T2M,TS:WXREL.T2M,GWETTOP:WXREL.GWETROOT,WS2M:WXREL.WS10M});
function mlWeatherThatYear(yr,fp){
  if(!fp||!fp.zy) return []; const rel=WXREL[st.csvName?"":(st.v.param||st.v.id)]||[], out=[];
  for(const [f,sign] of rel){ const z=(fp.zy[f]||{})[yr.y]; if(z===undefined||Math.abs(z)<0.8||Math.sign(z)*sign!==Math.sign(yr.z)) continue;
    const w=z>0?WX[f].hi:WX[f].lo; out.push([w[0],w[1],`${w[2]}, which pushes this ${yr.z>0?"up":"down"}`]); if(out.length>=2) break; }
  return out;
}
function mlYearReasons(yr,A,fp){
  const v=st.v, vid=st.csvName?"":(v.param||v.id), d=yr.d, why=[], up=yr.z>0, N=`<span class="kind natural">Natural</span>`, Hm=`<span class="kind human">Human-caused</span>`;
  const idx=Math.abs(d.djf)>Math.abs(d.en)?d.djf:d.en;
  if(A.ensoClear&&Math.abs(idx)>=0.7&&Math.sign(A.ensoEffect*idx)===Math.sign(yr.z)){ const el=idx>0, name=(Math.abs(idx)>=1.5?"A strong ":Math.abs(idx)>=1?(el?"An ":"A "):"A weak ")+(el?"El Niño":"La Niña");
    why.push(`🌊 <b>${name}</b> ${N} (Pacific index ${fmtSigned(idx,1)}). ${el?"El Niño":"La Niña"} years run ${A.ensoEffect*idx>0?"higher":"lower"} here.`); }
  if(A.hasV&&A.volcClear&&d.vo>=0.2&&Math.sign(A.volcEffect)===Math.sign(yr.z)){ const e=ML.eruptions.filter(e=>e[1]<=yr.y).pop();
    if(e) why.push(`🌋 <b>${e[0]} eruption (${MONTHS[e[2]-1]} ${e[1]})</b> ${N}. Its haze was shading the planet, which pushes this ${A.volcEffect>0?"up":"down"} here.`); }
  for(const e of mlEruptionsNear(yr.y,600).slice(0,2)) why.push(`🌋 <b>${e.name} erupted</b> ${N} about ${Math.round(e.km/10)*10} km away in ${MONTHS[e.mo-1]} ${e.y}.`);
  for(const s of mlStormsNear(yr.y)) why.push(`🌀 <b>${s.wind>=64?(s.basin==="WP"?"Typhoon":"Hurricane"):"Tropical Storm"} ${s.name}</b> ${N} ${s.inside?"crossed the area":`passed ${Math.round(s.km/10)*10} km away`} in ${MONTHS[s.mo-1]} (peak winds ${Math.round(s.wind*1.852/5)*5} km/h).`);
  { const T=TORN_SKIP.includes(vid)?null:mlTornadoes(), o=T&&T.by.get(yr.y);
    if(o&&(T.reg?o.n>=Math.max(3,1.4*T.mean):(o.mag>=3||o.n>=2))) why.push(`🌪️ <b>${o.n} strong tornado${o.n>1?"es":""}</b> ${N} touched down ${T.reg?"in the area":"within 100 km"}${T.reg?` (a usual year has ${Math.round(T.mean)})`:""}, the strongest an EF${o.mag} in ${MONTHS[o.mo-1]}. A sign of an active severe-storm year.`); }
  { const T=up&&FLOOD_VARS.includes(vid)?mlFloods():null, a=T&&T.by.get(yr.y);
    if(a){ const w=[...a].sort((x,y)=>(y.dis+y.fat*100)-(x.dis+x.fat*100))[0]; why.push(`💦 <b>${a.length>1?a.length+" large floods":"A large flood"}</b> ${N} ${T.reg?"in the area":"here"}${a.length>1?", the worst":""} in ${MONTHS[w.mo-1]} (${w.cause.toLowerCase()})${w.dis?`, forcing ${w.dis.toLocaleString()} people from their homes`:""}.`); } }
  if(fp&&fp.p){ const hits=[], season=st.lat>=0?[6,7,8,9,10,11]:[11,12,1,2,3,4]; for(const m of season){ const p=fp.p.get(`${yr.y}${String(m).padStart(2,"0")}`); if(p!==undefined&&p>=ML.storm.threshold) hits.push(`${MONTHS[m-1]} (${Math.round(p*100)}%)`); }
    if(hits.length) why.push(`🤖 <b>Storm detector</b> ${N}: ${hits.join(", ")} ${hits.length>1?"have":"has"} the fingerprint of a tropical storm: very wet, windy and low pressure.`); }
  if(yr.y===2020&&!up&&["NO2","AOD","SO2"].includes(vid)) why.push(`😷 <b>COVID-19 lockdowns</b> ${Hm} cut traffic and industry for much of 2020.`);
  for(const w of mlWeatherThatYear(yr,fp)) why.push(`${w[0]} <b>${w[1]}</b> ${N}: ${w[2]}.`);
  if(!why.length) why.push(`🎲 <b>Natural weather variability</b> ${N}: no major climate driver was active, so this is the normal swing from one year to the next.`);
  return `<li data-y="${yr.y}"><span class="tag2 ${up?"hi":"lo"}">${up?"unusually high":"unusually low"}</span><b>${yr.y}</b> · ${fmtSigned(yr.res)} ${v.unit} from the trend line<ul>${why.map(w=>`<li style="border:0;padding:2px 0">${w}</li>`).join("")}</ul></li>`;
}
function mlYearShort(yr,A){
  const d=yr.d, s=mlStormsNear(yr.y)[0], e=mlEruptionsNear(yr.y)[0], idx=Math.abs(d.djf)>Math.abs(d.en)?d.djf:d.en;
  if(s) return "🌀 "+s.name+" "+yr.y; if(e&&e.km<=600) return "🌋 "+e.name.split(" ")[0]+" "+yr.y;
  if(A.hasV&&A.volcClear&&d.vo>=0.2){ const v=ML.eruptions.filter(x=>x[1]<=yr.y).pop(); if(v&&Math.sign(A.volcEffect)===Math.sign(yr.z)) return "🌋 "+v[0]+" "+yr.y; }
  if(A.ensoClear&&Math.abs(idx)>=0.7&&Math.sign(A.ensoEffect*idx)===Math.sign(yr.z)) return "🌊 "+(idx>0?"El Niño ":"La Niña ")+yr.y;
  return String(yr.y);
}
function mlYearsHTML(A,fp){
  const odd=A.years.filter(y=>Math.abs(y.z)>=1.4).sort((a,b)=>Math.abs(b.z)-Math.abs(a.z)).slice(0,4).sort((a,b)=>a.y-b.y);
  if(!odd.length) return `<p class="def" style="margin:10px 0 0">No year stands far enough from the trend line to single out.</p>`;
  return `<ul class="ml-years">${odd.map(y=>mlYearReasons(y,A,fp)).join("")}</ul>`;
}
function mlCauseList(R,A){
  const v=st.v, vid=st.csvName?"":(v.param||v.id), C=classify(R), sig=C.level!=="none", up=C.dir==="up", per=`${fmtSigned(R.mk.sen*10)} ${v.unit} per decade`, out=[];
  const temp=["T2M","T2M_MAX","T2M_MIN","TS"].includes(vid), air=["NO2","SO2","AOD"].includes(vid);
  const stormDir=["PRECTOTCORR","GWETTOP","GWETROOT","RH2M","QV2M","WS2M","WS10M","CLOUD_AMT"].includes(vid)?1:["ALLSKY_SFC_SW_DWN","PS"].includes(vid)?-1:0;
  // ---- the long-term trend: labelled from the scientific consensus for this kind of measurement ----
  if(sig){
    if(temp&&up){ out.push({ico:"🏭",title:"Greenhouse-gas warming",kind:"human",pct:A.sh.trend,text:`Greenhouse gases from burning coal, oil and gas trap heat. The rise of ${per} here follows the worldwide warming that climate scientists attribute to them.`});
      if(st.isCity&&!curArea().f) out.push({ico:"🏙️",title:"City growth (urban heat island)",kind:"human",pct:null,text:"Roads and buildings hold more heat than plants and soil, which adds to the warming inside cities."}); }
    else if(temp) out.push({ico:"🌍",title:"A local cooling influence",kind:"mixed",pct:A.sh.trend,text:`A fall of ${per} runs against global warming, which points to local causes: irrigation, more haze or cloud, or shifting ocean currents.`});
    else if(vid==="SO2"&&mlEruptionsNear(undefined,300).length){ const names=[...new Set(mlEruptionsNear(undefined,300).map(e=>e.name))];
      out.push({ico:"🌋",title:"Volcanic gas",kind:"natural",pct:A.sh.trend,text:`${names.join(" and ")} ${names.length>1?"are":"is"} close by. Active volcanoes release sulfur dioxide even between eruptions, so the ${up?"rise":"fall"} of ${per} follows volcanic activity.`}); }
    else if(air) out.push({ico:"🚗",title:"Traffic, industry and power plants",kind:"human",pct:A.sh.trend,text:(up?`The rise of ${per} comes from growing traffic, industry and power generation.`:`The fall of ${per} comes from cleaner vehicles, cleaner fuel and pollution rules.`)+(vid==="AOD"?" Desert dust and wildfire smoke add natural haze on top.":"")});
    else if(vid==="NDVI") out.push({ico:"🌳",title:"Land-use change",kind:"mixed",pct:A.sh.trend,text:up?`The land is getting greener (${per}) through farming, irrigation and regrowth, helped by a warmer, wetter climate.`:`The land is getting less green (${per}) through forest clearing, building and overgrazing, made worse by drought.`});
    else if(vid==="SEAICE") out.push(up?{ico:"🌬️",title:"Winds and currents",kind:"natural",pct:A.sh.trend,text:`Sea ice is growing here (${per}) as winds and currents push ice into the area, against the Arctic-wide decline.`}
      :{ico:"🏭",title:"Greenhouse-gas warming",kind:"human",pct:A.sh.trend,text:`Shrinking sea ice (${per}) is one of the clearest effects of human-caused warming.`});
    else if(vid==="CHL") out.push({ico:"🌍",title:"Ocean warming and river runoff",kind:"mixed",pct:A.sh.trend,text:"Plankton respond to warmer water, to nutrients washed off farms and cities, and to shifting currents."});
    else out.push({ico:"🌍",title:"Shifting climate patterns",kind:"mixed",pct:A.sh.trend,text:`The ${up?"rise":"fall"} of ${per} is part of the worldwide shift in rain, wind, cloud and humidity patterns as the planet warms.`});
  }
  for(const c of out) c.dir=up?1:-1;     // everything so far explains the long-term trend
  // ---- natural drivers found in this record ----
  if(A.ensoClear){ const e=Math.abs(A.ensoEffect), hi=A.ensoEffect>0?"El Niño":"La Niña", lo=A.ensoEffect>0?"La Niña":"El Niño";
    out.push({ico:"🌊",dir:1,title:hi+" years",kind:"natural",pct:A.sh.enso/2,text:`A typical ${hi} year in the Pacific lifts this by ${e.toPrecision(2)} ${v.unit} here.`});
    out.push({ico:"🌊",dir:-1,title:lo+" years",kind:"natural",pct:A.sh.enso/2,text:`A typical ${lo} year in the Pacific lowers this by ${e.toPrecision(2)} ${v.unit} here.`}); }
  const near=mlEruptionsNear(undefined,600).filter(e=>e.y>=A.y0&&e.y<=A.y1);
  if(A.volcClear||near.length) out.push({ico:"🌋",dir:A.volcClear?Math.sign(A.volcEffect):(air?1:-1),title:"Volcanic eruptions",kind:"natural",pct:A.volcClear?A.sh.volc:null,
    text:(A.volcClear?`After a Pinatubo-sized eruption this runs ${fmtSigned(A.volcEffect)} ${v.unit} for a year or two. `:"")+(near.length?`Eruptions within 600 km: ${near.slice(0,4).map(e=>`${e.name} (${e.y})`).join(", ")}.`:"")});
  { const names=new Set(), reg=!!curArea().f; for(const s of ML.storms){ if(s[1]<A.y0||s[1]>A.y1) continue; if(mlStormHit(s)) names.add(s[0]+" "+s[1]); }
    if(names.size) out.push({ico:"🌀",dir:stormDir,title:st.lon>100||st.lon<-180?"Typhoons and tropical storms":"Hurricanes and tropical storms",kind:"natural",pct:null,text:`${names.size} ${st.lon>100?"typhoons":"hurricanes"} and strong tropical storms ${reg?"crossed this area":"passed within 300 km"} in ${A.y0}–${A.y1}.`}); }
  { const T=TORN_SKIP.includes(st.csvName?"":(st.v.param||st.v.id))?null:mlTornadoes(); if(T){ let n=0, top=null; for(const [y,o] of T.by) if(y>=A.y0&&y<=A.y1){ n+=o.n; if(!top||o.mag>top.mag) top={...o,y}; }
      if(n) out.push({ico:"🌪️",dir:stormDir,title:"Tornadoes",kind:"natural",pct:null,text:`${n.toLocaleString()} strong tornadoes (EF2 or stronger) touched down ${T.reg?"in this area":"within 100 km"} in ${Math.max(A.y0,T.y0)}–${Math.min(A.y1,T.y1)}. The strongest was an EF${top.mag} in ${MONTHS[top.mo-1]} ${top.y}.`}); } }
  { const T=FLOOD_VARS.includes(vid)?mlFloods():null; if(T){ let n=0, top=null; for(const [y,a] of T.by) if(y>=A.y0&&y<=A.y1) for(const o of a){ n++; if(!top||o.dis>top.dis) top={...o,y}; }
      if(n) out.push({ico:"💦",dir:1,title:"Floods",kind:"natural",pct:null,text:`${n} large flood${n>1?"s were":" was"} recorded ${T.reg?"in this area":"here"} in ${Math.max(A.y0,T.y0)}–${Math.min(A.y1,T.y1)}.${top&&top.dis?` The worst forced ${top.dis.toLocaleString()} people from their homes in ${MONTHS[top.mo-1]} ${top.y}.`:""}`}); } }
  out.push({ico:"🎲",dir:1,title:"Natural weather variability",kind:"natural",pct:A.sh.other/2,text:"The normal swing in weather lifts some years above the line."});
  out.push({ico:"🎲",dir:-1,title:"Natural weather variability",kind:"natural",pct:A.sh.other/2,text:"The same swing drops other years below it."});
  return out;
}
function mlModelsHTML(){
  const S=ML.storm, lift=Math.round(S.precision/(S.n_storm/S.n));
  const m=(ico,name,what)=>`<div class="model"><div class="ico">${ico}</div><div><b>${name}</b><span>${what}</span></div></div>`;
  return `<details class="ml-how"><summary>The trained models behind this, and what each one does</summary><div class="models">
    ${m("🧮","Driver model","Fits this place's yearly record to a long-term trend, an El Niño index and a volcanic-haze index all at once, and reports the share of the year-to-year story each one accounts for. It is fitted fresh on the record you are looking at.")}
    ${m("🌀","Storm detector",`A classifier trained on ${S.n.toLocaleString()} months of weather at ${S.points} places, with NOAA hurricane tracks as the answer key. It reads ten weather measurements for a month and recognises the fingerprint of a tropical storm. On places it had never seen it scores ${S.auc} (0.5 is guessing), and the months it flags are ${lift} times more likely than average to have had a storm within 200 km.`)}
    ${m("🌋","Eruption detector",`Reads NASA's daily sulfur dioxide record for this spot, finds the days an eruption plume was overhead, and matches them to a list of ${ERUPTIONS.length} major eruptions.`)}
    ${m("🌦️","Weather matcher","Compares ten weather measurements for each standout year with their normal values at this place, and reports the ones that were far from normal.")}
    ${m("📚","Cause library","Labels each long-term trend as human-caused or natural from the scientific consensus for that measurement, such as greenhouse-gas warming for rising temperature.")}
  </div></details>`;
}
function mlCausesHTML(R){
  const A=mlAttribution(R); if(!A||!R.mk) return "";
  const KIND={natural:"Natural",human:"Human-caused",mixed:"Human + natural"}, L=mlCauseList(R,A);
  const cards=d=>L.filter(c=>c.dir===d).map(c=>`<div class="cause"><div class="ico">${c.ico}</div><div><h5>${c.title}<span class="kind ${c.kind}">${KIND[c.kind]}</span>${c.pct===null||c.pct===undefined?"":`<span class="pct">${Math.round(c.pct*100)}%</span>`}</h5><p>${c.text}</p></div></div>`).join("");
  return `<section class="sec s-up"><div class="step-label">▲ What pushes it up?</div>
  <div class="card"><div class="causes">${cards(1)}<div id="ml-so2"></div></div></div></section>
  <section class="sec s-down"><div class="step-label">▼ What pushes it down?</div>
  <div class="card"><div class="causes">${cards(-1)}</div></div></section>
  <div id="ml-years" hidden>${mlYearsHTML(A,null)}</div>
  <section class="sec s-models"><div class="card"><p class="def" style="margin-top:0">Percentages in the boxes above show how much of the year-to-year story (${A.y0}–${A.y1}) each cause accounts for. Click a circled year on the graph to see what happened that year.</p>${mlModelsHTML()}</div></section>`;
}
// live sulfur dioxide check: an eruption plume shows up as a sudden spike well above the usual level
async function mlSO2Check(){
  const el=()=>document.getElementById("ml-so2"); if(!gioLive()||!VARS.SO2) return;
  const lat=st.lat, lon=st.lon, ai=st.areaIdx, got=await Promise.allSettled(mlArea().pts.map(p=>fetchGioLive(VARS.SO2,p[1],p[0])));
  if(st.lat!==lat||st.lon!==lon||st.areaIdx!==ai||!el()) return;
  const byDate=new Map(); for(const g of got) if(g.status==="fulfilled") for(const x of g.value.days||[]){ const o=byDate.get(x.date); if(!o||x.value>o.value) byDate.set(x.date,x); }
  const days=[...byDate.values()]; if(!days.length) return;        // a "plume day" has at least 5 DU of sulfur dioxide overhead; ordinary air is below 1
  const byY=new Map(); days.forEach(x=>{ if(!byY.has(x.year)) byY.set(x.year,[]); byY.get(x.year).push(x); });
  const localNames=[...new Set(mlEruptionsNear(undefined,300).map(e=>e.name))];
  const far=(y,mo)=>ERUPTIONS.filter(e=>(e[3]===y&&e[4]<=mo&&mo-e[4]<=1)||(e[3]===y-1&&e[4]===12&&mo===1)).map(e=>({name:e[0],km:mlKm(lat,lon,e[1],e[2])})).filter(e=>e.km<=8000).sort((a,b)=>a.km-b.km)[0];
  const items=[...byY.entries()].sort((a,b)=>b[1].length-a[1].length).map(([y,arr])=>{
    const pk=arr.reduce((a,b)=>b.value>a.value?b:a), near=mlEruptionsNear(y,600)[0], drift=!near&&!localNames.length&&arr.length>=2?far(y,pk.month):null;
    const who=near?`the <b>${near.name}</b> eruption ${Math.round(near.km/10)*10} km away`:localNames.length&&arr.length>=2?`gas from <b>${localNames.join(" and ")}</b> close by`:drift?`the plume from <b>${drift.name}</b>, ${Math.round(drift.km/100)*100} km away, drifting overhead`:null;
    return who?`<b>${y}</b>: ${arr.length} plume day${arr.length>1?"s":""}, up to ${fmt(pk.value,1)} DU in ${MONTHS[pk.month-1]}, from ${who}`:null; }).filter(Boolean).slice(0,4);
  if(!items.length) return;
  el().outerHTML=`<div class="cause" id="ml-so2"><div class="ico">🛰️</div><div><h5>Eruption plumes detected<span class="kind natural">Natural</span></h5><p>The satellite caught sulfur dioxide, the gas eruptions give off, over ${curArea().f?"this area":"this spot"} (5 DU or more; ordinary air is below 1). ${items.join("; ")}.</p></div></div>`;
}

/* ---- 2. the years to 2050 ---- */
function mlProjection(R){
  if(!ML||R.annual.length<20) return null;
  const w=R.annual.slice(-20), y1=w[19].year; if(y1-w[0].year>23) return null;
  const tm=mlMean(w.map(d=>d.year)), M=mlMean(w.map(d=>d.value));
  let sxy=0,sxx=0; w.forEach(d=>{ sxy+=(d.year-tm)*(d.value-M); sxx+=(d.year-tm)**2; }); const b=sxy/sxx;
  const s=Math.sqrt(w.reduce((a,d)=>a+(d.value-(M+b*(d.year-tm)))**2,0)/18); if(!(s>0)) return null;
  const v=st.v, known=!st.csvName&&ML.proj[v.param||v.id], P=known||ML.proj._any;
  const H=ML.horizon||20, span=ML.span||20;
  let F=M+P.keep*b*span+P.drift*s, lo=F+P.q10*s, hi=F+P.q90*s, line=M+b*span;
  const nonneg=R.annual.every(d=>d.value>=0), cap=v.unit==="%"?100:Infinity, cl=x=>Math.min(cap,nonneg?Math.max(0,x):x);
  return {w, y0:w[0].year, y1, H, M, b, s, F:cl(F), lo:cl(lo), hi:cl(hi), line:cl(line), P, known:!!known, endLevel:M+b*(y1-tm)};
}
function mlProjectionHTML(R){
  const J=mlProjection(R), v=st.v; if(!J) return ML&&R.annual.length<20?`<section class="sec s-proj"><div class="step-label">Where is it heading?</div><div class="card"><p class="def" style="margin:0">The projection needs at least 20 complete years; this selection has ${R.annual.length}.</p></div></section>`:"";
  const d=J.F-J.M, P=J.P, vsFlat=Math.round((1-P.mae_model/P.mae_flat)*100), vsLine=Math.round((1-P.mae_model/P.mae_line)*100);
  const skill=vsFlat>=5?`Tested on places it had never seen, its error was <b>${vsFlat}% smaller</b> than assuming no change and ${vsLine}% smaller than extending the straight line.`:`Tested on places it had never seen, its error was ${vsLine}% smaller than extending the straight line.`;
  return `<section class="sec s-proj"><div class="step-label">Where is it heading? ${J.y1+1}–${J.y1+J.H}</div>
  <div class="card">
    <div class="legend"><span><i class="dash" style="border-color:var(--series-1)"></i>Average of the last 20 years</span><span><i style="border-color:#e0a526"></i>Model: projected ${J.y1+1}–${J.y1+J.H} average</span><span><i class="dash" style="border-color:var(--text-muted)"></i>If the recent line simply continued</span></div>
    <div id="ml-chart"></div>
    <p>The model projects the <b>${J.y1+1}–${J.y1+J.H} average</b> to be about <b>${fmt(J.F)} ${v.unit}</b>, which is ${fmtSigned(d)} ${v.unit} compared with the last 20 years. The expected range is ${fmt(J.lo)} to ${fmt(J.hi)} (the shaded band).</p>
    <div class="stats-row">
      <div class="stat"><small>Last 20 years</small><b>${fmt(J.M)}</b><small class="u">${v.unit}, ${J.y0}–${J.y1}</small></div>
      <div class="stat"><small>Model, to ${J.y1+J.H}</small><b>${fmt(J.F)}</b><small class="u">${fmt(J.lo)} to ${fmt(J.hi)}</small></div>
      <div class="stat"><small>Straight line</small><b>${fmt(J.line)}</b><small class="u">for comparison</small></div>
    </div>
    <details class="ml-how"><summary>The projection model, and what it does</summary><div class="models">
      <div class="model"><div class="ico">📈</div><div><b>Projection model</b><span>Trained on ${ML.proj_n.toLocaleString()} examples from ${ML.proj_points} places worldwide. It was shown 20 years of a record (1981–2000) and learned what the following 25 years (2001–2025) actually averaged. From that it learned how much of a local trend carries on: about <b>${Math.round(P.keep*100)}%</b> for ${J.known?"this measurement":"a typical measurement"}, plus a steady drift seen almost everywhere. Here it takes the last 20 years of this record and projects the ${J.y1+1}–${J.y1+J.H} average. ${skill}</span></div></div>
    </div></details>
  </div></section>`;
}
function mlDrawProjection(R){
  // a graph of the future only (the years after the record ends, up to 2050); the past has its own graph above
  const el=document.getElementById("ml-chart"), J=mlProjection(R); if(!el||!J) return; el.innerHTML="";
  const w=el.clientWidth||380, h=document.body.classList.contains("analysis")?260:200, m={t:14,r:14,b:24,l:50}, xa=J.y1+1, xb=J.y1+J.H;
  const sv=d3.select(el).append("svg").attr("viewBox",`0 0 ${w} ${h}`).attr("height",h);
  const xs=d3.scaleLinear().domain([xa-0.5,xb+0.5]).range([m.l,w-m.r]);
  const tm=(J.y0+J.y1)/2, f=x=>J.M+J.b*(x-tm);
  let lo=Math.min(J.lo,J.M,J.line,f(xa),f(xb)), hi=Math.max(J.hi,J.M,J.line,f(xa),f(xb)); const pad=(hi-lo)*0.15||1;
  const ys=d3.scaleLinear().domain([lo-pad,hi+pad]).nice().range([h-m.b,m.t]), cl=x=>Math.max(ys.domain()[0],Math.min(ys.domain()[1],x));
  sv.append("g").attr("class","grid").attr("transform",`translate(${m.l},0)`).call(d3.axisLeft(ys).ticks(5).tickSize(-(w-m.l-m.r)).tickFormat(""));
  sv.append("g").attr("class","axis").attr("transform",`translate(0,${h-m.b})`).call(d3.axisBottom(xs).tickValues(d3.range(xa,xb+1).filter(y=>y%5===0||y===xa)).tickFormat(d3.format("d")).tickSizeOuter(0));
  sv.append("g").attr("class","axis").attr("transform",`translate(${m.l},0)`).call(d3.axisLeft(ys).ticks(5).tickSizeOuter(0)).call(g=>g.select(".domain").remove());
  const x1=xs(xa-0.5), x2=xs(xb+0.5);
  sv.append("rect").attr("x",x1).attr("width",x2-x1).attr("y",ys(J.hi)).attr("height",Math.max(1,ys(J.lo)-ys(J.hi))).attr("fill","#e0a526").attr("fill-opacity",.2);
  sv.append("line").attr("x1",x1).attr("x2",x2).attr("y1",ys(J.F)).attr("y2",ys(J.F)).attr("stroke","#e0a526").attr("stroke-width",3);
  sv.append("line").attr("x1",x1).attr("x2",x2).attr("y1",ys(J.M)).attr("y2",ys(J.M)).attr("stroke","var(--series-1)").attr("stroke-width",2).attr("stroke-dasharray","2 4");
  sv.append("line").attr("x1",xs(xa)).attr("x2",xs(xb)).attr("y1",ys(cl(f(xa)))).attr("y2",ys(cl(f(xb)))).attr("stroke","var(--text-muted)").attr("stroke-width",1.5).attr("stroke-dasharray","6 4");
}
function mlHTML(R){ if(!ML) return ""; try{ return mlCausesHTML(R)+mlProjectionHTML(R)+bioHTML(R); }catch(e){ console.error(e); return ""; } }
async function mlAfter(R){
  if(!ML) return; try{ mlDrawProjection(R); }catch(e){ console.error(e); }
  mlSO2Check();
  const v=st.v, lat=st.lat, lon=st.lon, ai=st.areaIdx, fp=await mlFingerprint();
  if(!fp||st.v!==v||st.lat!==lat||st.lon!==lon||st.areaIdx!==ai) return;
  const A=mlAttribution(compute()), el=document.getElementById("ml-years"); if(A&&el) el.innerHTML=mlYearsHTML(A,fp);
}

/* =====================================================================
   BIODIVERSITY EFFECTS — what this change does to living things, from established ecology
   ===================================================================== */
const BIO_GROUP={T2M:"temp",T2M_MAX:"temp",T2M_MIN:"temp",TS:"temp",PRECTOTCORR:"water",GWETTOP:"water",GWETROOT:"water",RH2M:"water",QV2M:"water",WS2M:"wind",WS10M:"wind",ALLSKY_SFC_SW_DWN:"sun",CLOUD_AMT:"cloud",
  SST:"sst",SEAICE:"ice",CHL:"chl",NDVI:"green",NO2:"no2",AOD:"haze",SO2:"so2"};
// [icon, title, text, effect]  effect: bad = pressure on wildlife, good = relief, mix = winners and losers
const BIO={
 temp:{up:[["🦋","Species on the move","Plants, insects and birds shift toward the poles and uphill to stay in the temperatures they are built for. Species already at the cold edge of the map run out of room.","bad"],
           ["🌸","Seasons out of step","Flowers open and insects hatch earlier each decade. Migrating birds that time their trip by day length arrive after the food peak has passed.","bad"],
           ["🦟","Pests and diseases spread","Milder winters let mosquitoes, ticks and bark beetles survive in places that used to freeze them out.","bad"]],
       down:[["❄️","A longer cold season","Cooler years shorten the growing season, so plants set less seed and insects complete fewer generations.","mix"],
           ["🐟","Relief for cold-water life","Trout, salmon and other cold-loving species gain habitat when temperatures ease.","good"]],
       polar:["🦌","Tundra turning to shrubland","Thawing ground and taller shrubs replace the lichen that caribou and reindeer depend on in winter.","bad"],
       urban:["🐦","City wildlife under heat stress","Heat held by roads and buildings pushes birds, bats and street trees past their limits during heatwaves.","bad"],
       tropical:["🐸","Life at its heat limit","Tropical frogs, lizards and insects already live close to the hottest temperature they can stand, so small rises cause local die-offs.","bad"],
       dry:["🦎","Desert animals lose their working hours","Lizards and small mammals shelter from the hottest part of the day, leaving less time to feed and breed.","bad"]},
 water:{up:[["🌿","Faster plant growth","Extra water feeds more leaves, seeds and insects, which supports more birds and grazing animals.","good"],
            ["🌊","Floods reshape habitat","Heavier rain floods burrows and ground nests and washes soil and farm chemicals into rivers.","bad"],
            ["🦟","More standing water","Pools and wet ground give mosquitoes and water-borne diseases of wildlife more places to breed.","mix"]],
        down:[["🐸","Wetlands shrink","Ponds and marshes dry out earlier in the year. Frogs, salamanders and waterbirds lose breeding sites first.","bad"],
            ["🌲","Thirsty forests","Drought-stressed trees fall to insects and disease, and dry fuel carries larger wildfires.","bad"],
            ["🐟","Low rivers","Shallow, warm streams hold less oxygen, which strands fish and cuts off migration routes.","bad"]],
        dry:["🌵","The desert edge advances","In dry country a small loss of water tips grassland into bare ground, taking grazing animals and their predators with it.","bad"]},
 wind:{up:[["🌱","Seeds and pollen travel farther","Stronger wind spreads seeds, pollen and spores over longer distances, including those of invasive plants.","mix"],
           ["🐦","Costlier flights","Birds and flying insects burn more energy to feed and migrate against stronger wind.","bad"],
           ["🌊","More mixing in water","Wind stirs lakes and coastal seas, bringing nutrients up to feed plankton.","good"]],
       down:[["🌱","Seeds stay close to home","Calmer air carries seeds and pollen less far, so plants spread and recolonise more slowly.","mix"],
           ["🏞️","Still, layered water","With less mixing, lakes and coastal water settle into layers and the deep water loses oxygen.","bad"]]},
 sun:{up:[["☀️","More light for growth","Extra sunlight drives photosynthesis where water is available, lifting plant and algae growth.","good"],
          ["🍂","Faster drying","Brighter skies dry soil and leaves sooner, adding water stress in dry seasons.","bad"]],
      down:[["🌥️","Less light for plants","Dimmer skies slow photosynthesis, so crops, forests and algae grow less.","bad"],
          ["🪸","Shade for reefs and shallows","Lower light eases heat and bleaching stress on corals and seagrass.","good"]]},
 cloud:{up:[["🌥️","Less light for plants","More cloud dims the light plants and algae grow on.","bad"],
            ["🌡️","Smaller swings between day and night","Cloud keeps days cooler and nights warmer, which eases heat stress but removes the cold nights some seeds need.","mix"]],
        down:[["☀️","More light, more heat","Clearer skies bring more light for growth and more heat and drying at ground level.","mix"],
            ["🐸","Cloud forests dry out","Mosses, orchids and frogs that take their water straight from mist lose it when the cloud lifts.","bad"]]},
 sst:{up:[["🪸","Coral bleaching","Corals under heat stress expel the algae that feed them and turn white. Repeated hot years kill the reef and the fish that shelter in it.","bad"],
          ["🐟","Fish move toward the poles","Fish stocks follow their preferred temperature into cooler water, leaving the seabirds and fishing grounds that relied on them.","bad"],
          ["🫧","Less oxygen and food","Warm surface water mixes less with the deep, which starves plankton of nutrients and lowers oxygen.","bad"]],
      down:[["🌊","Richer, cooler water","Cooler surface water usually means deep, nutrient-rich water is rising, which feeds plankton, fish and seabirds.","good"],
          ["🪸","A break for corals","Lower temperatures cut the heat stress that causes bleaching.","good"]]},
 ice:{down:[["🐻‍❄️","Hunters lose their platform","Polar bears, seals and walrus hunt, rest and raise young on sea ice. Less ice means longer swims and longer fasts.","bad"],
            ["🦐","The food web thins from the bottom","Algae grow on the underside of the ice and feed krill, which feed fish, penguins and whales. Less ice means less of all of them.","bad"],
            ["🐋","Newcomers move in","Open water lets orcas and southern fish species spread into polar seas and compete with the residents.","mix"]],
      up:[["🐻‍❄️","More hunting ground","More ice gives seals, walrus and polar bears a larger platform to rest, breed and hunt.","good"],
            ["🐧","Longer walks to open water","Heavy ice forces penguins and seabirds to travel farther from their colonies to reach food.","mix"]]},
 chl:{up:[["🐟","More food at the base","More plankton feeds more small fish, and so more seabirds and marine mammals.","good"],
          ["☠️","Algal blooms and dead zones","When blooms die and sink, their decay uses up oxygen and leaves water where fish and crabs cannot live. Some blooms are toxic.","bad"]],
      down:[["🐟","Less food at the base","Fewer plankton means less food for small fish, and for the seabirds, tuna and whales that eat them.","bad"],
          ["🌊","Clearer, poorer water","Low-plankton water is clear and blue because little is growing in it.","bad"]]},
 green:{up:[["🌳","More cover and food","Denser vegetation gives wildlife more shelter, nesting sites and food.","good"],
            ["🌾","Green is not always wild","Irrigated crops and plantations read as green from space while holding far fewer species than the natural land they replace.","mix"]],
        down:[["🐒","Habitat loss","Clearing and drying remove the cover animals live in. Habitat loss is the largest single driver of species decline on land.","bad"],
            ["🧩","Fragments instead of forest","What remains is cut into patches too small for large animals, and edges dry out and burn more easily.","bad"],
            ["🏜️","Bare soil","With fewer roots holding it, soil washes and blows away, so vegetation struggles to return.","bad"]]},
 no2:{up:[["🌼","Wildflowers crowded out","Nitrogen from exhaust settles on the land as fertiliser. Fast-growing grasses and nettles take over from wildflowers adapted to poor soil.","bad"],
          ["🍄","Lichens and mosses disappear","Sensitive lichens die back first, which is why they are used as living air-quality gauges.","bad"],
          ["🍃","Ozone damage","Nitrogen dioxide forms ground-level ozone in sunlight, which scars leaves and cuts tree and crop growth.","bad"]],
      down:[["🌼","Room for wildflowers again","Less nitrogen settling on the land lets slow-growing native plants compete again.","good"],
          ["🍄","Lichens return","Sensitive lichens and mosses recolonise tree bark as the air clears.","good"]]},
 haze:{up:[["🌥️","Dimmer light","Smoke, dust and haze cut the sunlight reaching leaves and water, slowing photosynthesis.","bad"],
           ["🐦","Hard on lungs","Fine particles damage the lungs of birds and mammals, as they do in people.","bad"],
           ["🌊","Dust feeds distant life","Desert dust carries iron and phosphorus that fertilise ocean plankton and rainforests far downwind.","good"]],
       down:[["☀️","Clearer light for plants","Cleaner air lets more direct sunlight reach leaves and water.","good"],
           ["🐦","Easier breathing","Fewer fine particles means less lung damage for birds and mammals.","good"]]},
 so2:{up:[["🌧️","Acid rain","Sulfur dioxide turns to acid in clouds. Acid rain strips nutrients from soil and leaves, weakening forests.","bad"],
          ["🐟","Lakes turn acidic","Acid water kills fish eggs, snails and insects, emptying lakes from the bottom of the food web up.","bad"]],
      down:[["🐟","Lakes recover","As acid rain eases, fish, snails and insects return to lakes and streams.","good"],
          ["🌲","Forests regain strength","Soils keep more of the calcium and magnesium trees need.","good"]]}
};
function bioHTML(R){
  if(!R.mk||st.csvName) return ""; const v=st.v, g=BIO_GROUP[v.id]||BIO_GROUP[v.param], B=g&&BIO[g]; if(!B) return "";
  const C=classify(R), none=C.level==="none", up=C.dir==="up", name=v.lname||v.name.toLowerCase(), per=`${fmtSigned(R.mk.sen*10)} ${v.unit} per decade`, where=curArea().f?"this area":"here";
  let list=none?[...(B.up||[]).slice(0,1).map(c=>[...c,"In high years"]),...(B.down||[]).slice(0,1).map(c=>[...c,"In low years"])]:[...(B[up?"up":"down"]||[])];
  const extra=B[st.ptype==="polarOcean"?"polar":st.ptype]; if(extra&&(none||up||g==="water")&&!(g==="water"&&up)) list.push(extra);
  if(!list.length) return "";
  const TAG={bad:"Pressure on wildlife",good:"Helps wildlife",mix:"Winners and losers"};
  const intro=none?`${name[0].toUpperCase()+name.slice(1)} has held steady ${where}, so living things are shaped by the unusual years on either side of the line.`
    :`${name[0].toUpperCase()+name.slice(1)} is ${up?"rising":"falling"} ${where} (${per}). This is what that change does to living things.`;
  return `<section class="sec s-bio"><div class="step-label">Biodiversity effects</div><div class="card"><p class="def" style="margin-top:0">${intro}</p>
    <div class="bios">${list.map(c=>`<div class="bio ${c[3]}"><div class="ico">${c[0]}</div><h5>${c[1]}</h5><span class="tag">${c[4]||TAG[c[3]]}</span><p>${c[2]}</p></div>`).join("")}</div></div></section>`;
}

function renderAnalysis(){
  setAnalysis(true);
  const v=st.v, R=compute(), a=curArea();
  const allYears=[...new Set(st.data.monthly.map(m=>m.year))];
  const yOpts=sel=>allYears.map(y=>`<option ${y===sel?"selected":""}>${y}</option>`).join("");
  const nPts=st.data.points?.length||1;
  let html=`<button class="back">← Choose a different variable</button>
  <section class="sec s-chart"><div class="step-label">How has it changed?</div>
  <div class="card">
    <div class="var-title"><h3>${v.name}</h3><small>${v.unit}${st.csvName?" · "+st.csvName:""}</small></div>
    <p class="def">${v.def}${!st.csvName&&nPts>1?` <b style="color:var(--text-primary)">${v.gio&&!st.data.live?`Average over ${nPts} big cities in ${a.f.properties.name}.`:`Average of ${nPts} points across ${a.f.properties.name}.`}</b>`:""}</p>
    <div class="legend">${st.showMonthly?'<span><i style="border-color:var(--monthly)"></i>Monthly</span>':''}<span><i style="border-color:var(--series-1)"></i>Yearly average</span><span><i class="dash" style="border-color:var(--series-2)"></i>Trend line</span><span><i class="ring"></i>Standout year (click one)</span></div>
    <div id="chart"></div>
    <div class="controls"><span>Years</span><select id="y0">${yOpts(st.y0)}</select><span>to</span><select id="y1">${yOpts(st.y1)}</select>
      <label><input type="checkbox" id="showm" ${st.showMonthly?"checked":""}> Show monthly values</label></div>
    ${eqHTML(R)}
  </div></section>`;
  if(R.tooShort){ html+=`<div class="card"><p class="def" style="margin:0">Pick a range with at least 8 complete years to test for a trend.</p></div>`; body.innerHTML=html; drawChart(R); return; }
  const C=classify(R), mk=R.mk, perDec=mk.sen*10, total=mk.sen*(R.x[R.x.length-1]-R.x[0]);
  MATHCTX={R,C}; setHeadline(C); snapSetSeries(R);
  html+=`
  <section class="sec s-trend"><div class="step-label">What type of trend is it?</div>
  <div class="card">
    <div class="trend"><div class="badge" style="background:color-mix(in srgb, ${C.color} 18%, transparent);color:${C.color}">${C.icon}</div>
      <div><h4>${C.title}</h4><span class="sig" style="color:${C.color};border-color:color-mix(in srgb, ${C.color} 45%, transparent)">${C.sig}</span></div></div>
    <p>${summary(R,C)}</p>
    <div class="stats-row">
      <div class="stat"><small>Rate</small><b>${fmtSigned(perDec)}</b><small class="u">${v.unit} per decade</small></div>
      <div class="stat"><small>Total change</small><b>${fmtSigned(total)}</b><small class="u">${v.unit}, ${R.x[0]}–${R.x[R.x.length-1]}</small></div>
      <div class="stat"><small>p-value</small><b>${fmtP(mk.p)}</b><small class="u">Mann-Kendall</small></div>
    </div>
    <button class="primary-btn" id="mathbtn">Show the statistical analysis</button>
  </div></section>
  ${mlHTML(R)}
  <div class="src s-src">${st.csvName?`Data: your file <b>${st.csvName}</b>.`:v.gio?gioSrc(v):`Data: <a href="https://power.larc.nasa.gov/" target="_blank" rel="noopener">NASA POWER</a> · ${v.src}${nPts>1?` · average of ${nPts} grid points`:` · grid cell at ${fmtLat(st.lat)}, ${fmtLon(st.lon)}`}. <a href="${st.data.url.replace("format=JSON","format=CSV")}" target="_blank" rel="noopener">Download ${nPts>1?"one point's":"this"} data (CSV)</a>`}</div>`;
  body.innerHTML=html; drawChart(R); trendToHead(); mlAfter(R);
}
function summary(R,C){
  const v=st.v, perDec=Math.abs(R.mk.sen*10), y0=R.x[0], y1=R.x[R.x.length-1], w=whereText();
  if(C.level==="none") return `${w}, yearly ${v.lname||v.name.toLowerCase()} from ${y0} to ${y1} wobbles up and down, but there's no steady direction strong enough to rule out chance. The best-fit line changes by only ${fmt(perDec)} ${v.unit} per decade. A random series with no real trend would look at least this “trendy” ${chanceText(R.mk.p)}. A longer record might reveal a trend.`;
  return `${w}, it has been getting ${C.dir==="up"?v.upW:v.downW}: ${v.lname||v.name.toLowerCase()} is changing by about <b>${fmtSigned(R.mk.sen*10)} ${v.unit} per decade</b> since ${y0}.`;
}
document.addEventListener("click",e=>{
  if(e.target.classList.contains("back")) renderVarList();
  if(e.target.id==="mathbtn"){ openMath(); }
  if(e.target.id==="toggle-table"){ const t=document.getElementById("datatable"); t.style.display=t.style.display==="none"?"":"none"; }
});
document.addEventListener("change",e=>{
  if(e.target.id==="y0"||e.target.id==="y1"){ let a=+document.getElementById("y0").value, b=+document.getElementById("y1").value; if(a>b)[a,b]=[b,a]; st.y0=a; st.y1=b; renderAnalysis(); }
  if(e.target.id==="showm"){ st.showMonthly=e.target.checked; renderAnalysis(); }
  if(e.target.classList.contains("csv-in")&&e.target.files[0]) onCSV(e.target.files[0]);
});

function mathHTML(R,C){
  const v=st.v, o=R.ols, mk=R.mk, u=v.unit, n=R.annual.length, a=curArea(), nPts=st.data.points?.length||1;
  const firstYrs=R.annual.slice(0,3).map(d=>`${d.year}: ${fmt(d.value)}`).join(",  ");
  return `
  <h5><span>1</span>Prepare the data</h5>
  ${!st.csvName&&nPts>1?(v.gio&&!st.data.live?`<p>For a whole region we take the satellite grid cell over each of its ${nPts} cities above 300,000 people (white dots on the globe) and average them month by month.</p>`:`<p>For a whole region we fetch ${nPts} grid points spread across ${a.f.properties.name} (white dots on the globe) and average them month by month, so one spot can't dominate.</p>`):""}
  <p>We start with ${R.mon.length} monthly values. Seasons swing up and down every year, which would hide a slow trend, so we ${R.gap&&R.gap.gaps?"boil each year down to":"average each year's 12 months into"} one <b>yearly mean</b>. That leaves <b>n = ${n}</b> years${R.dropped.length?` (incomplete years skipped: ${R.dropped.join(", ")})`:""}.</p>
  ${R.gap&&R.gap.gaps?`<p>A satellite can't measure through thick cloud, and this instrument needs daylight, so some months are missing. To keep a missing winter or summer month from skewing a year, each month is first compared with that calendar month's long-term average; the year's mean is the overall average plus that year's typical difference. A year counts only if at least ${R.gap.need} of the ${R.gap.seen} measurable months have data.</p>
  <div class="eq">ȳ(year) = overall mean
        + average of (month − that month's usual value)
e.g. ${firstYrs} …</div>`:`<div class="eq">ȳ(year) = (Jan + Feb + … + Dec) / 12
e.g. ${firstYrs} …</div>`}
  <h5><span>2</span>Fit a straight line (least squares)</h5>
  <p>Find the line <i>y = a + b·year</i> that makes the squared distances from the points as small as possible.</p>
  <div class="eq">b = Σ(x−x̄)(y−ȳ) / Σ(x−x̄)²
  = ${fmt(o.sxy,4)} / ${fmt(o.sxx,1)}
  = ${fmt(o.b,5)} ${u} per year</div>
  <table><tr><td>Slope × 10 (per decade)</td><td>${fmtSigned(o.b*10)} ${u}</td></tr>
    <tr><td>Standard error of slope</td><td>${fmt(o.se,5)}</td></tr>
    <tr><td>R² (share of year-to-year variation explained)</td><td>${o.r2.toFixed(3)}</td></tr></table>
  <h5><span>3</span>t-test on the slope</h5>
  <p>Is the slope really different from zero, or could random wiggles produce it? Divide the slope by its uncertainty:</p>
  <div class="eq">t = b / SE(b) = ${fmt(o.b,5)} / ${fmt(o.se,5)} = ${o.t.toFixed(2)}
degrees of freedom = n − 2 = ${o.df}
two-sided p ${pEq(o.p)}</div>
  <p><b>95% confidence interval</b> for the slope: b ± t<sub>0.975,${o.df}</sub> × SE = ${fmt(o.b*10)} ± ${o.tc.toFixed(3)} × ${fmt(o.se*10,4)} → <b>[${fmt(o.lo*10)}, ${fmt(o.hi*10)}] ${u} per decade</b>. ${o.lo*o.hi>0?"The interval does not include zero, which agrees with a real trend.":"The interval includes zero, so “no change” can't be ruled out."}</p>
  <h5><span>4</span>Mann-Kendall test (no straight-line assumption)</h5>
  <p>Compare every pair of years. Count +1 if the later year is higher, −1 if lower. With n = ${n} there are ${mk.N} pairs.</p>
  <div class="eq">S = Σ sign(yⱼ − yᵢ) = ${mk.s}
Var(S) = [n(n−1)(2n+5)${mk.tieSum?" − ties":""}] / 18 = ${fmt(mk.varS,1)}
Z = (S ${mk.s>0?"− 1":mk.s<0?"+ 1":""}) / √Var(S) = ${mk.z.toFixed(3)}
p = 2 × (1 − Φ(|Z|)) ${pEq(mk.p)}
Kendall's τ = S / (n(n−1)/2) = ${mk.tau.toFixed(3)}</div>
  <p>Mann-Kendall is the standard trend test in climate science because it only cares whether values go up or down, so a few extreme years can't fool it.</p>
  <h5><span>5</span>Sen's slope (how much per year)</h5>
  <p>Take the slope between every pair of years — ${mk.N} slopes — and use the <b>median</b>. This is the rate shown above and the dashed trend line.</p>
  <div class="eq">Sen's slope = median[(yⱼ − yᵢ)/(xⱼ − xᵢ)]
  = ${fmt(mk.sen,5)} ${u}/yr  =  ${fmtSigned(mk.sen*10)} ${u}/decade
95% CI (ranks ${mk.M1} and ${mk.M2} of ${mk.N}): [${fmt(mk.senLo*10)}, ${fmt(mk.senHi*10)}] ${u}/decade</div>
  <h5><span>6</span>Verdict</h5>
  <table><tr><td>Linear regression t-test</td><td>p ${pEq(o.p)}</td></tr>
    <tr><td>Mann-Kendall test</td><td>p ${pEq(mk.p)}</td></tr>
    <tr><td>Significance level used</td><td>α = 0.05</td></tr>
    <tr><td>Result</td><td style="color:${C.color}">${C.title}</td></tr></table>
  <p>A <b>p-value</b> is the chance of seeing a trend at least this strong if the real trend were zero. Below 0.05 (1 in 20), scientists call it <b>“statistically significant.”</b> Significant doesn't automatically mean large or important — and not significant doesn't prove nothing is changing; a longer record often helps.</p>
  ${Math.abs(R.r1)>0.3?`<div class="note"><b>Heads-up:</b> neighboring years are correlated (lag-1 autocorrelation of residuals = ${R.r1.toFixed(2)}). When one year predicts the next, these tests can overstate significance. Treat a p-value near 0.05 with caution.</div>`:`<p style="font-size:12px;color:var(--text-muted)">Lag-1 autocorrelation of residuals = ${R.r1.toFixed(2)} (small, so the tests' independence assumption is reasonable).</p>`}
  ${st.csvName?"":v.about?`<div class="note info"><b>About this data:</b> ${nPts>1?`an average of ${nPts} grid cells, each`:"one grid cell"} ${v.about}.</div>`:v.gio?`<div class="note info"><b>About this data:</b> ${nPts>1?`an average of ${nPts} satellite grid cells, each`:"one satellite grid cell"} about ${v.cellKm} km across — wider than most cities, so it mixes city and surroundings. OMI has measured from orbit once a day since late 2004. The satellite reports daily; each monthly value is the average of the days with a clear view (at least 3). Since 2007 part of the instrument's view has been blocked, so later years have fewer clear days and are a little noisier.</div>`:`<div class="note info"><b>About this data:</b> ${nPts>1?`an average of ${nPts} model grid cells (about 50 km each) spread across ${a.f.properties.name}`:"one model grid cell, about 50 km across"}. MERRA-2 is a reanalysis: a weather model that blends satellite and ground observations into a consistent record.</div>`}
  <p style="margin-top:12px"><button class="link-btn" id="toggle-table">Show / hide the yearly values</button></p>
  <table id="datatable" style="display:none">${R.annual.map(d=>`<tr><td>${d.year}</td><td>${fmt(d.value)} ${u}</td></tr>`).join("")}</table>`;
}

function drawChart(R){
  const el=document.getElementById("chart"); el.innerHTML="";
  const w=el.clientWidth||380, h=document.body.classList.contains("analysis")?300:240, m={t:22,r:14,b:28,l:50};
  const sv=d3.select(el).append("svg").attr("viewBox",`0 0 ${w} ${h}`).attr("height",h);
  const mon=R.mon, ann=R.annual, show=st.showMonthly;
  const xs=d3.scaleLinear().domain([st.y0,st.y1+1]).range([m.l,w-m.r]);
  const vals=show?mon.map(d=>d.value):ann.map(d=>d.value);
  let [lo,hi]=d3.extent(vals); const pad=(hi-lo)*0.08||1; lo-=pad; hi+=pad;
  const ys=d3.scaleLinear().domain([lo,hi]).nice().range([h-m.b,m.t]);
  sv.append("g").attr("class","grid").attr("transform",`translate(${m.l},0)`).call(d3.axisLeft(ys).ticks(5).tickSize(-(w-m.l-m.r)).tickFormat(""));
  sv.append("g").attr("class","axis").attr("transform",`translate(0,${h-m.b})`).call(d3.axisBottom(xs).ticks(Math.min(8,Math.floor(w/60))).tickFormat(d3.format("d")).tickSizeOuter(0));
  sv.append("g").attr("class","axis").attr("transform",`translate(${m.l},0)`).call(d3.axisLeft(ys).ticks(5).tickSizeOuter(0)).call(g=>g.select(".domain").remove());
  if(show) sv.append("path").datum(mon).attr("fill","none").attr("stroke","var(--monthly)").attr("stroke-width",1).attr("stroke-opacity",.7).attr("d",d3.line().x(d=>xs(d.t)).y(d=>ys(d.value)));
  const ax=d=>xs(d.year+0.5);
  sv.append("path").datum(ann).attr("fill","none").attr("stroke","var(--series-1)").attr("stroke-width",2).attr("stroke-linejoin","round").attr("d",d3.line().x(ax).y(d=>ys(d.value)));
  sv.append("g").selectAll("circle").data(ann).join("circle").attr("cx",ax).attr("cy",d=>ys(d.value)).attr("r",3).attr("fill","var(--series-1)").attr("stroke","var(--surface-1)").attr("stroke-width",1.5);
  if(R.mk){ const f=x=>R.mk.senInt+R.mk.sen*x, x0=ann[0].year, x1=ann[ann.length-1].year;
    sv.append("line").attr("x1",xs(x0+0.5)).attr("x2",xs(x1+0.5)).attr("y1",ys(f(x0))).attr("y2",ys(f(x1))).attr("stroke","var(--series-2)").attr("stroke-width",2).attr("stroke-dasharray","6 4"); }
  if(!show) annotateChart(sv,xs,ys,R);
  const tt=d3.select(el).append("div").attr("class","tt");
  const cross=sv.append("line").attr("y1",m.t).attr("y2",h-m.b).attr("stroke","var(--text-muted)").attr("stroke-opacity",.5).style("display","none");
  const hl=sv.append("circle").attr("r",5).attr("fill","var(--series-1)").attr("stroke","#fff").attr("stroke-width",2).style("display","none");
  sv.append("rect").attr("x",m.l).attr("y",m.t).attr("width",w-m.l-m.r).attr("height",h-m.t-m.b).attr("fill","transparent")
    .on("mousemove touchmove",ev=>{ const [px]=d3.pointer(ev); const yr=xs.invert(px)-0.5;
      const d=ann.reduce((a,b)=>Math.abs(b.year-yr)<Math.abs(a.year-yr)?b:a);
      const cx=ax(d); cross.attr("x1",cx).attr("x2",cx).style("display",null); hl.attr("cx",cx).attr("cy",ys(d.value)).style("display",null);
      const tr=R.mk?`<br>Trend line: <b>${fmt(R.mk.senInt+R.mk.sen*d.year)}</b>`:"";
      tt.html(`${d.year}<br>Yearly average: <b>${fmt(d.value)} ${st.v.unit}</b>${tr}`).style("opacity",1).style("left",Math.min(cx+12,w-170)+"px").style("top",(ys(d.value)-10)+"px"); })
    .on("mouseleave touchend",()=>{ tt.style("opacity",0); cross.style("display","none"); hl.style("display","none"); });
}

/* =====================================================================
   START
   ===================================================================== */
const exEl=document.getElementById("examples");
exEl.innerHTML=EXAMPLES.map((e,i)=>e.live&&!gioLive()?"":`<button class="chip" data-i="${i}"><b>${e.label}</b> · ${e.sub}</button>`).join("");
exEl.onclick=async ev=>{ const b=ev.target.closest("[data-i]"); if(!b) return; const e=EXAMPLES[+b.dataset.i];
  if(e.city){ const c=CITIES.find(c=>c.name===e.city); selectCity(c); } else selectPoint(e.lat,e.lon,{how:"Example"});
  const wait=()=>new Promise(r=>{ const t=setInterval(()=>{ if(body.querySelector(".var")){ clearInterval(t); r(); } },100); setTimeout(()=>{clearInterval(t);r();},8000); });
  await wait(); chooseVar(VARS[e.v]); };

projection.rotate([20,-15,0]);
layout(); requestAnimationFrame(frame);
initLayers(); initSnap(); if(gioLive()) document.getElementById("layers").classList.add("open");
window.__app={LAY,setLayer,projection,S,st,selectPoint,selectCity,selectRegion,chooseVar,PLACES,localMatches,samplePoints,A1,C50};
