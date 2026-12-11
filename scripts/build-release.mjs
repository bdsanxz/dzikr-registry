// Package data/ into release assets in dist/, per language like quran-registry:
//   dzikr-base.zip           collections.json + languages.json + collections/*.json (Arabic text, times, counts)
//   dzikr-<language>.zip     translations/<code>/*.json for one language
//   dzikr-all.zip            everything above in one file
//   registry.json            machine-readable list of assets, languages, sizes, sha256
// Every zip also carries LICENSE (CC BY 4.0) and ATTRIBUTION.md so the source stays traceable.
// Every zip extracts into the same layout, so base + any languages can be unzipped into one folder.
//
// Usage: node scripts/build-release.mjs [tag]

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { DATA, ROOT, readJson } from "./lib/check.mjs";

const DIST = path.join(ROOT, "dist");
const STAGE = path.join(DIST, ".stage");
const tag = process.argv[2] ?? "v0.0.0-dev";
const REPO = "bdsanxz/islamic-library-registry";

execFileSync(process.execPath, [path.join(ROOT, "scripts", "validate.mjs"), "--write"], { stdio: "inherit" });
const collections = readJson(path.join(DATA, "collections.json"));
const languages = readJson(path.join(DATA, "languages.json"));
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const sha256 = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

const LEGAL = [
  { src: path.join(ROOT, "LICENSE"), dest: "LICENSE" },
  { src: path.join(ROOT, "ATTRIBUTION.md"), dest: "ATTRIBUTION.md" },
];
const dataFile = (rel) => ({ src: path.join(DATA, rel), dest: rel });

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

const baseFiles = [dataFile("collections.json"), dataFile("languages.json"), ...collections.map((c) => dataFile(c.file))];
const base = { ...makeZip("dzikr-base.zip", baseFiles), contents: ["collections.json", "languages.json", "collections/*.json"] };

const langAssets = [];
const langFiles = [];
for (const l of languages) {
  const files = collections.filter((c) => c.languages.includes(l.code)).map((c) => dataFile(`translations/${l.code}/${c.id}.json`));
  if (!files.length) continue;
  langFiles.push(...files);
  const s = slug(l.language);
  langAssets.push({ ...l, slug: s, ...makeZip(`dzikr-${s}.zip`, files), files: files.map((f) => f.dest) });
}
const all = makeZip("dzikr-all.zip", [...baseFiles, ...langFiles]);

const registry = {
  name: "islamic-library-registry",
  tag,
  repository: `https://github.com/${REPO}`,
  license: "CC-BY-4.0",
  license_url: "https://creativecommons.org/licenses/by/4.0/",
  attribution: `Islamic library data: islamic-library-registry (https://github.com/${REPO}) by bdsanxz, licensed under CC BY 4.0. Texts and translations from the sources listed per collection and language.`,
  total_collections: collections.length,
  total_items: collections.reduce((n, c) => n + c.items, 0),
  total_languages: langAssets.length,
  collections: collections.map(({ id, title, file, source, items, languages }) => ({ id, title, file, source, items, languages })),
  base,
  languages: langAssets,
  all,
};
fs.writeFileSync(path.join(DIST, "registry.json"), JSON.stringify(registry, null, 2) + "\n");
fs.copyFileSync(path.join(DIST, "registry.json"), path.join(ROOT, "registry.json"));
fs.rmSync(STAGE, { recursive: true, force: true });

const assets = [base, ...langAssets, all];
const total = assets.reduce((n, a) => n + a.size, 0);
console.log(`ok: ${assets.length} zips (base + ${langAssets.length} languages + all), ${(total / 1e3).toFixed(1)} KB in ${DIST}`);
