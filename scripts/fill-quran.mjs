// Fill the translation of Qur'an passages (items with a `quran` field) from a published Qur'an
// translation in quran-registry, instead of a fresh translation. The edition per language is
// `quran_edition` in data/languages.json. Items whose translation is "__QURAN__" are filled;
// pass --force to refill every Qur'an item. Passages of several verses get the verse number after
// each verse, e.g. "... (1) ... (2)", since many editions have no punctuation at verse ends.
//
// Usage: node scripts/fill-quran.mjs [--quran-dir ../quran-registry/data] [--force]

import fs from "node:fs";
import path from "node:path";
import { DATA, ROOT, QURAN_PLACEHOLDER, readJson, translationPath } from "./lib/check.mjs";

const arg = (name, def) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : def;
};
const quranDir = path.resolve(ROOT, arg("--quran-dir", "../quran-registry/data"));
const force = process.argv.includes("--force");

const languages = readJson(path.join(DATA, "languages.json"));
const collections = readJson(path.join(DATA, "collections.json"));
const editions = new Map();
const edition = (name) => {
  if (!editions.has(name)) {
    const file = path.join(quranDir, "editions", `${name}.json`);
    if (!fs.existsSync(file)) throw new Error(`missing ${file}: pass --quran-dir <quran-registry>/data`);
    const verses = new Map(readJson(file).quran.map((v) => [`${v.chapter}:${v.verse}`, v.text.trim()]));
    editions.set(name, verses);
  }
  return editions.get(name);
};

let filled = 0;
for (const c of collections) {
  const base = readJson(path.join(DATA, c.file));
  for (const lang of languages) {
    if (!lang.quran_edition) continue;
    const file = translationPath(lang.code, c.id);
    if (!fs.existsSync(file)) continue;
    const t = readJson(file);
    let changed = false;
    for (const it of base.items) {
      if (!it.quran || !t.items[it.id]) continue;
      if (!force && t.items[it.id].translation !== QURAN_PLACEHOLDER) continue;
      const verses = edition(lang.quran_edition);
      const [from, to] = it.quran.verses;
      const parts = [];
      for (let v = from; v <= to; v++) {
        const text = verses.get(`${it.quran.chapter}:${v}`);
        if (!text) throw new Error(`${lang.quran_edition}: no text for ${it.quran.chapter}:${v}`);
        parts.push(to > from ? `${text} (${v})` : text);
      }
      t.items[it.id].translation = parts.join(" ");
      changed = true;
      filled++;
    }
    if (changed) fs.writeFileSync(file, JSON.stringify(t, null, 2) + "\n");
  }
}
console.log(`ok: filled ${filled} Qur'an passage(s)`);
