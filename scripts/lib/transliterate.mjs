// Rule-based Latin transliteration of vowelled Arabic, in the style of Indonesian prayer
// books: long vowels doubled (aa, ii, uu), sy/sh/dh/th/zh/dz/ts/kh/gh for the letters
// Indonesian lacks, ' for 'ain and inner hamza, the article with a hyphen (al-hamdu,
// wal-ardhi, minasy-syaithaanir-rajiim), alif wasla dropped after a vowel, tanwin read in
// full, and fatha after ص ض ط ظ written o (wadho'tu, ash-sholaah).
//
// It reads only the harakat already in the text and never guesses a missing vowel, except
// for the few unvowelled words in UNVOWELLED. Same input, same output: a reviewer fixes a
// rule here, never a single line of output.

const FATHA = "َ", DAMMA = "ُ", KASRA = "ِ";
const FATHATAN = "ً", DAMMATAN = "ٌ", KASRATAN = "ٍ";
const SHADDA = "ّ";
const SUKUNS = ["ْ", "ۡ"];
const DAGGER = "ٰ", MADDA = "ٓ", SMALL_WAW = "ۥ", SMALL_YA = "ۦ";
const WASLA = "ٱ", ALIF = "ا", TATWEEL = "ـ";
const VOWEL_MARKS = [FATHA, DAMMA, KASRA, FATHATAN, DAMMATAN, KASRATAN];
const MARKS = new Set([...VOWEL_MARKS, SHADDA, ...SUKUNS, DAGGER, MADDA, SMALL_WAW, SMALL_YA, "ٔ", "ٕ"]);

const CONSONANT = {
  "ب": "b", "ت": "t", "ث": "ts", "ج": "j", "ح": "h", "خ": "kh", "د": "d", "ذ": "dz",
  "ر": "r", "ز": "z", "س": "s", "ش": "sy", "ص": "sh", "ض": "dh", "ط": "th", "ظ": "zh",
  "ع": "'", "غ": "gh", "ف": "f", "ق": "q", "ك": "k", "ل": "l", "م": "m", "ن": "n",
  "ه": "h", "و": "w", "ي": "y", "ى": "y", "ة": "t",
  "ء": "'", "أ": "'", "إ": "'", "ؤ": "'", "ئ": "'", "آ": "'",
};
const HEAVY = new Set(["ص", "ض", "ط", "ظ"]);
const SUN = new Set(["ت", "ث", "د", "ذ", "ر", "ز", "س", "ش", "ص", "ض", "ط", "ظ", "ل", "ن"]);
const HAMZA = new Set(["ء", "أ", "إ", "ؤ", "ئ", "آ"]);
const PREFIX = new Set(["و", "ف", "ب", "ل", "ك"]);
const PUNCT = { "،": ",", "؛": ";", "؟": "?", ".": ".", "!": "!", ":": ":" };

/** Whole words that the source prints without harakat. */
const UNVOWELLED = { "باسم": "bismi", "بسم": "bismi" };
/** Words the source spells without the dagger alif that every reading has. */
const SPELLING = { "إِلَهَ": "ilaaha" };

/** Letters of one word, each with the marks typed after it. */
function letters(raw) {
  const ls = [];
  for (const ch of raw) {
    if (ch === TATWEEL) continue;
    if (MARKS.has(ch)) { if (ls.length) ls[ls.length - 1].marks.push(ch); continue; }
    ls.push({ ch, marks: [] });
  }
  // Lam-alif: the lam's harakat are often typed after the alif (لاَ, إِلاَّ). Give them back to the lam.
  for (let i = 1; i < ls.length; i++) {
    const a = ls[i], l = ls[i - 1];
    if (a.ch === ALIF && l.ch === "ل" && l.marks.length === 0 && a.marks.length) {
      l.marks = a.marks.filter((m) => m !== MADDA);
      a.marks = a.marks.filter((m) => m === MADDA);
    }
  }
  // A final ي or و carrying the vowel of a bare letter before it (لْيِ for لِي).
  const n = ls.length;
  if (n >= 2 && ["ي", "و"].includes(ls[n - 1].ch) && ls[n - 2].marks.length === 0) {
    const m = ls[n - 1].marks;
    if (m.length === 1 && [KASRA, DAMMA].includes(m[0])) { ls[n - 2].marks = m; ls[n - 1].marks = []; }
  }
  return ls;
}

