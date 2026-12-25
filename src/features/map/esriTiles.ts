import { z } from "zod";

export const ARCGIS_KEY = process.env.NEXT_PUBLIC_ARCGIS_API_KEY ?? "";

const STYLE_URL = "https://basemapstyles-api.arcgis.com/arcgis/rest/services/styles/v2/styles/arcgis/imagery";
const TIMEOUT_MS = 12_000;
const Style = z.object({
  sources: z.record(z.string(), z.object({ type: z.string(), tiles: z.array(z.string()).optional(), attribution: z.string().optional() })),
});

/** The address of Esri's satellite pictures, and the credit that belongs to them. */
export async function esriPictures(): Promise<{ tiles: string; credit: string }> {
  const response = await fetch(`${STYLE_URL}?token=${encodeURIComponent(ARCGIS_KEY)}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`ArcGIS answered ${response.status}`);
  const pictures = Object.values(Style.parse(await response.json()).sources).find(({ type }) => type === "raster");
  if (!pictures?.tiles?.length) throw new Error("ArcGIS sent no satellite pictures");
  return { tiles: pictures.tiles[0], credit: pictures.attribution ?? "" };
}
