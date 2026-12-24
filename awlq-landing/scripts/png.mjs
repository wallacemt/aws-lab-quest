import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";

export const v2 = new URL("../public/art/v2/", import.meta.url);
export const manifest = JSON.parse(
  readFileSync(new URL("../docs/artes/lotes/v2-assets/manifesto.json", import.meta.url)),
);

export function dimensions(png) {
  if (
    png.length < 33 ||
    png.readBigUInt64BE(0) !== 0x89504e470d0a1a0an ||
    png.toString("ascii", 12, 16) !== "IHDR"
  ) {
    throw new Error("Cabeçalho PNG inválido");
  }
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
}

export function alphaPixels(png) {
  const [width, height] = dimensions(png);
  const depth = png[24];
  const color = png[25];
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[color];
  if (depth !== 8 || !channels || png[28])
    throw new Error("PNG deve usar canais de 8 bits e não entrelaçado.");
  const data = [];
  let paletteAlpha;
  for (let offset = 8; offset < png.length; ) {
    const size = png.readUInt32BE(offset);
    const tag = png.toString("ascii", offset + 4, offset + 8);
    const body = png.subarray(offset + 8, offset + 8 + size);
    if (tag === "IDAT") data.push(body);
    if (tag === "tRNS") paletteAlpha = body;
    offset += size + 12;
  }
  const raw = inflateSync(Buffer.concat(data));
  const stride = width * channels;
  const scan = Buffer.alloc(stride * height);
  const alpha = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const row = y * stride;
    const type = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? scan[row + x - channels] : 0;
      const above = y ? scan[row + x - stride] : 0;
      const corner = y && x >= channels ? scan[row + x - stride - channels] : 0;
      const p = left + above - corner;
      const pa = Math.abs(p - left),
        pb = Math.abs(p - above),
        pc = Math.abs(p - corner);
      const paeth = pa <= pb && pa <= pc ? left : pb <= pc ? above : corner;
      scan[row + x] =
        raw[y * (stride + 1) + x + 1] + [0, left, above, (left + above) >> 1, paeth][type];
    }
    for (let x = 0; x < width; x++) {
      const start = row + x * channels;
      alpha[y * width + x] =
        color === 6 || color === 4
          ? scan[start + channels - 1]
          : color === 3
            ? (paletteAlpha?.[scan[start]] ?? 255)
            : 255;
    }
  }
  return { width, alpha };
}