const vowel = (l) => l?.marks.find((m) => VOWEL_MARKS.includes(m));
const sukun = (l) => !!l?.marks.some((m) => SUKUNS.includes(m));
const shadda = (l) => !!l?.marks.includes(SHADDA);
const bare = (l) => !!l && !vowel(l) && !shadda(l) && !sukun(l);
const isAlif = (l) => l && (l.ch === ALIF || l.ch === WASLA);
const say = (v, heavy) =>
  v === FATHA ? (heavy ? "o" : "a") : v === DAMMA ? "u" : v === KASRA ? "i" :
  v === FATHATAN ? (heavy ? "on" : "an") : v === DAMMATAN ? "un" : v === KASRATAN ? "in" : "";

/** The lam of Allah (لّ followed by ه): its index or -1. */
const allahAt = (ls, i) =>
  ls[i]?.ch === "ل" && ls[i + 1]?.ch === "ه" &&
  (ls.length === i + 2 || (ls[i + 2]?.ch === "م" && ls.length === i + 3)) ? i : -1;

/** An article starts at i: alif (wasla, bare or with its own fatha) and a lam without vowel or shadda. */
function articleAt(ls, i) {
  const a = ls[i], l = ls[i + 1], x = ls[i + 2];
  if (!isAlif(a) || !l || l.ch !== "ل" || vowel(l) || shadda(l) || !x) return false;
  if (a.ch === ALIF && !bare(a) && !sukun(a) && vowel(a) !== FATHA) return false;
  return true;
}

/**
 * One word to Latin. `afterVowel`: the word before ends in a vowel, so a wasla here is silent.
 * Returns the text and whether it starts with a silent wasla (to join the word before).
 */
