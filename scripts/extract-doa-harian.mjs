// Build the `doa-harian` collection (Arabic base + Indonesian source translation) from the
// almanhaj.or.id articles saved in references/doa-harian/. Every Arabic text, translation,
// note and reference is cut from those articles by line number; nothing is retyped. The few
// typo fixes are listed in FIXES and in ATTRIBUTION.md.
//
// Usage: node scripts/extract-doa-harian.mjs [--write]

import fs from "node:fs";
import path from "node:path";
import { DATA, ROOT } from "./lib/check.mjs";

const REFS = path.join(ROOT, "references", "doa-harian");
const write = process.argv.includes("--write");

// ---- article text ---------------------------------------------------------------------------

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", hellip: "…", raquo: "»", laquo: "«", larr: "←", rarr: "→" };
const decode = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) =>
    e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENTITIES[e] ?? m);

const articles = {};
for (const f of fs.readdirSync(REFS).filter((f) => f.endsWith(".html"))) {
  const id = f.split("-")[0];
  const html = fs.readFileSync(path.join(REFS, f), "utf8");
  const i = html.indexOf("entry-content");
  let b = html.slice(i, html.indexOf("</article", i));
  b = b.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<script[\s\S]*?<\/script>/g, "");
  b = b.replace(/<(br|\/p|\/h\d|\/li|\/div)[^>]*>/g, "\n").replace(/<[^>]+>/g, "");
  b = decode(b).replace(/\.u[0-9a-f]{32}[^\n]*/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n\s*\n+/g, "\n").replace('entry-content">', "");
  const lines = b.split("\n");
  const notes = {};
  const start = lines.indexOf("Footnote");
  for (const l of lines.slice(start + 1)) {
    const m = l.match(/^\[(\d+)\]\s*(.+)$/);
    if (m) notes[m[1]] = m[2].replace(/\s+/g, " ").replace(/\s+([,.:])/g, "$1").trim();
  }
  articles[id] = { file: f, url: `https://almanhaj.or.id/${f}`, lines, notes };
}

const problems = [];
const line = (a, n) => {
  const t = articles[a]?.lines[n - 1];
  if (t === undefined) throw new Error(`${a}:${n} does not exist`);
  return t.replace(/\s+/g, " ");
};
const cut = (s, from, to, where) => {
  let a = 0, b = s.length;
  if (from) { a = s.indexOf(from); if (a < 0) throw new Error(`${where}: "${from}" not found`); }
  if (to) { b = s.indexOf(to, a); if (b < 0) throw new Error(`${where}: "${to}" not found`); }
  return s.slice(a, b);
};

// Only the words to say: drop the collector line (أخرجه…), Qur'an citations [..] and verse numbers.
function arabic(a, n, { from, to } = {}) {
  let s = cut(line(a, n), from, to, `${a}:${n}`);
  s = s.replace(/\s*[–-]?\s*(أخرجه|رواه|رَوَاهُ)[\s\S]*$/, "");
  s = s.replace(/\[[^\]]*\]/g, "").replace(/\s[٠-٩]+(?=\s)/g, "");
  return s.replace(/\s+/g, " ").replace(/[\s.]+$/, "").trim();
}

// The meaning as the source gives it, without the collector, footnote mark or framing quotes.
function meaning(a, n, { from, to } = {}) {
  let s = cut(line(a, n), from, to, `${a}:${n}`);
  s = s.replace(/\s*(H\.\s?R\.?|HR\.?|Muttafaq)\s[\s\S]*$/, "").replace(/\[\d+\]/g, "");
  s = unwrap(s.replace(/\s+/g, " ").replace(/\s+([,.;:!?])/g, "$1"));
  return s[0].toUpperCase() + s.slice(1) + ".";
}

