"use client";

import { type GeoJSONSource, Map as MapLibreMap, type MapOptions, Marker, type StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "@/features/map/worker";
import { useEffect, useRef, useState } from "react";
import { basemapStyle, ESRI_CREDIT, hasSatellite, STREET_MAP } from "@/features/map/basemap";
import type { LngLat } from "@/features/map/geo";
import { token } from "@/features/map/plotLayers";
import { type GroundDrawing, NOTHING } from "./drawing";

export interface Camera { center: LngLat; zoom: number; pitch: number; bearing: number; /** Where the words are, so the subject sits on the other side. */ words: "left" | "right" | "bottom"; /** Up close the photograph steps back behind the drawing. */ close?: boolean }

interface StreetMapProps { camera: Camera; drawing: GroundDrawing; onReady: () => void }

const SOURCES = ["plot", "walls", "rooms", "car", "lines"] as const;
/** Satellite pictures of this street stop at this zoom level. */
const SHARPEST_PICTURE = 19;
const FLY_MS = 2600;
const DRIFT_MS = 60_000;
const DRIFT_DEGREES = 24;
const WIDE = 1024;
/** On small screens the plan must fit above the words. */
const SMALL_SCREEN_ZOOM_OUT = 0.65;

/** The photograph alone, without the roads and names drawn on top of it. */
function photographOnly(style: StyleSpecification): StyleSpecification {
  const sources = Object.entries(style.sources).filter(([, { type }]) => type === "raster")
    .map(([id, source]) => [id, { ...source, maxzoom: SHARPEST_PICTURE }]);
  return { ...style, sources: Object.fromEntries(sources), layers: style.layers.filter(({ type }) => type === "raster" || type === "background") };
}

function dimPhotograph(map: MapLibreMap, close: boolean) {
  for (const { id, type } of map.getStyle().layers) {
    if (type !== "raster") continue;
    map.setPaintProperty(id, "raster-brightness-max", close ? 0.42 : 1);
    map.setPaintProperty(id, "raster-saturation", close ? -0.55 : 0);
  }
}

/** Darkens only the side with words. It sits under the labels and the map credit, so both stay clear. */
const SHADE: Record<Camera["words"], string> = {
  bottom: "bg-linear-to-t from-navy-900/85 via-navy-900/30 to-navy-900/40",
  left: "bg-linear-to-t from-navy-900 via-navy-900/70 to-transparent lg:bg-linear-to-r lg:from-navy-900/90 lg:via-navy-900/45",
  right: "bg-linear-to-t from-navy-900 via-navy-900/70 to-transparent lg:bg-linear-to-l lg:from-navy-900/90 lg:via-navy-900/45",
};

function addShades(map: MapLibreMap): Record<string, HTMLElement> {
  const shades = Object.entries(SHADE).map(([side, look]) => {
    const shade = document.createElement("div");
    shade.className = `absolute inset-0 pointer-events-none opacity-0 transition-opacity duration-1000 ${look}`;
    // The canvas container has no height of its own.
    shade.style.height = "100lvh";
    map.getCanvas().after(shade);
    return [side, shade] as const;
  });
  return Object.fromEntries(shades);
}

const CREDIT = "font-[inherit]! [&_.maplibregl-ctrl-attrib]:bg-navy-900/60! [&_.maplibregl-ctrl-attrib]:text-navy-100! [&_.maplibregl-ctrl-attrib_a]:text-navy-100! [&_.maplibregl-ctrl-attrib]:text-[10px]!";

function addGroundLayers(map: MapLibreMap) {
  for (const id of SOURCES) map.addSource(id, { type: "geojson", data: NOTHING[id] });
  const tone = ["match", ["get", "tone"], "problem", token("problem"), "fixed", token("fixed"), token("navy-100")] as never;
  map.addLayer({ id: "plot", type: "fill", source: "plot", paint: { "fill-color": token("navy-900"), "fill-opacity": ["interpolate", ["linear"], ["zoom"], 19, 0.25, 20.5, 0.8] } });
  map.addLayer({ id: "plot-edge", type: "line", source: "plot", paint: { "line-color": "white", "line-width": 3 } });
  map.addLayer({ id: "rooms", type: "fill", source: "rooms", paint: { "fill-color": tone, "fill-opacity": 0.55 } });
  map.addLayer({ id: "walls", type: "fill", source: "walls", paint: { "fill-color": "white", "fill-opacity": ["case", ["get", "window"], 0.45, 1] } });
  map.addLayer({ id: "car", type: "fill", source: "car", paint: { "fill-color": "white", "fill-opacity": 0.28 } });
  map.addLayer({ id: "car-edge", type: "line", source: "car", paint: { "line-color": "white", "line-width": 2.5 } });
  map.addLayer({ id: "lines-edge", type: "line", source: "lines", filter: ["!=", ["get", "tone"], "quiet"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "white", "line-width": 7 } });
  map.addLayer({ id: "lines", type: "line", source: "lines", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": tone, "line-width": ["case", ["==", ["get", "tone"], "quiet"], 1, 4] } });
}

function paddingFor(words: Camera["words"], { clientWidth, clientHeight }: HTMLElement) {
  if (words === "bottom") return { top: 0, right: 0, left: 0, bottom: 0 };
  if (clientWidth < WIDE) return { top: 60, right: 0, left: 0, bottom: clientHeight * 0.48 };
  const side = clientWidth * 0.42;
  return { top: 0, bottom: 0, left: words === "left" ? side : 0, right: words === "right" ? side : 0 };
}

/** Without 3D graphics support there is no map, and the page keeps its plain dark background. */
function createMap(options: MapOptions): MapLibreMap | null {
  try {
    return new MapLibreMap(options);
  } catch (error) {
    console.warn("This browser can't draw the background map", error);
    return null;
  }
}

/** The page background: a real street from above. It can't be dragged, so it never traps scrolling. */
export function StreetMap({ camera, drawing, onReady }: StreetMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const first = useRef(camera);
  const shades = useRef<Record<string, HTMLElement>>({});

  useEffect(() => {
    if (!container.current) return;
    const { center, zoom, pitch, bearing } = first.current;
    const instance = createMap({
      container: container.current, center, zoom, pitch, bearing, interactive: false, maxPitch: 70, fadeDuration: 0,
      attributionControl: { compact: false, customAttribution: hasSatellite ? ESRI_CREDIT : undefined },
    });
    if (!instance) return;
    instance.setStyle(basemapStyle(), { transformStyle: (_, next) => photographOnly(next) });
    let started = false;
    instance.once("style.load", () => {
      started = true;
      addGroundLayers(instance);
      shades.current = addShades(instance);
      setMap(instance);
    });
    instance.on("error", ({ error }) => {
      if (started) return console.warn("Part of the background map didn't load", error.message);
      started = true;
      instance.setStyle(STREET_MAP);
    });
    return () => { setMap(null); instance.remove(); };
  }, []);

  useEffect(() => { if (map) map.once("idle", onReady); }, [map, onReady]);

  useEffect(() => {
    if (!map) return;
    const { words, close = false, ...view } = camera;
    // The street map used without satellite pictures is full of names, so it always steps back.
    dimPhotograph(map, close || Boolean(map.getSource("streets")));
    for (const [side, shade] of Object.entries(shades.current)) shade.classList.toggle("opacity-0", side !== words);
    const goTo = (duration: number) => map.easeTo({ ...view, zoom: view.zoom - (close && map.getContainer().clientWidth < WIDE ? SMALL_SCREEN_ZOOM_OUT : 0), padding: paddingFor(words, map.getContainer()), duration });
    goTo(FLY_MS);
    const drift = () => {
      if (words === "bottom" && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        map.easeTo({ bearing: view.bearing + DRIFT_DEGREES, duration: DRIFT_MS, easing: (t) => t });
      }
    };
    const timer = setTimeout(drift, FLY_MS + 100);
    const refit = () => goTo(0);
    map.on("resize", refit);
    return () => { clearTimeout(timer); map.off("resize", refit); };
  }, [map, camera]);

  useEffect(() => {
    if (!map) return;
    for (const id of SOURCES) map.getSource<GeoJSONSource>(id)?.setData(drawing[id]);
    const markers = drawing.labels.map(({ at, text, tone }) => {
      const element = document.createElement("span");
      element.className = `rounded-sm px-2 py-0.5 text-sm font-semibold ${tone === "problem" ? "bg-problem text-white" : "bg-white text-navy-900"}`;
      element.textContent = text;
      return new Marker({ element, offset: [0, -16] }).setLngLat(at).addTo(map);
    });
    return () => markers.forEach((marker) => marker.remove());
  }, [map, drawing]);

  return <div ref={container} aria-hidden="true" className={`h-full w-full ${CREDIT}`} />;
}
