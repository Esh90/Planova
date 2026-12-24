import { CanvasTexture, NoColorSpace, RepeatWrapping, SRGBColorSpace, type Texture } from "three";

/**
 * Real-looking surface detail drawn in the browser, so the first view needs no texture downloads.
 * Each pattern is greyscale: the material's tint colours it, so one pattern serves every paint.
 */
export type Pattern =
  | "plaster" | "concrete" | "wood" | "marble" | "tile" | "terrazzo" | "pavers" | "terraceTile" | "grass" | "asphalt" | "facade";

const SIZE = 512;
/** Neighbouring houses: one window per bay, one row of windows per storey. Our assumption. */
export const FACADE_BAY = 2.5;
export const FACADE_STOREY = 3.2;
const ANISOTROPY = 8;

/** Real-world size, in metres, that one copy of each pattern covers: across, and up where it differs. */
const PATTERN_METRES: Record<Pattern, number | [number, number]> = {
  plaster: 1.5, concrete: 2, wood: 1.2, marble: 1.6, tile: 1.2, terrazzo: 1, pavers: 1, terraceTile: 1.2, grass: 3, asphalt: 2.5,
  facade: [FACADE_BAY, FACADE_STOREY],
};

type Ctx = CanvasRenderingContext2D;
type Rand = () => number;

/** Small seeded generator, so every visit draws the same surfaces. */
function seeded(seed: number): Rand {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const grey = (value: number, alpha = 1) => `rgba(${value | 0},${value | 0},${value | 0},${alpha})`;
const between = (rand: Rand, low: number, high: number) => low + rand() * (high - low);

function speckles(ctx: Ctx, rand: Rand, count: number, low: number, high: number, size = 1) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = grey(between(rand, low, high));
    ctx.fillRect(rand() * SIZE, rand() * SIZE, size, size);
  }
}

