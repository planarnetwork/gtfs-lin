// Writes a feed read by the original loader as canonical text, in the form dump.lin writes it.
//
//   node test/compare/dump.mjs <gtfs.zip> <output directory>
//
// GTFS_LOADER names the module to import where @gb-transit/gtfs-loader is not installed here.

import { createReadStream, createWriteStream } from "node:fs";

const { loadGTFS, normalise, FEED_FILES, READ_COLUMNS } =
  await import(process.env.GTFS_LOADER ?? "@gb-transit/gtfs-loader");

const [zip, directory] = process.argv.slice(2);

const text = value => value ?? "~";
const flag = value => value ? "1" : "0";
const inOrder = ids => ids.sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)));

const pattern = s => {
  const week = [0, 1, 2, 3, 4, 5, 6].map(day => flag(s.days[day])).join("");
  const dates = Object.keys(s.dates).map(Number).sort((a, b) => a - b)
    .map(date => `${date}=${flag(s.dates[date])}`).join(",");

  return `${s.startDate}-${s.endDate}:${week}:${dates}`;
};

const calendar = service => service.from
  ? `${calendar(service.from)}&${calendar(service.to)}`
  : pattern(service);

const call = s => `${s.stop},${s.arrivalTime},${s.departureTime},${flag(s.pickUp)}${flag(s.dropOff)}`;
const calls = stopTimes => stopTimes.map(call).join(";");

const trip = (t, stopTimes) => `trip|${t.tripId}|${t.serviceId}|${text(t.routeId)}|${text(t.shortName)}|`
  + `${text(t.headsign)}|${text(t.shapeId)}|${calendar(t.service)}|${calls(stopTimes)}`;

const transfer = t => `transfer|${t.origin}|${t.destination}|${t.duration}|${t.startTime}|`
  + `${t.endTime === Number.MAX_SAFE_INTEGER ? "-" : t.endTime}|${text(t.mode)}`;

async function write(name, produce) {
  const out = createWriteStream(`${directory}/${name}`);

  for (const line of produce()) {
    if (!out.write(line + "\n")) {
      await new Promise(resolve => out.once("drain", resolve));
    }
  }

  await new Promise(resolve => out.end(resolve));
}

function* feedLines(feed) {
  for (const id of inOrder(Object.keys(feed.stops))) {
    const s = feed.stops[id];

    yield `stop|${s.id}|${text(s.code)}|${text(s.name)}|${text(s.description)}|${s.latitude}|${s.longitude}|`
      + `${text(s.timezone)}|${s.locationType}|${text(s.parentStation)}|${text(s.platformCode)}`;
  }
  for (const t of feed.trips) {
    yield trip(t, t.stopTimes);
  }
  for (const origin of Object.keys(feed.transfers)) {
    for (const t of feed.transfers[origin]) {
      yield transfer(t);
    }
  }
  for (const link of feed.links) {
    yield `link|${link.fromTripId}|${link.toTripId}|${text(link.fromStop)}|${text(link.toStop)}`;
  }
  for (const id of Object.keys(feed.interchange)) {
    yield `interchange|${id}|${feed.interchange[id]}`;
  }
  for (const id of inOrder(Object.keys(feed.routes))) {
    const r = feed.routes[id];

    yield `route|${r.id}|${text(r.agencyId)}|${text(r.shortName)}|${text(r.longName)}|${r.type}|${text(r.color)}|`
      + `${text(r.textColor)}|${text(r.url)}|${text(r.description)}`;
  }
  for (const id of inOrder(Object.keys(feed.agencies))) {
    const a = feed.agencies[id];

    yield `agency|${a.id}|${text(a.name)}|${text(a.url)}|${text(a.timezone)}|${text(a.lang)}|${text(a.phone)}|`
      + `${text(a.fareUrl)}`;
  }
  for (const id of inOrder(Object.keys(feed.areas))) {
    const a = feed.areas[id];

    yield `area|${a.id}|${text(a.name)}|${a.stops.join(",")}`;
  }
  for (const id of inOrder(Object.keys(feed.shapes))) {
    yield `shape|${id}|${feed.shapes[id].map(p => `${p.latitude},${p.longitude}`).join(";")}`;
  }
  if (feed.feedInfo) {
    const info = feed.feedInfo;

    yield `feedInfo|${info.startDate ?? "null"}|${info.endDate ?? "null"}|${text(info.version)}`;
  }
}

function* normalisedLines(feed) {
  const input = normalise(feed);

  for (let i = 0; i < input.trips.length; i++) {
    yield trip(input.trips[i], input.calls[i]);
  }
  for (const t of input.transfers) {
    yield transfer(t);
  }
  for (const id of Object.keys(input.interchange)) {
    yield `interchange|${id}|${input.interchange[id]}`;
  }
  for (const id of inOrder([...input.stations.keys()])) {
    yield `station|${id}|${input.stations.get(id)}`;
  }
}

function* rawLines(rows) {
  for (const file of FEED_FILES) {
    for (const row of rows[file]) {
      const fields = READ_COLUMNS[file]
        .filter(column => row[column] !== undefined)
        .map(column => `${column}=${row[column]}`)
        .join("|");

      yield `${file}|${fields}`;
    }
  }
}

const feed = await loadGTFS(createReadStream(zip));

await write("feed.txt", () => feedLines(feed));
await write("normalise.txt", () => normalisedLines(feed));

const rows = await loadGTFS(createReadStream(zip), { raw: true });

await write("raw.txt", () => rawLines(rows));
