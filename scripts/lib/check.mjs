// Shared checks for translation files: same shape as the Indonesian source file.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const DATA = path.join(ROOT, "data");
export const SOURCE_LANGUAGE = "ind";
export const QURAN_PLACEHOLDER = "__QURAN__";
export const readJson = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
export const translationPath = (code, collection) => path.join(DATA, "translations", code, `${collection}.json`);
const isText = (v) => typeof v === "string" && v.trim().length > 0;

/** Problems with data/translations/<code>/<collection>.json, compared with the Indonesian file. */
export function checkTranslation(code, collection, { allowPlaceholder = true } = {}) {
  const file = translationPath(code, collection);
  if (!fs.existsSync(file)) return [`${code}/${collection}: missing file`];
  const ref = readJson(translationPath(SOURCE_LANGUAGE, collection));
  let t;
  try { t = readJson(file); } catch (e) { return [`${code}/${collection}: invalid JSON: ${e.message}`]; }
  const errors = [];
  const err = (m) => errors.push(`${code}/${collection}: ${m}`);
  if (t.collection !== collection) err(`collection is ${t.collection}, expected ${collection}`);
  if (t.language !== code) err(`language is ${t.language}, expected ${code}`);
  for (const k of ["title", "introduction"]) if (!isText(t[k])) err(`${k} is empty`);
  for (const k of Object.keys(ref.times)) if (!isText(t.times?.[k])) err(`times.${k} is empty`);
  const want = Object.keys(ref.items);
  const got = Object.keys(t.items ?? {});
  for (const id of want) if (!got.includes(id)) err(`missing item ${id}`);
  for (const id of got) if (!want.includes(id)) err(`unknown item ${id}`);
  if (want.join() !== got.filter((id) => want.includes(id)).join()) err(`items are not in the same order as ${SOURCE_LANGUAGE}`);
  for (const id of want) {
    const a = ref.items[id], b = t.items?.[id];
    if (!b) continue;
    for (const k of Object.keys(a)) if (!isText(b[k])) err(`${id}.${k} is missing or empty`);
    for (const k of Object.keys(b)) if (!(k in a)) err(`${id}.${k} is not in ${SOURCE_LANGUAGE}`);
    if (!allowPlaceholder && b.translation === QURAN_PLACEHOLDER) err(`${id}.translation is still ${QURAN_PLACEHOLDER}: run scripts/fill-quran.mjs`);
  }
  return errors;
}