/** Soft light and dark patches, drawn wrapped so the pattern tiles without seams. */
function blotches(ctx: Ctx, rand: Rand, count: number, radius: number, strength: number) {
  for (let i = 0; i < count; i++) {
    const [x, y, r] = [rand() * SIZE, rand() * SIZE, radius * between(rand, 0.4, 1)];
    const value = rand() > 0.5 ? 255 : 120;
    for (const [ox, oy] of [[0, 0], [-SIZE, 0], [SIZE, 0], [0, -SIZE], [0, SIZE]]) {
      const gradient = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      gradient.addColorStop(0, grey(value, strength));
      gradient.addColorStop(1, grey(value, 0));
      ctx.fillStyle = gradient;
      ctx.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
}

/** A grid of tiles or bricks with joints. `offset` shifts alternate rows for a running bond. */
function units(ctx: Ctx, rand: Rand, columns: number, rows: number, joint: number, low: number, high: number, offset = 0) {
  const [w, h] = [SIZE / columns, SIZE / rows];
  ctx.fillStyle = grey(low - 45);
  ctx.fillRect(0, 0, SIZE, SIZE);
  for (let row = 0; row < rows; row++) {
    const shift = row % 2 ? offset * w : 0;
    for (let col = -1; col < columns; col++) {
      ctx.fillStyle = grey(between(rand, low, high));
      ctx.fillRect(col * w + shift + joint / 2, row * h + joint / 2, w - joint, h - joint);
    }
  }
}

/** A plastered bay with one window, so plain neighbour blocks read as houses. */
function facade(ctx: Ctx, rand: Rand) {
  ctx.fillStyle = grey(234);
  ctx.fillRect(0, 0, SIZE, SIZE);
  speckles(ctx, rand, 6000, 215, 250);
  const px = (metres: number, across: number) => (metres / across) * SIZE;
  const [left, right] = [px(0.65, FACADE_BAY), px(1.85, FACADE_BAY)];
  // Canvas rows run downwards, while heights run upwards from the bay's floor.
  const [top, bottom] = [SIZE - px(2.3, FACADE_STOREY), SIZE - px(0.9, FACADE_STOREY)];
  ctx.fillStyle = grey(205);
  ctx.fillRect(left - 6, top - 6, right - left + 12, bottom - top + 12);
  ctx.fillStyle = grey(62);
  ctx.fillRect(left, top, right - left, bottom - top);
  ctx.fillStyle = grey(150);
  ctx.fillRect((left + right) / 2 - 2, top, 4, bottom - top);
  ctx.fillStyle = grey(215);
  ctx.fillRect(0, 0, SIZE, px(0.12, FACADE_STOREY));
}

function wood(ctx: Ctx, rand: Rand) {
  const rows = 6;
  const h = SIZE / rows;
  for (let row = 0; row < rows; row++) {
    const seams = [0, between(rand, 0.3, 0.7) * SIZE, SIZE];
    for (let i = 0; i < seams.length - 1; i++) {
      ctx.fillStyle = grey(between(rand, 190, 235));
      ctx.fillRect(seams[i], row * h, seams[i + 1] - seams[i], h);
    }
    for (let line = 0; line < 16; line++) {
      const [y0, wave, phase] = [row * h + rand() * h, between(rand, 1, 4), rand() * 6];
      ctx.strokeStyle = grey(between(rand, 90, 150), between(rand, 0.08, 0.2));
      ctx.lineWidth = between(rand, 0.6, 2);
      ctx.beginPath();
      for (let x = 0; x <= SIZE; x += 8) ctx.lineTo(x, Math.min(row * h + h - 1, Math.max(row * h + 1, y0 + Math.sin(x / 60 + phase) * wave)));
      ctx.stroke();
    }
    ctx.fillStyle = grey(110);
    ctx.fillRect(0, row * h, SIZE, 2);
    seams.slice(0, -1).forEach((x) => ctx.fillRect(x, row * h, 2, h));
  }
}

function marble(ctx: Ctx, rand: Rand) {
  ctx.fillStyle = grey(246);
  ctx.fillRect(0, 0, SIZE, SIZE);
  blotches(ctx, rand, 18, 170, 0.05);
  for (let vein = 0; vein < 7; vein++) {
    const tone = between(rand, 135, 185);
    // Each vein is drawn three times along the same path: a soft halo, then a body, then a fine core.
    for (const [width, alpha] of [[3.5, 0.06], [1.6, 0.16], [0.7, 0.3]]) {
      const r = seeded(vein * 31 + 7);
      let [x, y] = [r() * SIZE, r() * SIZE];
      let angle = r() * Math.PI * 2;
      ctx.strokeStyle = grey(tone, alpha);
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let step = 0; step < 90; step++) {
        angle += (r() - 0.5) * 0.5;
        [x, y] = [x + Math.cos(angle) * 6, y + Math.sin(angle) * 6];
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  ctx.fillStyle = grey(212);
  for (const at of [0, SIZE / 2]) {
    ctx.fillRect(at, 0, 1, SIZE);
    ctx.fillRect(0, at, SIZE, 1);
  }
}

const PAINTERS: Record<Pattern, (ctx: Ctx, rand: Rand) => void> = {
  plaster: (ctx, rand) => { ctx.fillStyle = grey(238); ctx.fillRect(0, 0, SIZE, SIZE); blotches(ctx, rand, 40, 90, 0.05); speckles(ctx, rand, 9000, 222, 250); },
  concrete: (ctx, rand) => { ctx.fillStyle = grey(222); ctx.fillRect(0, 0, SIZE, SIZE); blotches(ctx, rand, 60, 70, 0.09); speckles(ctx, rand, 14000, 195, 245, 2); },
  wood,
  marble,
  tile: (ctx, rand) => { units(ctx, rand, 2, 2, 4, 232, 246); speckles(ctx, rand, 3000, 215, 250); },
  terrazzo: (ctx, rand) => {
    ctx.fillStyle = grey(226);
    ctx.fillRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < 2600; i++) {
      const [x, y, r] = [rand() * SIZE, rand() * SIZE, between(rand, 1.5, 5)];
      ctx.fillStyle = grey(between(rand, 120, 252));
      ctx.beginPath();
      for (let k = 0; k < 5; k++) ctx.lineTo(x + Math.cos(k * 1.3 + rand()) * r, y + Math.sin(k * 1.3 + rand()) * r);
      ctx.fill();
    }
  },
  pavers: (ctx, rand) => { units(ctx, rand, 5, 10, 3, 170, 232, 0.5); speckles(ctx, rand, 8000, 150, 240); },
  terraceTile: (ctx, rand) => { units(ctx, rand, 4, 4, 4, 196, 240); speckles(ctx, rand, 5000, 170, 240); },
  grass: (ctx, rand) => {
    ctx.fillStyle = grey(196);
    ctx.fillRect(0, 0, SIZE, SIZE);
    blotches(ctx, rand, 40, 80, 0.12);
    for (let i = 0; i < 26000; i++) {
      const [x, y, a] = [rand() * SIZE, rand() * SIZE, between(rand, -0.6, 0.6) - Math.PI / 2];
      ctx.strokeStyle = grey(between(rand, 140, 255), 0.7);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4);
      ctx.stroke();
    }
  },
  facade,
  asphalt: (ctx, rand) => { ctx.fillStyle = grey(205); ctx.fillRect(0, 0, SIZE, SIZE); blotches(ctx, rand, 30, 90, 0.08); speckles(ctx, rand, 30000, 140, 255); },
};

export interface PatternTextures { map: Texture; bump: Texture }

const cache = new Map<Pattern, PatternTextures>();

function toTexture(canvas: HTMLCanvasElement, pattern: Pattern, color: boolean): Texture {
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  const metres = PATTERN_METRES[pattern];
  const [across, up] = typeof metres === "number" ? [metres, metres] : metres;
  texture.repeat.set(1 / across, 1 / up);
  texture.anisotropy = ANISOTROPY;
  texture.colorSpace = color ? SRGBColorSpace : NoColorSpace;
  return texture;
}

/** The colour and bump textures for a pattern. Drawn once per page and shared by every material. */
export function patternTextures(pattern: Pattern): PatternTextures {
  const cached = cache.get(pattern);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (ctx) PAINTERS[pattern](ctx, seeded(pattern.length * 977 + pattern.charCodeAt(0)));
  const textures = { map: toTexture(canvas, pattern, true), bump: toTexture(canvas, pattern, false) };
  cache.set(pattern, textures);
  return textures;
}
