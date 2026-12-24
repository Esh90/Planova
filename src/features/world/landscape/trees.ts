import { BufferGeometry, CanvasTexture, Float32BufferAttribute, RepeatWrapping, SRGBColorSpace, type Texture } from "three";

/** Tree sizes in metres: a young street tree, our own choice. */
export const TREE = { trunkHeight: 2.4, trunkRadius: 0.11, canopyHeight: 3.6, canopyRadius: 1.7, canopyDepth: 1.5, cards: 130, cardSize: 1.0 };

/** Small seeded generator, so every tree is the same on every visit. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A canopy made of crossed leaf cards scattered through an ellipsoid: the usual way architectural
 * renders show trees cheaply. Each card is a square facing a random direction.
 */
export function canopyGeometry(seed: number, scale = 1): BufferGeometry {
  const rand = seeded(seed);
  const positions: number[] = [];
  const uvs: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const { canopyHeight, canopyRadius, canopyDepth, cards, cardSize } = TREE;
  for (let i = 0; i < cards; i++) {
    // Points spread through the ellipsoid, a little denser towards its skin.
    const [u, v, r] = [rand() * Math.PI * 2, Math.acos(2 * rand() - 1), Math.cbrt(0.35 + 0.65 * rand())];
    const centre = [Math.sin(v) * Math.cos(u) * canopyRadius * r, canopyHeight + Math.cos(v) * canopyDepth * r, Math.sin(v) * Math.sin(u) * canopyRadius * r];
    const yaw = rand() * Math.PI, tilt = (rand() - 0.5) * 0.9;
    const half = (cardSize * (0.7 + rand() * 0.6)) / 2;
    const ax = [Math.cos(yaw) * half, 0, Math.sin(yaw) * half];
    const ay = [-Math.sin(yaw) * Math.sin(tilt) * half, Math.cos(tilt) * half, Math.cos(yaw) * Math.sin(tilt) * half];
    const base = positions.length / 3;
    for (const [sx, sy, tu, tv] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) {
      positions.push(...[0, 1, 2].map((k) => (centre[k] + ax[k] * sx + ay[k] * sy) * scale));
      // Normals point outwards from the canopy's centre, so the crown is lit like a rounded mass.
      const out = [centre[0], centre[1] - canopyHeight, centre[2]];
      const length = Math.hypot(...out) || 1;
      normals.push(out[0] / length, out[1] / length, out[2] / length);
      uvs.push(tu, tv);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

const LEAF_SIZE = 512;
const LEAVES_PER_CARD = 110;
/** How strongly the leaf photo shows through: enough for texture, not so much that its white gaps show. */
const PHOTO_DETAIL = 0.35;

/**
 * Leaf clusters: each leaf a slightly different green, shaded from base to tip. The scanned leaf photo,
 * once loaded, is laid over them at low strength for real surface detail.
 */
export function leafTexture(photo: HTMLImageElement | null): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = LEAF_SIZE;
  const ctx = canvas.getContext("2d");
  const rand = seeded(7);
  if (ctx) {
    for (let i = 0; i < LEAF_SIZE * 6; i++) {
      // Greens from olive to deep leaf, the range of a healthy street tree in sun.
      const [h, s, l] = [80 + rand() * 45, 30 + rand() * 30, 18 + rand() * 26];
      ctx.fillStyle = `hsl(${h} ${s}% ${l}%)`;
      ctx.fillRect(rand() * LEAF_SIZE, rand() * LEAF_SIZE, 6 + rand() * 14, 4 + rand() * 8);
    }
    if (photo) {
      ctx.globalAlpha = PHOTO_DETAIL;
      ctx.globalCompositeOperation = "multiply";
      ctx.drawImage(photo, 0, 0, LEAF_SIZE, LEAF_SIZE);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }
    // All the leaf shapes go on one mask first; cutting once keeps their union, not their overlap.
    const mask = document.createElement("canvas");
    mask.width = mask.height = LEAF_SIZE;
    const shapes = mask.getContext("2d");
    if (shapes) {
      shapes.fillStyle = "rgb(0,0,0)";
      for (let i = 0; i < LEAVES_PER_CARD; i++) {
        // Leaves gather towards the middle of each card, so card edges never show as straight lines.
        const angle = rand() * Math.PI * 2, distance = Math.sqrt(rand()) * LEAF_SIZE * 0.42;
        const [x, y] = [LEAF_SIZE / 2 + Math.cos(angle) * distance, LEAF_SIZE / 2 + Math.sin(angle) * distance];
        shapes.beginPath();
        shapes.ellipse(x, y, 10 + rand() * 18, 5 + rand() * 8, rand() * Math.PI, 0, Math.PI * 2);
        shapes.fill();
      }
    }
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(mask, 0, 0);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}
