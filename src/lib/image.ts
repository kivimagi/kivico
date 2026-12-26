import sharp from "sharp";
import { site } from "@config/site";

const MAGIC: Array<{ mime: string; test: (buf: Buffer) => boolean }> = [
  {
    mime: "image/png",
    test: (buf) =>
      buf.length > 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47,
  },
  {
    mime: "image/jpeg",
    test: (buf) => buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff,
  },
  {
    mime: "image/gif",
    test: (buf) =>
      buf.length > 6 &&
      buf.subarray(0, 3).toString("ascii") === "GIF",
  },
  {
    mime: "image/webp",
    test: (buf) =>
      buf.length > 12 &&
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP",
  },
];

export function detectImageMime(buffer: Buffer): string | null {
  return MAGIC.find((entry) => entry.test(buffer))?.mime ?? null;
}

export async function decodeRaster(buffer: Buffer): Promise<{
  rgba: Buffer;
  width: number;
  height: number;
  png: Buffer;
}> {
  const image = sharp(buffer, { failOn: "none", animated: false }).rotate();
  const meta = await image.metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  if (width < 8 || height < 8) {
    throw new Error("Image is too small to vectorize.");
  }
  const scale = Math.min(1, site.limits.maxTraceEdge / Math.max(width, height));
  const targetW = Math.max(8, Math.round(width * scale));
  const targetH = Math.max(8, Math.round(height * scale));
  const resized = image.resize(targetW, targetH, { fit: "fill" }).ensureAlpha();
  const rgba = await resized.raw().toBuffer();
  const png = await sharp(rgba, {
    raw: { width: targetW, height: targetH, channels: 4 },
  })
    .png()
    .toBuffer();
  return { rgba, width: targetW, height: targetH, png };
}

export function removeEdgeBackground(
  rgba: Buffer,
  width: number,
  height: number,
  tolerance = 38,
): Buffer {
  const out = Buffer.from(rgba);
  const visited = new Uint8Array(width * height);
  const queue: number[] = [];

  const push = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const idx = y * width + x;
    if (visited[idx]) return;
    visited[idx] = 1;
    queue.push(idx);
  };

  for (let x = 0; x < width; x += 1) {
    push(x, 0);
    push(x, height - 1);
  }
  for (let y = 0; y < height; y += 1) {
    push(0, y);
    push(width - 1, y);
  }

  const sample = averageEdgeColor(out, width, height);
  while (queue.length > 0) {
    const idx = queue.pop()!;
    const offset = idx * 4;
    const alpha = out[offset + 3];
    if (alpha < 16 || colorDistance(out, offset, sample) <= tolerance) {
      out[offset + 3] = 0;
      const x = idx % width;
      const y = Math.floor(idx / width);
      push(x + 1, y);
      push(x - 1, y);
      push(x, y + 1);
      push(x, y - 1);
    }
  }
  return out;
}

function averageEdgeColor(
  rgba: Buffer,
  width: number,
  height: number,
): [number, number, number] {
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  const add = (x: number, y: number) => {
    const offset = (y * width + x) * 4;
    if (rgba[offset + 3] < 16) return;
    r += rgba[offset];
    g += rgba[offset + 1];
    b += rgba[offset + 2];
    n += 1;
  };
  for (let x = 0; x < width; x += 1) {
    add(x, 0);
    add(x, height - 1);
  }
  for (let y = 0; y < height; y += 1) {
    add(0, y);
    add(width - 1, y);
  }
  if (n === 0) return [255, 255, 255];
  return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
}

function colorDistance(
  rgba: Buffer,
  offset: number,
  sample: [number, number, number],
): number {
  const dr = rgba[offset] - sample[0];
  const dg = rgba[offset + 1] - sample[1];
  const db = rgba[offset + 2] - sample[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}
