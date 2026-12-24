import { setWorkerUrl } from "maplibre-gl";

/** MapLibre draws in a worker file that must be bundled with the app. */
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());
