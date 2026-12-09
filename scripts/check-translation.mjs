// Check that one translation file has the same shape as the Indonesian source file:
// same collection, same item ids, the same fields on each item, and no empty text.
//
// Usage: node scripts/check-translation.mjs <language-code> [collection]   e.g. eng pagi-petang

import { checkTranslation } from "./lib/check.mjs";

const [code, collection = "pagi-petang"] = process.argv.slice(2);
if (!code) { console.error("usage: node scripts/check-translation.mjs <language-code> [collection]"); process.exit(2); }
const errors = checkTranslation(code, collection);
if (errors.length) { console.error(`${code}: ${errors.length} problem(s)\n` + errors.join("\n")); process.exit(1); }
console.log(`${code}: ok`);
