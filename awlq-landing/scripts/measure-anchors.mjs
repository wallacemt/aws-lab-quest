import { readFileSync, writeFileSync } from "node:fs";
import { alphaPixels, manifest, v2 } from "./png.mjs";

const poses = {};
const metadata = {};

for (const asset of manifest.assets) {
  const {
    arquivo,
    frame_width: w,
    frame_height: h,
    frames,
    columns = frames,
    rows = 1,
    largura,
    altura,
  } = asset;
  const name = arquivo.replace(/\.png$/, "");
  if (/^(streak\/|hero\/hud-frame$|ranking\/rivals$)/.test(name)) continue;
  metadata[name] = [largura, altura, columns, rows];
  if (!/^(nimbo\/(?!acc\/)|arena\/boss-|mentor\/owl-)/.test(name) || frames < 2) continue;
  const { width, alpha } = alphaPixels(readFileSync(new URL(arquivo, v2)));
  poses[name] = Array.from({ length: frames }, (_, frame) => {
    const col = (frame % columns) * w;
    const row = Math.floor(frame / columns) * h;
    let minX = w,
      minY = h,
      maxX = -1,
      maxY = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (alpha[(row + y) * width + col + x] < 128) continue;
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }
    if (maxX < 0) return [Math.round(w / 2), Math.round(h / 2), Math.round(h / 2), 1];
    // A mediana das linhas superiores acompanha a cabeça sem depender de um pixel isolado.
    const centers = [];
    for (let y = minY; y <= Math.min(maxY, minY + 19); y++) {
      const occupied = [];
      for (let x = minX; x <= maxX; x++)
        if (alpha[(row + y) * width + col + x] >= 128) occupied.push(x);
      if (occupied.length >= 8) centers.push((occupied[0] + occupied.at(-1)) / 2);
    }
    centers.sort((a, b) => a - b);
    return [
      Math.round(centers[Math.floor(centers.length / 2)] ?? (minX + maxX) / 2),
      minY,
      Math.round((maxY + minY) / 2),
      1,
    ];
  });
}
function save(path, comment, type, name, map) {
  const rows = Object.entries(map)
    .map(([key, value]) => `  "${key}": ${JSON.stringify(value)},`)
    .join("\n");
  writeFileSync(
    new URL(path, import.meta.url),
    `// Gerado por scripts/measure-anchors.mjs. ${comment}\nexport const ${name}: ${type} = {\n${rows}\n};\n`,
  );
}
save(
  "../src/story/anchors.ts",
  "Centro do topo, topo, centro do corpo e escala por quadro.",
  "Record<string, readonly [x: number, top: number, center: number, scale: number][]>",
  "anchors",
  poses,
);
save(
  "../src/art-dimensions.ts",
  "Dimensões intrínsecas e grade do manifesto V2.",
  "Record<string, readonly [width: number, height: number, columns: number, rows: number]>",
  "artDimensions",
  metadata,
);
console.log(
  `${Object.keys(poses).length} estados medidos, ${Object.values(poses).flat().length} quadros.`,
);
