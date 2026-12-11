// Validate data/: the collections index, every collection (Arabic base) and every translation
// listed in data/languages.json. With --write it also refreshes the derived fields of
// data/collections.json (item count, titles per language, languages) so the index never drifts.
//
// Usage: node scripts/validate.mjs [--write]

import fs from "node:fs";
import path from "node:path";
import { DATA, SOURCE_LANGUAGE, checkTranslation, readJson, translationPath } from "./lib/check.mjs";

const TIMES = new Set(["morning", "evening", "daily"]);
const ARABIC = /[؀-ۿ]/;
const write = process.argv.includes("--write");

const errors = [];
const fail = (where, msg) => errors.push(`${where}: ${msg}`);

const languages = readJson(path.join(DATA, "languages.json"));
const codes = new Set();
for (const l of languages) {
  if (!/^[a-z]{3}$/.test(l.code)) fail("languages.json", `bad code ${l.code}`);
  if (codes.has(l.code)) fail("languages.json", `duplicate code ${l.code}`);
  codes.add(l.code);
  if (!["ltr", "rtl"].includes(l.direction)) fail("languages.json", `${l.code}: bad direction`);
  if (!["source", "machine", "human"].includes(l.method)) fail("languages.json", `${l.code}: bad method`);
}
if (!codes.has(SOURCE_LANGUAGE)) fail("languages.json", `missing source language ${SOURCE_LANGUAGE}`);
const onDisk = fs.readdirSync(path.join(DATA, "translations")).filter((d) => !d.startsWith("."));
for (const d of onDisk) if (!codes.has(d)) fail("translations", `${d}/ is not listed in languages.json`);

const index = readJson(path.join(DATA, "collections.json"));
for (const entry of index) {
  const file = path.join(DATA, entry.file);
  if (!fs.existsSync(file)) { fail(entry.id, `missing ${entry.file}`); continue; }
  const c = readJson(file);
  const where = entry.file;
  if (c.id !== entry.id) fail(where, `id ${c.id} does not match index id ${entry.id}`);
  if (typeof c.source?.url !== "string") fail(where, "source.url missing");
  if (!Array.isArray(c.items) || c.items.length === 0) { fail(where, "no items"); continue; }

  const ids = new Set();
  c.items.forEach((it, i) => {
    const w = `${where}#${i + 1}`;
    if (it.number !== i + 1) fail(w, `number ${it.number}, expected ${i + 1}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(it.id ?? "")) fail(w, `bad id ${it.id}`);
    if (ids.has(it.id)) fail(w, `duplicate id ${it.id}`);
    ids.add(it.id);
    if (!Array.isArray(it.time) || !it.time.length || !it.time.every((t) => TIMES.has(t))) fail(w, `bad time ${JSON.stringify(it.time)}`);
    if (!Number.isInteger(it.count) || it.count < 1) fail(w, `bad count ${it.count}`);
    if (typeof it.arabic !== "string" || !ARABIC.test(it.arabic)) fail(w, "arabic missing");
    if ("latin" in it && (typeof it.latin !== "string" || !/^[A-Za-z][A-Za-z' ,.;!?:-]*$/.test(it.latin))) fail(w, "latin must be plain Latin letters");
    if ("quran" in it) {
      const q = it.quran;
      if (!Number.isInteger(q.chapter) || q.chapter < 1 || q.chapter > 114 || !Array.isArray(q.verses) || q.verses.length !== 2 || q.verses[0] > q.verses[1]) fail(w, "bad quran ref");
    }
  });
  // Collections with categories: every item names a listed category, every category has items.
  const cats = (c.categories ?? []).map((k) => k.id);
  if (new Set(cats).size !== cats.length) fail(where, "duplicate category id");
  for (const it of c.items) {
    if (cats.length && !cats.includes(it.category)) fail(`${where}#${it.number}`, `unknown category ${it.category}`);
    if (!cats.length && "category" in it) fail(`${where}#${it.number}`, "category given but the collection lists none");
  }
  for (const k of cats) if (!c.items.some((it) => it.category === k)) fail(where, `category ${k} has no items`);
  // A collection that gives a Latin reading gives it for every item (scripts/transliterate.mjs).
  if (c.items.some((it) => "latin" in it) && !c.items.every((it) => "latin" in it)) fail(where, "latin on some items only: run scripts/transliterate.mjs");
  if (c.id === "doa-harian" && !c.items.every((it) => "latin" in it)) fail(where, "latin missing: run scripts/transliterate.mjs");

  // Every group must pair a morning-only item with an evening-only item.
  const groups = Map.groupBy(c.items.filter((it) => it.group), (it) => it.group);
  for (const [g, list] of groups) {
    const times = list.map((it) => it.time.join()).sort().join("|");
    if (times !== "evening|morning") fail(where, `group ${g} should hold one morning and one evening item, has ${times}`);
  }

  // The Indonesian source file must list exactly the base items; every other language is compared with it.
  const src = readJson(translationPath(SOURCE_LANGUAGE, c.id));
  const srcIds = Object.keys(src.items);
  if (srcIds.join() !== c.items.map((it) => it.id).join()) fail(`${SOURCE_LANGUAGE}/${c.id}`, "item ids differ from the collection");
  const present = [];
  for (const l of languages) {
    if (!fs.existsSync(translationPath(l.code, c.id))) continue;
    errors.push(...checkTranslation(l.code, c.id, { allowPlaceholder: false }));
    const tc = readJson(translationPath(l.code, c.id)).categories ?? {};
    for (const k of cats) if (!(typeof tc[k] === "string" && tc[k].trim())) fail(`${l.code}/${c.id}`, `categories.${k} is missing or empty`);
    for (const k of Object.keys(tc)) if (!cats.includes(k)) fail(`${l.code}/${c.id}`, `unknown category ${k}`);
    present.push(l.code);
  }

  entry.title = Object.fromEntries(present.map((code) => [code, readJson(translationPath(code, c.id)).title]));
  entry.items = c.items.length;
  entry.languages = present;
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
if (write) fs.writeFileSync(path.join(DATA, "collections.json"), JSON.stringify(index, null, 2) + "\n");
console.log(`ok: ${index.length} collection(s), ${index.reduce((n, e) => n + e.items, 0)} items, ${languages.length} languages`);
