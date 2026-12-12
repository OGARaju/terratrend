# TerraTrend

**See the highs, catch the lows, protect the planet.**

TerraTrend lets anyone click any place on Earth and find out whether its climate or environment is changing, whether the change is statistically significant, what is driving it, where it is heading by 2050, and what it means for wildlife.

Live site: https://earthdetective.aparnaraju710.workers.dev

## What it does

- **Pick a place** on a 3D globe: a city, a state, a country or any point on land or ocean.
- **Pick a measurement**, from about twenty: air temperature, rain, soil moisture, humidity, wind, cloud, sunlight, sea temperature, sea ice, chlorophyll, vegetation greenness (NDVI), nitrogen dioxide, aerosols and sulfur dioxide.
- **See the analysis**: up to 45 years of data fetched live, a best-fit line, the Mann-Kendall trend test and Sen's slope, the rate and total change, and the full statistical working in a pop-up.
- **See the causes**: human and natural drivers, with standout years matched to named hurricanes and typhoons, tornadoes, floods, volcanic eruptions and El Niño.
- **See the future**: a trained model projects the 2026–2050 average with an expected range.
- **See the effect on wildlife**, a 3D satellite snapshot with a year slider, and live global layers for temperature, rain, wind, sea temperature, El Niño and ocean currents.

## How it fits together

```
Visitor's browser (web/)  ──direct──▶  NASA POWER (weather), NASA GIBS (satellite photos)
        │
        └──simple request──▶  Cloudflare Worker relay (relay/worker.js)
                                  ├─ adds the Earthdata token ─▶ NASA Giovanni (NO₂, aerosols, SO₂)
                                  ├────────────────────────────▶ NOAA ERDDAP (sea ice, chlorophyll, globe layers)
                                  └────────────────────────────▶ NASA ORNL DAAC (vegetation, NDVI)

Built before launch (python/, tools/) ──▶ trained models and event records in web/data/
```

The statistics and the trained models run in the visitor's browser. The relay keeps the NASA Earthdata token secret and turns every data source into one simple format.

## Repository layout

```
web/                     the website (open web/index.html)
  index.html
  css/style.css
  js/app.js              all of the app's logic
  js/config.js           the relay address
  js/vendor/             d3 v7.9.0
  data/                  data built into the page (map shapes, trained models, event records, backups)
relay/worker.js          the Cloudflare Worker relay
tools/data-collector.html   helper page that gathers bulk data through the relay
python/
  fetch_training_data.py           downloads NASA POWER records for 411 training points
  train_models.py                  trains and tests the projection model and the storm detector
  add_pacific_storms_and_sea_ice.py  adds Pacific storm tracks and trains the sea-ice projection
  build_event_data.py              converts the tornado, flood and vegetation records
  export_web_data.py               writes the results into web/data/
  data/storms_atlantic.csv         Atlantic storm tracks used to train the storm detector
  output/model.json                the trained models, as used by the site
requirements.txt         Python packages for python/
```

## Run the website locally

Open `web/index.html` in Chrome, or serve the folder:

```
cd web
python -m http.server 8000
```

then visit http://localhost:8000.

## Deploy

**Website.** Upload the contents of the `web` folder to any static host, for example Cloudflare (Workers & Pages → Create → upload your files by drag and drop).

**Relay.**

1. In Cloudflare, create a Worker and paste in `relay/worker.js`.
2. Under Settings → Variables and Secrets, add a **secret** named `EARTHDATA_TOKEN` holding a NASA Earthdata Login token (create one at https://urs.earthdata.nasa.gov/).
3. Optional: add `ALLOWED_ORIGIN` set to your site's address so only your site can use the relay.
4. Put the Worker's address in `web/js/config.js`.

Never put the token in `web/`, in `relay/worker.js` or anywhere else in this repository. Without the relay (`relayUrl: ""`), NASA POWER measurements still work and cities and 20 vegetation sites use the backup records.

## Rebuild the models and data (Python)

```
pip install -r requirements.txt
cd python

# 1. Training data: NASA POWER monthly records at 411 points (about 54 MB)
python fetch_training_data.py data/power

# 2. Train and test the projection model and the storm detector
python train_models.py data/power data/storms_atlantic.csv output/model.json

# 3. Add eastern Pacific hurricanes, western Pacific typhoons and the sea-ice projection.
#    hurdat2-nepac.txt is from NOAA NHC; bst_all.zip is from JMA;
#    etd-collected.json comes from running tools/data-collector.html.
python add_pacific_storms_and_sea_ice.py output/model.json hurdat2-nepac.txt bst_all.zip etd-collected.json

# 4. Event records and the vegetation backup
python build_event_data.py tornadoes 1950-2024_actual_tornadoes.csv output/tornadoes.json
python build_event_data.py floods Global_Flood_Records.gpkg output/floods.json
python build_event_data.py vegetation etd-collected.json output/vegetation.json

# 5. Write everything into the website
python export_web_data.py output/model.json output/tornadoes.json output/floods.json output/vegetation.json ../web/data
```

### The models

| Model | Method | Trained on | Result on places it had never seen |
| --- | --- | --- | --- |
| Projection | Ridge regression | 4,408 examples at 410 places: predict the 2001–2025 average from 1981–2000 | Error 32% smaller than assuming no change |
| Storm detector | Logistic regression | 21,156 months of weather at 86 Atlantic places, labelled with NOAA hurricane tracks | AUC 0.73 |
| Sea-ice projection | Same method as the projection model | 84 polar-ocean points from the data collector | Error 10% smaller than assuming no change |
| Driver model | Multiple regression, fitted live in the browser | The place's own yearly record, El Niño and volcanic haze indices | Splits the year-to-year story into causes |

The learned numbers are stored in `python/output/model.json` and `web/data/model.js`; `web/js/app.js` applies them in the browser.

## Data sources

| Data | Source |
| --- | --- |
| Weather and climate | NASA POWER (MERRA-2), https://power.larc.nasa.gov/ |
| Nitrogen dioxide, aerosols, sulfur dioxide | NASA Giovanni / GES DISC, OMI instrument, https://giovanni.gsfc.nasa.gov/ |
| Vegetation (NDVI) | NASA ORNL DAAC MODIS service (MOD13Q1), https://modis.ornl.gov/ |
| Satellite photos | NASA GIBS, MODIS Terra true colour |
| Sea ice, chlorophyll, sea temperature, globe layers | NOAA CoastWatch ERDDAP (HadISST, MODIS Aqua, OISST, NCEP), https://coastwatch.pfeg.noaa.gov/erddap/ |
| Atlantic and eastern Pacific hurricanes | NOAA National Hurricane Center, HURDAT2 (Atlantic list via the dplyr `storms` dataset) |
| Western Pacific typhoons | Japan Meteorological Agency, RSMC Tokyo best tracks |
| Tornadoes | NOAA Storm Prediction Center |
| Floods | Dartmouth Flood Observatory, Global Flood Records (doi:10.5281/zenodo.19288171) |
| Map shapes and land colours | Natural Earth |
| Charts and globe | d3.js v7.9.0 (ISC licence) |

## Limitations

- The storm detector is weak (AUC 0.73) because monthly averages blur storms that last a few days.
- Long-term cause labels (for example greenhouse-gas warming) come from scientific consensus, not from a calculation at each place.
- Biodiversity effects describe what a change of that kind is known to do; they are not species counts at that place.
- Tornado records cover the United States only; named storms cover the Atlantic and the North Pacific.
- Measurements with records shorter than about 25 years (NO₂, aerosols, SO₂, chlorophyll, NDVI) use a pooled projection model.
