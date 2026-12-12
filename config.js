/* TerraTrend settings.
   relayUrl: address of your Cloudflare Worker relay (see relay/worker.js and the README).
   Leave it empty ("") to run without the relay: NASA POWER weather still works, and cities and 20 vegetation
   sites fall back to the backup records in data/. */
window.TERRATREND_CONFIG = {
  relayUrl: "https://earthdata.aparnaraju710.workers.dev"
};
