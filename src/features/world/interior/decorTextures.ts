import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from "three";

/** Small seeded generator, so each picture is the same on every visit. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** A loose abstract painting in the theme's colours: soft overlapping blobs, framed by the caller. */
export function abstractArt(seed: number, colours: string[]): Texture {
  const rand = seeded(seed);
  return canvasTexture(512, 384, (ctx) => {
    ctx.fillStyle = "hsl(38 40% 92%)";
    ctx.fillRect(0, 0, 512, 384);
    for (let i = 0; i < 14; i++) {
      const [x, y, r] = [rand() * 512, rand() * 384, 40 + rand() * 110];
      ctx.globalAlpha = 0.55 + rand() * 0.4;
      ctx.fillStyle = colours[Math.floor(rand() * colours.length)];
      ctx.beginPath();
      // Irregular blobs, like brushed paint, rather than perfect circles.
      for (let k = 0; k <= 12; k++) {
        const angle = (k / 12) * Math.PI * 2;
        const wobble = r * (0.7 + rand() * 0.5);
        ctx.lineTo(x + Math.cos(angle) * wobble, y + Math.sin(angle) * wobble * 0.8);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
}

/** A rug with a diamond lattice in the theme's two colours, as in many modern living rooms. */
export function latticeRug(base: string, line: string): Texture {
  const texture = canvasTexture(512, 512, (ctx) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = line;
    ctx.lineWidth = 10;
    for (let k = -512; k <= 1024; k += 128) {
      ctx.beginPath();
      ctx.moveTo(k, 0);
      ctx.lineTo(k + 512, 512);
      ctx.moveTo(k, 512);
      ctx.lineTo(k + 512, 0);
      ctx.stroke();
    }
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, 494, 494);
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}
