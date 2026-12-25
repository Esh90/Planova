# Islamabad vacant-plot data

Builds `public/data/islamabad`: every vacant plot of the three standard sizes across Islamabad Capital
Territory, the land-use map layer, the city boundary, and tiles of buildings, roads and land that the
server reads instead of asking OpenStreetMap live.

A plot is called vacant when it:

- lies wholly inside Islamabad Capital Territory and inside land mapped as residential (OpenStreetMap);
- faces a street and stands back from it, at the street's mapped or typical width;
- is clear of every building outline from OpenStreetMap, Google Open Buildings and Microsoft's footprints;
- is clear of parks, schools, markets, mosques, graveyards, military land and other non-housing land;
- isn't mostly built-up or tree-covered in ESA WorldCover's 10 m land cover.

That shows open land zoned for homes. It does not show who owns it, whether it is for sale, or whether
the CDA or a society has approved it. The app says so.

## Rebuilding

Raw files go in one new folder and tools in another, both outside the project. Nothing here is a project
dependency, so `package.json` doesn't change.

```bash
RAW=$TEMP/islamabad-raw; TOOLS=$TEMP/islamabad-tools; WORK=$TEMP/islamabad-work
mkdir -p $RAW $TOOLS $WORK
curl -L -o $RAW/pakistan.osm.pbf https://download.geofabrik.de/asia/pakistan-latest.osm.pbf
curl -L -o $RAW/worldcover-N33E072.tif https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N33E072_Map.tif
# Microsoft footprints: the Pakistan rows for quadkeys 123102311, 123102313, 123103200 and 123103202 in
# https://minedbuildings.z5.web.core.windows.net/global-buildings/dataset-links.csv, saved as $RAW/ms-<quadkey>.csv.gz
(cd $TOOLS && npm init -y && npm install osm-pbf-parser-node@1.1.4 geotiff@3.0.5)
```

Then, from the project folder:

```bash
node --import ./scripts/test-hooks.mjs scripts/data/islamabad/extract.ts $RAW $TOOLS $WORK
curl -sL https://storage.googleapis.com/open-buildings-data/v3/polygons_s2_level_4_gzip/38d_buildings.csv.gz | node --import ./scripts/test-hooks.mjs scripts/data/islamabad/extractGoogle.ts $WORK
node --import ./scripts/test-hooks.mjs scripts/data/islamabad/extractCover.ts $RAW $TOOLS $WORK
node --max-old-space-size=12288 --import ./scripts/test-hooks.mjs scripts/data/islamabad/build.ts $WORK
```

Google's file is 1.3 GB and is filtered as it streams, so it never needs to be stored.
