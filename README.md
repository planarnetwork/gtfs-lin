# gtfs-lin

The GTFS feed types and loader for [Lin](https://github.com/Lin-Language/Lin), a port of
[`@gb-transit/gtfs-loader`](https://github.com/planarnetwork/gb-transit/tree/master/libs/gtfs-loader).

## Install

Add the dependency to `lin-package.json`, copy [`scripts/packages.sh`](scripts/packages.sh) into the
project and run `scripts/packages.sh install`.

```json
{
  "name": "my-planner",
  "version": "0.1.0",
  "files": ["src"],
  "dependencies": {
    "gtfs-lin": { "repo": "planarnetwork/gtfs-lin", "version": "0.1.0", "sha256": "<of gtfs-lin.tar.gz>" }
  }
}
```

```lin
import { GTFSFeed, Trip, normalise } from "../lin_modules/gtfs-lin/src/index"
```

## Modules

| Module | Holds |
|---|---|
| `src/gtfs` | the feed types |
| `src/gtfs-loader` | `GTFSFeed`, `FeedInfo` |
| `src/service` | `Service`, `LinkedService`, `ServiceCalendar`, `runsOn`, `dayEarlier` |
| `src/date-util` | `getDateNumber`, `daysBetween`, `addDays`, `getDayOfWeek` |
| `src/time-parser` | `getTime` |
| `src/transfer-mode` | `transferModes` |
| `src/linked-trips` | `linkTrips`, `linkShapes`, `coupledTripIds` |
| `src/normalise` | `normalise`, `isCall`, `TimetableInput` |
| `src/index` | all of the above |

## License

GPL-3.0. Copyright 2017 Linus Norton.
