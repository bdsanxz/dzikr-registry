// Package data/ into release assets in dist/:
//   dzikr-all.zip            collections.json + every collection
//   dzikr-<collection>.zip   collections.json + one collection
//   registry.json            machine-readable list of assets, collections, sizes, sha256
// Every zip also carries LICENSE (CC BY 4.0) and ATTRIBUTION.md so the source stays traceable.
// Every zip extracts into the same layout, so any of them can be unzipped into one folder.
//
// Usage: node scripts/build-release.mjs [tag]

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROOT, "data");
const DIST = path.join(ROOT, "dist");
const STAGE = path.join(DIST, ".stage");
const tag = process.argv[2] ?? "v0.0.0-dev";
const REPO = "bdsanxz/dzikr-registry";

execFileSync(process.execPath, [path.join(ROOT, "scripts", "validate.mjs"), "--write"], { stdio: "inherit" });
const collections = JSON.parse(fs.readFileSync(path.join(DATA, "collections.json"), "utf8"));
const sha256 = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

const LEGAL = [
  { src: path.join(ROOT, "LICENSE"), dest: "LICENSE" },
  { src: path.join(ROOT, "ATTRIBUTION.md"), dest: "ATTRIBUTION.md" },
];
const INDEX = { src: path.join(DATA, "collections.json"), dest: "collections.json" };
const collectionFile = (c) => ({ src: path.join(DATA, c.file), dest: c.file });

function makeZip(assetName, contentFiles /* [{src, dest}] */) {
  const files = [...LEGAL, ...contentFiles];
  const dir = path.join(STAGE, assetName);
  for (const { src, dest } of files) {
    const out = path.join(dir, dest);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.copyFileSync(src, out);
  }
  const zip = path.join(DIST, assetName);
  // Sorted file list + -X (no extra attrs) keeps the archive stable between builds.
  const list = files.map((f) => f.dest).sort();
  execFileSync("zip", ["-X", "-9", "-q", zip, ...list], { cwd: dir });
  return { asset: assetName, size: fs.statSync(zip).size, sha256: sha256(zip),
    url: `https://github.com/${REPO}/releases/download/${tag}/${assetName}` };
}

const all = { ...makeZip("dzikr-all.zip", [INDEX, ...collections.map(collectionFile)]), contents: ["collections.json", "collections/*.json"] };
const assets = collections.map((c) => ({
  id: c.id,
  title: c.title,
  source: c.source,
  items: c.items,
  languages: c.languages,
  file: c.file,
  ...makeZip(`dzikr-${c.id}.zip`, [INDEX, collectionFile(c)]),
}));

const registry = {
  name: "dzikr-registry",
  tag,
  repository: `https://github.com/${REPO}`,
  license: "CC-BY-4.0",
  license_url: "https://creativecommons.org/licenses/by/4.0/",
  attribution: `Dzikr data: dzikr-registry (https://github.com/${REPO}) by bdsanxz, licensed under CC BY 4.0. Texts and translations from the sources listed per collection.`,
  total_collections: collections.length,
  total_items: collections.reduce((n, c) => n + c.items, 0),
  all,
  collections: assets,
};
fs.writeFileSync(path.join(DIST, "registry.json"), JSON.stringify(registry, null, 2) + "\n");
fs.copyFileSync(path.join(DIST, "registry.json"), path.join(ROOT, "registry.json"));
fs.rmSync(STAGE, { recursive: true, force: true });

const total = [all, ...assets].reduce((n, a) => n + a.size, 0);
console.log(`ok: ${1 + assets.length} zips (all + ${assets.length} collection(s)), ${(total / 1e3).toFixed(1)} KB in ${DIST}`);
