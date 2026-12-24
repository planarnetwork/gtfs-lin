// Times loadGTFS and normalise of the original over a feed.
//
//   node test/compare/time.mjs <gtfs.zip>

import { createReadStream } from "node:fs";

const { loadGTFS, normalise } = await import(process.env.GTFS_LOADER ?? "@gb-transit/gtfs-loader");

let start = performance.now();
const feed = await loadGTFS(createReadStream(process.argv[2]));
console.log(`load ${Math.round(performance.now() - start)} ms, ${feed.trips.length} trips`);

start = performance.now();
const input = normalise(feed);
console.log(`normalise ${Math.round(performance.now() - start)} ms, ${input.trips.length} trips`);
