const fs = require("node:fs");
const path = require("node:path");

const versionPath = path.join(__dirname, "..", "VERSION");
const manifestPath = path.join(__dirname, "..", "manifest.json");
const version = fs.readFileSync(versionPath, "utf8").trim();

if (!/^\\d+\\.\\d+\\.\\d+(?:pre\\d+)?$/.test(version)) {
  throw new Error(`Invalid VERSION value: ${version}`);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
if (manifest.version === version) {
  console.log(`manifest.json is already synchronized with VERSION (${version}).`);
  process.exit(0);
}

if (process.argv[2] === "--check") {
  throw new Error(`Version mismatch: VERSION is ${version}, manifest.json is ${manifest.version}. Run node scripts/sync-version.js --write.`);
}
if (process.argv[2] !== "--write") {
  throw new Error("Usage: node scripts/sync-version.js --check|--write");
}

manifest.version = version;
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\\n");
console.log(`Updated manifest.json to ${version} from VERSION.`);