// Drop framing quotes, an outer pair of parentheses, and a parenthesis left without its pair.
function unwrap(s) {
  const count = (c) => s.split(c).length - 1;
  for (let before = ""; before !== s; ) {
    before = s;
    s = s.replace(/^[\s“”"]+/, "").replace(/[\s“”",.!]+$/, "");
    if (s.startsWith("(") && s.endsWith(")") && closing(s) === s.length - 1) s = s.slice(1, -1);
    else if (s.endsWith(")") && count(")") > count("(")) s = s.slice(0, -1);
    else if (s.startsWith("(") && count("(") > count(")")) s = s.slice(1);
  }
  return s;
}
const closing = (s) => {
  for (let i = 0, depth = 0; i < s.length; i++) {
    if (s[i] === "(") depth++;
    else if (s[i] === ")" && --depth === 0) return i;
  }
  return -1;
}

const text = (a, n, from, to) => cut(line(a, n), from, to, `${a}:${n}`).replace(/\s+/g, " ").replace(/[\s:,]+$/, "").trim();

// ---- the collection -------------------------------------------------------------------------

const CATEGORIES = [
  ["tidur", "Tidur dan bangun tidur"],
  ["makan", "Makan"],
  ["pakaian", "Berpakaian"],
  ["kamar-kecil", "Masuk dan keluar W.C"],
  ["rumah", "Keluar rumah"],
  ["masjid", "Masjid dan azan"],
  ["bepergian", "Bepergian"],
  ["alam", "Bulan sabit, awan, hujan dan angin"],
  ["bersin", "Bersin"],
  ["sakit", "Sakit dan musibah orang lain"],
  ["kesulitan", "Kesulitan dan musibah"],
  ["majelis", "Majelis dan pergaulan"],
];

