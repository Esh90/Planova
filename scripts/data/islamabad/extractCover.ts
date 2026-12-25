/**
 * Step 1c of the Islamabad data: cut the Islamabad box out of ESA WorldCover 2021 (10 m land cover from
 * Sentinel satellites, CC BY 4.0), as one byte per pixel, for step 2 to look up what covers each plot.
 *
 *   node --import ./scripts/test-hooks.mjs scripts/data/islamabad/extractCover.ts <raw folder> <tools folder> <work folder>
 *
 * <raw folder> holds worldcover-N33E072.tif (esa-worldcover.s3.eu-central-1.amazonaws.com, tile N33E072);
 * <tools folder> has geotiff installed.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { COVER_FILE, COVER_INFO_FILE, type CoverInfo, EXTRACT_BOX } from "./area";

interface Image { getWidth(): number; getHeight(): number; getBoundingBox(): number[]; readRasters(options: { window: number[] }): Promise<ArrayLike<number>[]> }
interface GeoTiff { fromFile(path: string): Promise<{ getImage(): Promise<Image> }> }

const [rawDir, toolsDir, workDir] = process.argv.slice(2);
if (!rawDir || !toolsDir || !workDir) throw new Error("Usage: extractCover.ts <raw folder> <tools folder> <work folder>");

const { fromFile } = (await import(pathToFileURL(join(toolsDir, "node_modules", "geotiff", "dist-module", "geotiff.js")).href)) as GeoTiff;
const image = await (await fromFile(join(rawDir, "worldcover-N33E072.tif"))).getImage();
const [west, south, east, north] = image.getBoundingBox();
const [xStep, yStep] = [(east - west) / image.getWidth(), (north - south) / image.getHeight()];
const x0 = Math.floor((EXTRACT_BOX.west - west) / xStep), x1 = Math.ceil((EXTRACT_BOX.east - west) / xStep);
const y0 = Math.floor((north - EXTRACT_BOX.north) / yStep), y1 = Math.ceil((north - EXTRACT_BOX.south) / yStep);
const [band] = await image.readRasters({ window: [x0, y0, x1, y1] });
writeFileSync(join(workDir, COVER_FILE), Uint8Array.from(band));
const info: CoverInfo = { west: west + x0 * xStep, north: north - y0 * yStep, xStep, yStep, width: x1 - x0, height: y1 - y0 };
writeFileSync(join(workDir, COVER_INFO_FILE), JSON.stringify(info));
console.log(`Land cover: ${info.width} × ${info.height} pixels of ${(yStep * 111_320).toFixed(1)} m`);
