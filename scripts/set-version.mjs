// Sets the extension version from a release tag: node scripts/set-version.mjs v1.2.3
import { readFileSync, writeFileSync } from "node:fs";

const version = (process.argv[2] ?? "").replace(/^v/, "");

// Chrome accepts 1–4 dot-separated integers, each 0–65535, without leading zeros
const valid = /^\d+(\.\d+){0,3}$/.test(version)
  && version.split(".").every((part) => Number(part) <= 65535 && String(Number(part)) === part);
if (!valid) {
  console.error(`Invalid extension version "${process.argv[2]}". Use a tag like v1.2.3`);
  process.exit(1);
}

for (const file of ["manifest.json", "package.json"]) {
  const json = JSON.parse(readFileSync(file, "utf8"));
  json.version = version;
  writeFileSync(file, `${JSON.stringify(json, null, 2)}\n`);
}

console.log(`Version set to ${version}`);
