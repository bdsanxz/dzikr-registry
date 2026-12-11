// Write the Latin reading of every doa-harian item into data/collections/doa-harian.json,
// right after its Arabic, using the rules in scripts/lib/transliterate.mjs. Rerun after
// changing a rule or the Arabic; the output depends only on the Arabic.
//
// Usage: node scripts/transliterate.mjs [collection-id ...]   (default: doa-harian)

import fs from "node:fs";
import path from "node:path";
import { DATA, readJson } from "./lib/check.mjs";
import { transliterate } from "./lib/transliterate.mjs";

const ids = process.argv.slice(2).length ? process.argv.slice(2) : ["doa-harian"];
for (const id of ids) {
  const file = path.join(DATA, "collections", `${id}.json`);
  const c = readJson(file);
  c.items = c.items.map((it) => {
    const out = {};
    for (const [k, v] of Object.entries(it)) {
      if (k === "latin") continue;
      out[k] = v;
      if (k === "arabic") out.latin = transliterate(v);
    }
    return out;
  });
  fs.writeFileSync(file, JSON.stringify(c, null, 2) + "\n");
  console.log(`${id}: ${c.items.length} items transliterated`);
}
