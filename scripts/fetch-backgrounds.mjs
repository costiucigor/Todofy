// One-off: downloads the time-of-day backgrounds from Unsplash and converts the old static JPGs.
// Usage: node scripts/fetch-backgrounds.mjs   (needs `cwebp` for the static pictures)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const OUT = "public/backgrounds";

const FRAMES = {
  "seattle/morning": "photo-1755025470792-623b6c4683f0",
  "seattle/day": "photo-1751496631540-d8defbdf631d",
  "seattle/sunset": "photo-1709840955858-4173a2992674",
  "seattle/dusk": "photo-1673465179520-03ca24ed0891",
  "seattle/night": "photo-1745896685081-f03deeaccf65",
  "goldengate/morning": "photo-1608503287361-e0706cb64cca",
  "goldengate/day": "photo-1567266133116-e7de5b60f8f9",
  "goldengate/sunset": "photo-1674951751551-aec5d5d74730",
  "goldengate/dusk": "photo-1608503287345-5e8095112b3b",
  "goldengate/night": "photo-1653525316921-9b563ad17bff",
  "hongkong/morning": "photo-1539203458827-22c544117e20",
  "hongkong/day": "photo-1613048981304-12e96c2d3ec4",
  "hongkong/sunset": "photo-1729355275094-3d0ec2cd7b6c",
  "hongkong/night": "photo-1686304581396-eb51e7324bad",
};

const STATIC = ["mountain", "forest", "sunset", "japan"];

for (const [name, id] of Object.entries(FRAMES)) {
  const file = join(OUT, `${name}.webp`);
  const response = await fetch(`https://images.unsplash.com/${id}?w=2048&q=75&fm=webp`);
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, Buffer.from(await response.arrayBuffer()));
  console.log("saved", file);
}

for (const name of STATIC) {
  const source = `public/${name}_bg.jpg`;
  if (!existsSync(source)) continue;
  const file = join(OUT, "static", `${name}.webp`);
  mkdirSync(dirname(file), { recursive: true });
  execFileSync("cwebp", ["-quiet", "-q", "75", source, "-o", file]);
  console.log("converted", file);
}
