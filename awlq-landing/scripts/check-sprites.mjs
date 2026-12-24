import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { parseArtManifest } from "../src/art";
import { alphaPixels, dimensions, manifest, v2 } from "./png.mjs";

const v3 = new URL("../public/art/v3/", import.meta.url);
const manifestV3 = JSON.parse(readFileSync(new URL("manifest.json", v3)));
const v4 = new URL("../public/art/v4/", import.meta.url);
const manifestV4 = JSON.parse(readFileSync(new URL("manifest.json", v4)));
const v5 = new URL("../public/art/v5/", import.meta.url);
const manifestV5 = JSON.parse(readFileSync(new URL("manifest.json", v5)));
const v6 = new URL("../public/art/v6/", import.meta.url);
const manifestV6 = JSON.parse(readFileSync(new URL("manifest.json", v6)));
const metadata = {
  3: parseArtManifest(manifestV3),
  4: parseArtManifest(manifestV4),
  5: parseArtManifest(manifestV5),
  6: parseArtManifest(manifestV6),
};

function check(root, assets, version) {
  let checked = 0;
  for (const asset of assets) {
    try {
      const png = readFileSync(new URL(asset.arquivo, root));
      const [width, height] = dimensions(png);
      if (asset.arquivo_2x) {
        const dense = readFileSync(new URL(asset.arquivo_2x, root));
        const [denseWidth, denseHeight] = dimensions(dense);
        if (denseWidth !== width * 2 || denseHeight !== height * 2) {
          throw new Error(`@2x ${denseWidth}×${denseHeight}; esperado ${width * 2}×${height * 2}`);
        }
      }
      const columns = asset.columns ?? asset.frames;
      const rows = asset.rows ?? 1;
      if (
        ![asset.frame_width, asset.frame_height, columns, rows, asset.frames].every(
          (n) => Number.isInteger(n) && n > 0,
        ) ||
        width !== asset.frame_width * columns ||
        height !== asset.frame_height * rows ||
        asset.frames > columns * rows
      ) {
        throw new Error(
          `${width}×${height}; esperado ${asset.frame_width * columns}×${asset.frame_height * rows}`,
        );
      }
      if (version >= 3) {
        if (
          width !== asset.largura ||
          height !== asset.altura ||
          !metadata[version].has(asset.arquivo) ||
          asset.frames !== columns * rows
        ) {
          throw new Error(`Metadados V${version} inválidos`);
        }
        const pixels = asset.frames > 1 || version === 4 ? alphaPixels(png) : undefined;
        if (asset.frames > 1) checkFrames(pixels, asset);
        if (version === 4) {
          if (
            pixels.alpha.some((value) => value < 255) !== asset.alpha ||
            pixels.alpha.some((value) => value > 0 && value < 255) !== (asset.soft_alpha ?? false)
          ) {
            throw new Error("Alfa diverge do manifesto");
          }
          if (createHash("sha256").update(png).digest("hex") !== asset.sha256)
            throw new Error("SHA-256 divergente");
        }
      }
      checked++;
    } catch (error) {
      console.error(asset.arquivo, error.message);
      process.exitCode = 1;
    }
  }
  console.log(`${checked} PNGs V${version} conferidos.`);
}

function checkFrames({ width, alpha }, asset) {
  for (let row = 0; row < asset.rows; row++) {
    for (let col = 0; col < asset.columns; col++) {
      const x = col * asset.frame_width;
      const y = row * asset.frame_height;
      let nonEmpty = false;
      for (let line = y; line < y + asset.frame_height && !nonEmpty; line++) {
        nonEmpty = alpha
          .subarray(line * width + x, line * width + x + asset.frame_width)
          .some(Boolean);
      }
      if (!nonEmpty) throw new Error(`Quadro vazio na coluna ${col + 1}, linha ${row + 1}`);
    }
  }
}

check(v2, manifest.assets, 2);
// O manifesto também cataloga a montagem de revisão, ausente do diretório público.
const previews = new Set([
  "world/world-seam-test.png",
  "world/footer-compatibility-preview.png",
  "footer-compatibility-preview.png",
]);
const assetsV3 = manifestV3.assets.filter(
  (asset) => !previews.has(asset.arquivo) || Bun.file(new URL(asset.arquivo, v3)).size > 0,
);
check(v3, assetsV3, 3);
const omitted = manifestV3.assets.filter((asset) => !assetsV3.includes(asset));
if (omitted.length)
  console.log(
    `Prévias de revisão fora da pasta pública: ${omitted.map((asset) => asset.arquivo).join(", ")}.`,
  );
function checkInventory(root, assets, version) {
  const pngs = readdirSync(root, { recursive: true })
    .filter((name) => name.endsWith(".png"))
    .sort();
  const registered = assets
    .flatMap((asset) => [asset.arquivo, asset.arquivo_2x].filter(Boolean))
    .sort();
  if (JSON.stringify(pngs) !== JSON.stringify(registered)) {
    console.error(`Arquivos V${version} no disco e no manifesto divergem.`);
    process.exitCode = 1;
  }
}
checkInventory(v3, assetsV3, 3);
check(v4, manifestV4.assets, 4);
checkInventory(v4, manifestV4.assets, 4);
check(v5, manifestV5.assets, 5);
checkInventory(v5, manifestV5.assets, 5);
check(v6, manifestV6.assets, 6);
checkInventory(v6, manifestV6.assets, 6);