function word(raw, afterVowel) {
  if (UNVOWELLED[raw]) return { text: UNVOWELLED[raw], joins: false };
  if (SPELLING[raw]) return { text: SPELLING[raw], joins: false };
  if (raw === "الله") return afterVowel ? { text: "llaah", joins: true } : { text: "Allaah", joins: false };
  const ls = letters(raw);
  let s = "";
  let joins = false;
  let i = 0;

  const article = (at, prefixed) => {
    // Returns the index after the article and appends its Latin.
    const x = ls[at + 2];
    if (allahAt(ls, at + 2) >= 0) {
      // Allaah / Allaahumma / billaahi / wallaahu.
      s += prefixed || afterVowel ? "llaah" : "Allaah";
      const k = at + 3; // the ه
      s += say(vowel(ls[k]), false);
      return k + 1;
    }
    s += prefixed || afterVowel ? "" : "a";
    if (SUN.has(x.ch) && shadda(x)) {
      s += (prefixed || afterVowel ? (prefixed ? "" : "") : "") + CONSONANT[x.ch] + "-";
      // The sun letter itself follows without doubling.
      x.marks = x.marks.filter((m) => m !== SHADDA);
    } else {
      s += "l-";
    }
    if (HAMZA.has(x.ch)) x.hamzaAfterArticle = true;
    return at + 2;
  };

  if (articleAt(ls, 0)) {
    i = article(0, false);
    joins = afterVowel;
  } else if (isAlif(ls[0]) && bare(ls[0]) && ls[1] && (sukun(ls[1]) || bare(ls[1]))) {
    // A wasla before a vowelless letter (اِغْفِرْ written without its mark): i when first.
    if (!afterVowel) s += vowel(ls[2]) === DAMMA ? "u" : "i";
    joins = afterVowel;
    i = 1;
  } else if (isAlif(ls[0]) && (bare(ls[0]) || sukun(ls[0])) && ls[1]?.ch === "ل" && shadda(ls[1])) {
    if (!afterVowel) s += "a";
    joins = afterVowel;
    i = 1;
  } else if (ls[0]?.ch === WASLA) {
    if (!afterVowel) s += vowel(ls[2]) === DAMMA ? "u" : "i";
    joins = afterVowel;
    i = 1;
  } else if (ls[0]?.ch === "ل" && (vowel(ls[0]) === KASRA || bare(ls[0])) && allahAt(ls, 1) >= 0) {
    // لِلَّهِ: li + llaah.
    s += "lillaah" + say(vowel(ls[2]), false);
    i = 3;
  }

  for (; i < ls.length; i++) {
    const l = ls[i], prev = ls[i - 1], next = ls[i + 1];
    const v = vowel(l);

    // A one-letter prefix (wa, fa, bi, li, ka) before an article: wal-, fil-, bil-.
    if (i === 1 && PREFIX.has(prev.ch) && vowel(prev) && articleAt(ls, 1)) {
      i = article(1, true) - 1;
      continue;
    }
    // A prefix before a wasla verb or noun: faghfir, waj'al.
    if (i === 1 && PREFIX.has(prev.ch) && vowel(prev) && isAlif(l) && bare(l) && next && (sukun(next) || bare(next))) continue;
    // Prefix before a hamza: wa anta, wa alja'tu.
    if (i === 1 && ["و", "ف"].includes(prev.ch) && vowel(prev) === FATHA && ["أ", "إ"].includes(l.ch) && v) {
      s += " " + say(v, false);
      continue;
    }

    if (isAlif(l)) {
      if (l.marks.includes(MADDA)) { s += prev && vowel(prev) === FATHA ? "a" : "aa"; continue; }
      if (v) { s += say(v, false); continue; }
      if (prev && vowel(prev) === FATHA) { s += HEAVY.has(prev.ch) ? "o" : "a"; continue; }
      continue; // silent: after tanwin, the plural waw, or a wasla mid-word
    }
    if (l.ch === "ى" && !v) {
      // Long a after a fatha; a dagger alif on it gives the same long a, not a third a.
      if ((prev && vowel(prev) === FATHA) || l.marks.includes(DAGGER)) s += prev && HEAVY.has(prev.ch) ? "o" : "a";
      continue;
    }
    if (l.ch === "و" && !v && !shadda(l) && prev && vowel(prev) === DAMMA) { s += "u"; continue; }
    if (l.ch === "ي" && !v && !shadda(l) && prev && vowel(prev) === KASRA) { s += "i"; continue; }
    if (l.ch === "ة" && !v) { s += "h"; continue; }
    if (l.ch === "آ") { s += (s && !/[ -]$/.test(s) ? "'" : "") + "aa"; continue; }

    let c = CONSONANT[l.ch];
    if (c === undefined) { s += l.ch; continue; }
    if (HAMZA.has(l.ch) && (s === "" || / $/.test(s) || l.hamzaAfterArticle)) c = "";
    s += shadda(l) && c ? c + c : c;
    s += say(v, HEAVY.has(l.ch));
    if (!v && c === "" && i === 0 && !sukun(l)) s += l.ch === "إ" ? "i" : "a";
    if (l.marks.includes(DAGGER)) s += HEAVY.has(l.ch) ? "o" : "a";
    if (l.marks.includes(SMALL_WAW)) s += "u";
    if (l.marks.includes(SMALL_YA)) s += "i";
  }
  // Fatha with a vowelless waw or ya: au, ai (yauma, ilaika).
  s = s.replace(/([ao])w(?![aiuow])/g, "$1u").replace(/([ao])y(?![aiuoy])/g, "$1i");
  return { text: s, joins };
}

/** Transliterate a vowelled Arabic text. */
export function transliterate(arabic) {
  const tokens = arabic.replace(/ /g, " ").split(/(\s+|[،؛؟.!:])/u).filter((t) => t && !/^\s+$/.test(t));
  const parts = [];
  let afterVowel = false;
  let sentenceStart = true;
  for (const t of tokens) {
    if (t in PUNCT) {
      if (parts.length) parts[parts.length - 1] += PUNCT[t];
      if (t !== "،") sentenceStart = true;
      afterVowel = false;
      continue;
    }
    let { text, joins } = word(t, afterVowel && !sentenceStart);
    if (joins && /^llaahumma/.test(text)) { text = "A" + text; joins = false; }
    if (joins && parts.length) {
      // A long vowel before a silent wasla is read short: fii al-ardhi -> fil-ardhi.
      parts[parts.length - 1] = parts[parts.length - 1].replace(/(aa|ii|uu)$/, (m) => m[0]) + text;
    } else {
      parts.push(sentenceStart && text ? text[0].toUpperCase() + text.slice(1) : text);
    }
    afterVowel = /[aiuo]$/.test(parts[parts.length - 1]);
    sentenceStart = false;
  }
  return parts.join(" ").replace(/\s+([,.;!?:])/g, "$1").replace(/,+/g, ",").trim();
}
