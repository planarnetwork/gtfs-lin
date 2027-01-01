# gtfs-lin

Read a GTFS feed in [Lin](https://github.com/Lin-Language/Lin), as rows or as a timetable. A port of
[`@gb-transit/gtfs-loader`](https://github.com/planarnetwork/gb-transit/tree/master/libs/gtfs-loader).

It reads any GTFS zip from a path, a stream of bytes or bytes already held. The GB rail feed of
17 December 2026 (192 MB unpacked, 242,529 trips, 2.5 million stop times) loads in about two seconds.

## Install

Needs Lin 2.1.0 or later.

Add the dependency to `lin-package.json`, copy [`scripts/packages.sh`](scripts/packages.sh) into the
project and run `scripts/packages.sh install`.

```json
{
  "name": "my-planner",
  "version": "0.1.0",
  "files": ["src"],
  "dependencies": {
    "gtfs-lin": { "repo": "planarnetwork/gtfs-lin", "version": "0.5.0", "sha256": "<of gtfs-lin.tar.gz>" }
  }
}
```

## Two ways to read

```lin
import { loadGTFS } from "../lin_modules/gtfs-lin/src/gtfs-loader"
import { normalise } from "../lin_modules/gtfs-lin/src/normalise"
import { readFeed, readFeedRows, FeedHandlers } from "../lin_modules/gtfs-lin/src/read-feed"
import { RawRow } from "../lin_modules/gtfs-lin/src/feed-file"

// What a journey planner plans over: times as seconds, calls grouped by trip, couplings noted.
// Lossy on purpose.
val feed = loadGTFS("gtfs.zip")          // GTFSFeed | Error

// The rows as they were written: every file, every column, values as the file held them.
val rows = readFeedRows("gtfs.zip")      // { String: RawRow[] } | Error

// Or a row at a time, inflating only the files that have a handler
val handlers: FeedHandlers = { "stops.txt": (stop: RawRow): Null => index(stop) }
readFeed("gtfs.zip", handlers)
```

## Usage

```lin
val show = (path: String): Null =>
  val feed = loadGTFS(path)
  match feed
    is Error => print(feed["message"])
    else =>
      // stops resolved to stations, unboardable trips dropped, couplings turned into through trips
      val timetable = normalise(feed)
      match timetable
        is Error => print(timetable["message"])
        else => print("${length(timetable["trips"])} trips")
```

`shapes` is empty for a feed with no `shapes.txt`, and `shapeId` is null on a trip that names none.
Pass `onProgress` in the options to follow a long load. `readZip`, the CSV parser, `entityTypeOf` and
the `FeedBuilder` are exported too, for reading a feed some other way.

## Modules

Import the module that declares what you need. `src/index` re-exports everything, but a call through
a re-export is an indirect call that is not inlined, which matters in a loop.

| Module | Holds |
|---|---|
| `src/gtfs` | the feed types, `NO_END_TIME` |
| `src/gtfs-loader` | `loadGTFS`, `GTFSFeed`, `FeedInfo` |
| `src/progress` | `LoadOptions`, `LoadProgress` |
| `src/read-feed` | `readFeed`, `readFeedRows` |
| `src/feed-file` | `FeedFileName`, `RawRow`, `FEED_FILES`, `READ_COLUMNS`, `feedFileOf` |
| `src/feed-builder` | `newFeedBuilder`, `add`, `addFields`, `build` |
| `src/entity-type` | `EntityType`, `COLUMNS`, `entityTypeOf` |
| `src/csv-parser` | `newCSVParser`, `newFieldParser`, `write`, `end` |
| `src/zip-reader` | `readZip`, `ZipEntry` |
| `src/source` | `GTFSSource`, `toBytes`, `sizeOf` |
| `src/service` | `Service`, `LinkedService`, `ServiceCalendar`, `newService`, `runsOn`, `dayEarlier`, `isDated`, `isTransferOpen` |
| `src/transfer-hours` | `hoursOn`, `hoursOf`, `setOffTime`, `latestSetOffTime`, `hasHours`, `TransferHours`, `NEVER` |
| `src/date-util` | `getDateNumber`, `daysBetween`, `addDays`, `getDayOfWeek` |
| `src/time-parser` | `getTime` |
| `src/transfer-mode` | `transferModes` |
| `src/linked-trips` | `linkTrips`, `linkShapes`, `coupledTripIds` |
| `src/normalise` | `normalise`, `isCall`, `TimetableInput` |

## Transfers with dates

A footpath in `transfers.txt` may be limited by `start_date`, `end_date` and `monday` to `sunday`
columns. They are read into `startDate`, `endDate` and `days` of its `Transfer`, each null where the
row gives none; dates are written `YYYYMMDD` or `YYYY-MM-DD`, and where a row gives some of the seven
days an empty one is closed. There may be several rows between two stops, each with its own dates,
days and hours. A journey planner asks `isTransferOpen`:

```lin
import { isTransferOpen } from "../lin_modules/gtfs-lin/src/service"
import { getDayOfWeek } from "../lin_modules/gtfs-lin/src/date-util"

val open = transfers.filter(transfer => isTransferOpen(transfer, 20270116, getDayOfWeek(20270116)))
```

Of the footpaths open on the date searched, `hoursOn` gives the hours and `setOffTime` when a
passenger ready at a time sets off. A passenger there while it is closed waits for it to next open,
that day or the next. The hours repeat daily, so 24:10 is read as 00:10. After midnight the footpath
must be open on the next date too, and is otherwise shut from 24:00, and past 48:00 every footpath
is. One open by 00:01 until 23:58 or later has no hours.

## Differences from the original

- Errors are returned (`T | Error`) rather than thrown.
- A source is collected into memory and read from the zip's central directory, rather than parsed as
  it arrives.
- `raw: true` is `readFeedRows`.
- There is no `loadGTFSFromUrl`, as `std/http` gives a response body as text only. The `Blob`,
  `Response` and `ArrayBuffer` sources, and the CommonJS and ESM builds, have no counterpart.
- The zip reader and CSV parser are this package's own: `std` has no zip support, and `std/csv`
  takes about twice as long over a national `stop_times.txt`.
- One record, `ServiceCalendar`, stands for `Service` and `LinkedService`, so calendars can be
  `frozen` and shared between threads.
- Times, durations and dates are `Int32`.

## Two feeds it will refuse

A blank `arrival_time` or `departure_time` is valid GTFS, but as in the original a feed containing
one fails to load. `normalise` returns an error for two stations sharing a `stop_code`, which is the
identifier journeys are planned between.

## Comparison with the original

[`test/compare`](test/compare) writes a feed as read by each as canonical text. Over the GB rail feed
all three are byte for byte the same:

| Dump | Lines | Holds |
|---|---|---|
| `loadGTFS` | 272,383 | 9,113 stops, 242,529 trips with their stop times and calendars, transfers, links, interchange, routes, agencies, areas, shapes, feed info |
| `normalise` | 260,284 | 245,641 trips, transfers, interchange, stations |
| raw rows | 2,990,833 | every row of every file |

Best of seven runs of `test/compare/time.lin` and `time.mjs`, Lin 2.0.3 against
`@gb-transit/gtfs-loader` on Node 26.15.1, on an AMD Threadripper 9980X running Linux 7.0. The load
average was between 77 and 94, so these are provisional.

| | original | gtfs-lin |
|---|---|---|
| `loadGTFS` | 4.47 s | 1.88 s |
| `normalise` | 0.32 s | 0.21 s |
| peak memory, both | 567-608 MB | 334-344 MB |

## License

GPL-3.0. Copyright 2017 Linus Norton.
