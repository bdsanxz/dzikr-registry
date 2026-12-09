// Validate data/collections.json and every collection file it lists.
// Also rewrites the derived fields of collections.json (item counts, languages) so the index never drifts.
//
// Usage: node scripts/validate.mjs [--write]

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROOT, "data");
const TIMES = new Set(["morning", "evening", "daily"]);
const ARABIC = /[؀-ۿ]/;
const write = process.argv.includes("--write");

const errors = [];
const fail = (where, msg) => errors.push(`${where}: ${msg}`);
const isText = (v) => typeof v === "string" && v.trim().length > 0;
const isLocalized = (v) => v && typeof v === "object" && Object.keys(v).length > 0 && Object.values(v).every(isText);

const index = JSON.parse(fs.readFileSync(path.join(DATA, "collections.json"), "utf8"));
for (const entry of index) {
  const file = path.join(DATA, entry.file);
  if (!fs.existsSync(file)) { fail(entry.id, `missing ${entry.file}`); continue; }
  const c = JSON.parse(fs.readFileSync(file, "utf8"));
  const where = entry.file;
  if (c.id !== entry.id) fail(where, `id ${c.id} does not match index id ${entry.id}`);
  if (!isLocalized(c.title)) fail(where, "title must be { lang: text }");
  if (!isText(c.source?.url)) fail(where, "source.url missing");
  if (!Array.isArray(c.items) || c.items.length === 0) { fail(where, "no items"); continue; }

  const ids = new Set();
  const languages = new Set();
  c.items.forEach((it, i) => {
    const w = `${where}#${i + 1}`;
    if (it.number !== i + 1) fail(w, `number ${it.number}, expected ${i + 1}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(it.id ?? "")) fail(w, `bad id ${it.id}`);
    if (ids.has(it.id)) fail(w, `duplicate id ${it.id}`);
    ids.add(it.id);
    if (!isLocalized(it.title)) fail(w, "title must be { lang: text }");
    if (!Array.isArray(it.time) || !it.time.length || !it.time.every((t) => TIMES.has(t))) fail(w, `bad time ${JSON.stringify(it.time)}`);
    if (!Number.isInteger(it.count) || it.count < 1) fail(w, `bad count ${it.count}`);
    if (!isText(it.arabic) || !ARABIC.test(it.arabic)) fail(w, "arabic missing");
    if (!isLocalized(it.translations)) fail(w, "translations must be { lang: text }");
    else Object.keys(it.translations).forEach((l) => languages.add(l));
    for (const k of ["count_note", "intro", "virtue", "notes"]) if (k in it && !isLocalized(it[k])) fail(w, `${k} must be { lang: text }`);
    if ("reference" in it && !isText(it.reference)) fail(w, "empty reference");
    if ("quran" in it) {
      const q = it.quran;
      if (!Number.isInteger(q.chapter) || q.chapter < 1 || q.chapter > 114 || !Array.isArray(q.verses) || q.verses.length !== 2 || q.verses[0] > q.verses[1]) fail(w, "bad quran ref");
    }
  });
  // Every group must pair a morning-only item with an evening-only item.
  const groups = Map.groupBy(c.items.filter((it) => it.group), (it) => it.group);
  for (const [g, list] of groups) {
    const times = list.map((it) => it.time.join()).sort().join("|");
    if (times !== "evening|morning") fail(where, `group ${g} should hold one morning and one evening item, has ${times}`);
  }

  entry.items = c.items.length;
  entry.languages = [...languages].sort();
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
if (write) fs.writeFileSync(path.join(DATA, "collections.json"), JSON.stringify(index, null, 2) + "\n");
console.log(`ok: ${index.length} collection(s), ${index.reduce((n, e) => n + e.items, 0)} items`);