// [id, category, title, article, arabic line (+cut), meaning line (+cut), footnote, extra]
const I = (id, category, title, art, ar, tr, fn, extra = {}) => ({ id, category, title, art, ar, tr, fn, ...extra });
const ITEMS = [
  I("tidur-mengibas", "tidur", "Mengibas tempat tidur lalu berdoa", "84783", [41], [42], 11, { notes: [40, "Apabila salah", ", kemudian dia"] }),
  I("tidur-sisi-kanan", "tidur", "Berbaring di sisi kanan", "84783", [47], [48, { to: " jika engkau mati" }], 13, { notes: [46, "bila engkau", " dan ucapkan"] }),
  I("tidur-1", "tidur", "Doa hendak tidur (1)", "84783", [51], [52], 14),
  I("tidur-2", "tidur", "Doa hendak tidur (2)", "84783", [53], [54], 15),
  I("tidur-3", "tidur", "Doa hendak tidur (3)", "84783", [55], [56], 16),
  I("tidur-4", "tidur", "Doa hendak tidur (4)", "84783", [57], [58], 17),
  I("tidur-5", "tidur", "Doa hendak tidur (5)", "84783", [61], [62], 18, { notes: [60, "meletakkan", " kemudian"] }),
  I("tidur-6", "tidur", "Doa hendak tidur (6)", "84783", [65], [66], 19),
  I("tidur-7", "tidur", "Doa hendak tidur (7)", "84783", [70], [71], 20),
  I("bangun-tidur-1", "tidur", "Doa bangun tidur (1)", "84783", [73], [74], 20),
  I("bangun-tidur-2", "tidur", "Doa bangun tidur (2)", "84783", [77], [78], 21),
  I("terbangun-malam", "tidur", "Doa bila terbangun di tengah malam", "84783", [85], [86, { to: "” atau" }], 23),

  I("lupa-bismillah", "makan", "Bila lupa membaca bismillah", "85574", [12, { from: "بِاسْمِ الله فِي", to: "، فَإ" }], [14, { to: " dengan demikain" }], 2),
  I("selesai-makan", "makan", "Doa sesudah makan", "84301", [6], [7], 1),

  I("berpakaian", "pakaian", "Doa berpakaian", "84301", [9], [10, { to: " Niscaya" }], 1),
  I("pakaian-baru", "pakaian", "Doa memakai pakaian baru", "84301", [14], [15], 2),
  I("pakaian-baru-orang-lain", "pakaian", "Doa untuk orang yang berpakaian baru", "84301", [17], [18], 2),

  I("masuk-wc", "kamar-kecil", "Doa masuk W.C", "84301", [37], [38], 7),
  I("keluar-wc", "kamar-kecil", "Doa keluar dari W.C", "84301", [42], [43], 8),

  I("keluar-rumah-1", "rumah", "Doa keluar rumah (1)", "84301", [27], [29], 5),
  I("keluar-rumah-2", "rumah", "Doa keluar rumah (2)", "84301", [32], [33, { to: " akan dikatakan" }], 6),

  I("menuju-masjid", "masjid", "Doa saat berjalan menuju masjid", "84301", [47], [48], 9),
  I("masuk-masjid-1", "masjid", "Doa masuk masjid (1)", "84301", [52], [53], 10),
  I("masuk-masjid-2", "masjid", "Doa masuk masjid (2)", "84301", [56], [57], 11),
  I("keluar-masjid", "masjid", "Doa keluar masjid", "84301", [59], [60], 11),
  I("sesudah-azan-1", "masjid", "Doa sesudah mendengar azan (1)", "84301", [72], [73, { to: ", niscaya" }], 14),
  I("sesudah-azan-2", "masjid", "Doa sesudah mendengar azan (2)", "84301", [76], [77, { to: ", niscaya" }], 15),

  I("melepas-musafir", "bepergian", "Doa orang yang mukim untuk orang yang akan bepergian", "85425", [8], [9], 2),
  I("pamit-musafir", "bepergian", "Doa orang yang akan bepergian kepada orang yang ditinggal", "85425", [13], [14], 3),
  I("naik-kendaraan-1", "bepergian", "Doa naik kendaraan (1)", "85425", [32], [33, { to: " kemudian dia" }], 9, { quran: { chapter: 43, verses: [13, 14] }, notes: [33, "kemudian dia", "kemudian mengucapkan"] }),
  I("naik-kendaraan-2", "bepergian", "Doa naik kendaraan (2)", "85425", [34], [35, { to: " , …" }], 9),
  I("doa-safar", "bepergian", "Doa safar", "85425", [39], [41], 10),
  I("pulang-safar", "bepergian", "Doa pulang dari safar", "85425", [43], [44], 10, { notes: [42] }),
  I("singgah", "bepergian", "Doa bila singgah di suatu tempat", "85420", [11], [12, { to: ", niscaya" }], 3),
  I("menjelang-subuh-safar", "bepergian", "Doa musafir saat menjelang subuh", "85420", [16], [17], 4),
  I("kendaraan-tersandung", "bepergian", "Doa bila kendaraannya tersandung", "85420", [19], [20], 5),
  I("melihat-perkampungan", "bepergian", "Doa melihat sebuah perkampungan", "85420", [24], [25], 6),
  I("kembali-haji", "bepergian", "Doa saat kembali dari perjalanan haji dan lainnya", "85420", [38], [39], 10),

  I("melihat-hilal", "alam", "Doa saat melihat bulan sabit", "84301", [65], [66], 12),
  I("melihat-awan", "alam", "Doa saat melihat awan", "84279", [58], [59], 16),
  I("hujan-turun", "alam", "Doa saat hujan turun", "84279", [61], [62], 16, { count_note: [63, null, ". jika"] }),
  I("angin-kencang", "alam", "Doa saat angin bertiup kencang", "84279", [67], [68], 17),

  I("bersin", "bersin", "Ucapan orang yang bersin", "84523", [11, { from: "الحَمْدُ للهِ", to: "، وَلْيَقُلْ" }], ["84783", 74, { to: ", yang" }], 4, { notes: [12, "Bila salah", ". HR"] }),
  I("menjawab-bersin", "bersin", "Jawaban untuk orang yang bersin", "84523", [11, { from: "يَرْحَمُكَ الله", to: "، فإَذِاَ" }], [20, { to: "”, ternyata" }], 4),
  I("balasan-bersin", "bersin", "Balasan orang yang bersin", "84523", [11, { from: "يَهْدِيكُمُ", to: "». أخرجه" }], [22], 4),

  I("melihat-musibah", "sakit", "Doa bila melihat orang terkena musibah atau sakit", "84279", [15], [16, { to: " Dia tidak" }], 4),
  I("menjenguk-1", "sakit", "Doa untuk orang sakit saat menjenguk (1)", "84509", [24], [26, { to: ", melainkan" }], 7, { count: 7, notes: [23, "Siapa menjenguk", ":"] }),
  I("menjenguk-2", "sakit", "Doa untuk orang sakit saat menjenguk (2)", "84509", [29], [30], 8),
  I("menjenguk-3", "sakit", "Doa untuk orang sakit saat menjenguk (3)", "84509", [33], [34], 9),
  I("menjenguk-4", "sakit", "Doa untuk orang sakit saat menjenguk (4)", "84509", [37], [38], 10),
  I("sakit-sendiri", "sakit", "Doa orang yang merasakan sakit di tubuhnya", "84509", [53], [54], 14, { count: 7, notes: [52, "Letakkan", ", dan ucapkan 7x"] }),

  I("kesulitan-1", "kesulitan", "Doa saat kesulitan (1)", "84289", [5], [6], 1),
  I("kesulitan-2", "kesulitan", "Doa saat kesulitan (2)", "84289", [11], [12], 3),
  I("takut", "kesulitan", "Doa apabila takut terhadap sesuatu", "84289", [17], [18], 4),
  I("gundah", "kesulitan", "Doa saat gundah gulana", "84289", [22], [23, { to: "“. melainkan" }], 5),
  I("hutang", "kesulitan", "Doa orang yang tak mampu membayar hutangnya", "84289", [60], [61], 13),
  I("sedih", "kesulitan", "Doa berlindung dari keluh kesah dan rasa sedih", "84289", [65], [66], 14),
  I("musibah", "kesulitan", "Ucapan orang yang ditimpa musibah", "84289", [73], [74, { to: ", melainkan" }], 15),
  I("marah", "kesulitan", "Ucapan saat marah", "84289", [83], [84, { to: " niscaya" }], 16),

  I("kafaratul-majelis", "majelis", "Doa saat bubar dari suatu majelis", "84279", [10], [11, { to: ", melainkan" }], 3),
  I("berterima-kasih", "majelis", "Ucapan kepada orang yang telah berbuat baik kepadamu", "84279", [34], [35, { to: ", maka" }], 10),
  I("membalas-pinjaman", "majelis", "Doa saat membayar pinjaman", "84279", [38], [39, { to: ", sesungguhnya" }], 11),
  I("dipuji", "majelis", "Doa orang yang dipuji", "84279", [80], [81], 20),
];

