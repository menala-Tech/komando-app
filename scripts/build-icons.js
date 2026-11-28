const path = require("node:path");
const { createRequire } = require("node:module");

const root = path.resolve(__dirname, "..");
const requireFrontend = createRequire(path.join(root, "frontend", "package.json"));
const sharp = requireFrontend("sharp");
const source = path.join(root, "assets", "Logo-PWA-Komando", "login-3d", "media-center-komando.png");
const output = path.join(root, "frontend", "public");

async function buildIcons() {
  for (const size of [192, 512]) {
    await sharp(source)
      .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(path.join(output, `icon-${size}.png`));
  }
  console.log("Ikon PWA 192/512 selesai dibuat dari logo Media Center Komando.");
}

buildIcons().catch(error => {
  console.error("Gagal membuat ikon PWA:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
