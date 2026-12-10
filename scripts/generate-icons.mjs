import sharp from "sharp";
import { readFile, writeFile } from "node:fs/promises";
const favicon = await readFile("public/favicon.svg");
for (const size of [192, 512])
  await sharp(favicon)
    .resize(size, size)
    .png()
    .toFile(`public/icon-${size}.png`);
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#f5f6f8"/><rect x="40" y="40" width="1120" height="550" rx="20" fill="#fff" stroke="#e4e6e9"/><text x="90" y="135" font-family="Arial,sans-serif" font-size="56" font-weight="900" letter-spacing="-3" fill="#dc4a34">heckle</text><text x="90" y="196" font-family="Arial,sans-serif" font-size="23" fill="#9299a4">YOUR UNOFFICIAL BREAK ROOM</text><text x="90" y="302" font-family="Arial,sans-serif" font-size="68" font-weight="700" letter-spacing="-2" fill="#262b32">HR was not invited.</text><text x="90" y="381" font-family="Arial,sans-serif" font-size="32" fill="#7a8390">Boss stories. Company banter. Tiny wins.</text><path d="M90 447h1020" stroke="#e4e6e9" stroke-width="2"/><text x="90" y="522" font-family="Arial,sans-serif" font-size="25" fill="#838c99">Work is ridiculous. You’re in good company.</text></svg>`;
await sharp(Buffer.from(og)).png().toFile("public/og-image.png");
const manifest = JSON.parse(
  await readFile("public/manifest.webmanifest", "utf8"),
);
manifest.icons = [
  {
    src: "./icon-192.png",
    sizes: "192x192",
    type: "image/png",
    purpose: "any",
  },
  {
    src: "./icon-512.png",
    sizes: "512x512",
    type: "image/png",
    purpose: "any",
  },
];
await writeFile(
  "public/manifest.webmanifest",
  JSON.stringify(manifest, null, 2) + "\n",
);
console.log("App icons and social preview generated.");