// Typos in the articles, fixed here and listed in ATTRIBUTION.md: [item, field, wrong, right].
const FIXES = [
  ["berpakaian", "arabic", "مِن ْ", "مِنْ"],
  ["tidur-3", "arabic", "\u0640", ""],
  ["tidur-3", "arabic", "وََأَنْتَ", "وَأَنْتَ"],
  ["hujan-turun", "arabic", "سَيْيَا", "صَيِّبًا"],
  ["tidur-mengibas", "translation", "perilaharalah", "peliharalah"],
  ["tidur-sisi-kanan", "translation", "hadapakan", "hadapkan"],
  ["tidur-4", "translation", "lamgit", "langit"],
  ["lupa-bismillah", "translation", "dan dia akhir", "dan di akhir"],
  ["keluar-rumah-1", "translation", "dari dari", "dari"],
  ["naik-kendaraan-1", "translation", "Segal puji", "Segala puji"],
  ["naik-kendaraan-1", "translation", "kami kami", "kami"],
  ["doa-safar", "translation", "kami kami", "kami"],
  ["dipuji", "reference", "Adabuk mufrad", "Adabul Mufrad"],
];

// ---- build ----------------------------------------------------------------------------------

const base = [];
const ind = {};
const used = new Set();
ITEMS.forEach((it, i) => {
  const a = articles[it.art];
  if (!a) throw new Error(`${it.id}: no article ${it.art}`);
  const [an, aopt] = it.ar;
  const [tArt, tn, topt] = typeof it.tr[0] === "string" ? it.tr : [it.art, ...it.tr];
  const ref = a.notes[String(it.fn)];
  if (!ref) problems.push(`${it.id}: footnote ${it.fn} missing in ${it.art}`);
  const out = { title: it.title, translation: meaning(tArt, tn, topt) };
  if (it.count_note) out.count_note = text(it.art, ...it.count_note);
  if (it.notes) out.notes = text(it.art, ...it.notes);
  out.reference = ref;
  const item = { number: i + 1, id: it.id, category: it.category, time: ["daily"], count: it.count ?? 1, ...(it.quran && { quran: it.quran }), arabic: arabic(it.art, an, aopt), source: a.url };
  for (const [id, field, wrong, right] of FIXES) {
    if (id !== it.id) continue;
    const obj = field === "arabic" ? item : out;
    if (!obj[field].includes(wrong)) problems.push(`${id}: fix "${wrong}" not found in ${field}`);
    obj[field] = obj[field].replaceAll(wrong, right);
    used.add(`${id}/${wrong}`);
  }
  if ((out.translation.match(/\(/g) ?? []).length !== (out.translation.match(/\)/g) ?? []).length) problems.push(`${it.id}: unbalanced parentheses in translation`);
  if (/[a-z]/i.test(item.arabic)) problems.push(`${it.id}: Latin letters in arabic`);
  base.push(item);
  ind[it.id] = out;
});
for (const [id, , wrong] of FIXES) if (!used.has(`${id}/${wrong}`)) problems.push(`fix for unknown item ${id}`);

