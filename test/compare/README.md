# Comparison with the original

`dump.lin` and `dump.mjs` read a GTFS zip with gtfs-lin and with `@gb-transit/gtfs-loader` and write
what they read as text: `feed.txt` (`loadGTFS`), `normalise.txt` (`normalise`) and `raw.txt` (every
row of every file). Records keyed by id are written in id order. The two sets of files should be
identical.

```sh
npm install @gb-transit/gtfs-loader
mkdir -p out/ts out/lin

node --max-old-space-size=8000 test/compare/dump.mjs gtfs.zip out/ts
LIN_LINKER=system lin build test/compare/dump.lin -o dump && ./dump gtfs.zip out/lin

for name in feed normalise raw; do cmp out/ts/$name.txt out/lin/$name.txt; done
```

`time.lin` and `time.mjs` time `loadGTFS` and `normalise` alone:

```sh
node test/compare/time.mjs gtfs.zip
LIN_LINKER=system lin build test/compare/time.lin -o time && ./time gtfs.zip
```

`GTFS_LOADER` names the module the `.mjs` scripts import, where the package is installed elsewhere.
`LIN_LINKER=system` is needed for the program to see its arguments.