const first = articles["84301"];
const collection = {
  id: "doa-harian",
  source: {
    title: "Ringkasan Fiqih Islam: Fiqih Al-Qur'an dan Sunnah (Keutamaan Amal, Adab, Dzikir dan Doa-Doa)",
    author: "Muhammad bin Ibrahim at-Tuwaijri",
    book: "Mukhtashar al-Fiqh al-Islami",
    translator: "Tim Indonesia islamhouse.com: Eko Haryanto Abu Ziyad dan Mohammad Latif Lc.",
    publisher: "IslamHouse.com, 2012",
    url: first.url,
    articles: [...new Set(ITEMS.map((it) => articles[it.art].url))],
    retrieved: "2026-12-11",
  },
  categories: CATEGORIES.map(([id]) => ({ id })),
  items: base,
};
const translation = {
  collection: "doa-harian",
  language: "ind",
  title: "Doa Harian",
  times: { daily: "Setiap hari, kapan saja" },
  introduction: first.lines[1].trim(),
  categories: Object.fromEntries(CATEGORIES),
  items: ind,
};

if (process.env.DUMP) fs.writeFileSync(process.env.DUMP, JSON.stringify({ collection, translation }, null, 1));
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
if (write) {
  fs.writeFileSync(path.join(DATA, "collections", "doa-harian.json"), JSON.stringify(collection, null, 2) + "\n");
  fs.writeFileSync(path.join(DATA, "translations", "ind", "doa-harian.json"), JSON.stringify(translation, null, 2) + "\n");
}
console.log(`ok: ${base.length} items in ${CATEGORIES.length} categories from ${collection.source.articles.length} articles${write ? " (written)" : ""}`);
