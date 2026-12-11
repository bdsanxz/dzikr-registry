# islamic-library-registry

_Formerly **dzikr-registry**. The repository was renamed in v0.4.0 when it grew into a library; old links redirect here._

[![License: CC BY 4.0](https://img.shields.io/badge/License-CC_BY_4.0-lightgrey.svg)](https://creativecommons.org/licenses/by/4.0/)

Dzikir and du'a collections as plain JSON, ready to use as **local assets**, in 14 languages. No API calls at runtime. This is the sister project of [quran-registry](https://github.com/bdsanxz/quran-registry) and is released per language the same way.

## Collections

| id | Title | Items | Source |
|---|---|---|---|
| `pagi-petang` | Dzikir Pagi dan Petang | 25 | [almanhaj.or.id](https://almanhaj.or.id/11518-dzikir-pagi-dan-petang.html), from *Do'a dan Wirid* by Yazid bin 'Abdul Qadir Jawas |
| `doa-harian` | Doa Harian, in 12 situations | 63 | [almanhaj.or.id](https://almanhaj.or.id/84301-dzikir-dalam-keadaan-biasa.html), from *Mukhtashar al-Fiqh al-Islami* by Muhammad bin Ibrahim at-Tuwaijri, Indonesian by the islamhouse.com team |

## Languages

| Code | Language | Translation | Qur'an passages from |
|---|---|---|---|
| `ind` | Indonesian | Source text of each collection | the source |
| `eng` | English | Machine, not yet reviewed | `eng-ummmuhammad` (Saheeh International) |
| `msa` | Malay | Machine, not yet reviewed | `msa-abdullahmuhamma` (Basmeih) |
| `urd` | Urdu | Machine, not yet reviewed | `urd-muhammadjunagar` (Junagarhi) |
| `tur` | Turkish | Machine, not yet reviewed | `tur-diyanetisleri` (Diyanet) |
| `ben` | Bengali | Machine, not yet reviewed | `ben-abubakrzakaria` (Abu Bakr Zakaria) |
| `fra` | French | Machine, not yet reviewed | `fra-muhammadhamidul` (Hamidullah) |
| `rus` | Russian | Machine, not yet reviewed | `rus-elmirkuliev` (Kuliev) |
| `zho` | Chinese (Simplified) | Machine, not yet reviewed | `zho-majian` (Ma Jian) |
| `spa` | Spanish | Machine, not yet reviewed | `spa-muhammadisagarc` (Isa García) |
| `deu` | German | Machine, not yet reviewed | `deu-asfbubenheimand` (Bubenheim & Elyas) |
| `hin` | Hindi | Machine, not yet reviewed | `hin-suhelfarooqkhan` (Suhel Farooq Khan) |
| `fas` | Persian | Machine, not yet reviewed | `fas-hussainansarian` (Ansarian) |
| `tha` | Thai | Machine, not yet reviewed | `tha-groupfromthesoc` |

Translations other than Indonesian were made by machine (Claude Haiku) from the Arabic, with the Indonesian as a guide, and have **not been reviewed** by a scholar or native speaker. `method` and `reviewed` in `languages.json` say so per language. Qur'an passages (Ayat Kursi, Al-Ikhlas, Al-Falaq, An-Nas, and Az-Zukhruf 43:13-14 in `doa-harian`) are not machine translated: they come from the published translation in quran-registry named above. Please have a translation checked before relying on it, and send corrections.

## Download

Each [release](https://github.com/bdsanxz/islamic-library-registry/releases/latest) has:

| Asset | Contents |
|---|---|
| `dzikr-base.zip` | `collections.json`, `languages.json` and `collections/*.json`: Arabic text, time and count of every item |
| `dzikr-<language>.zip` | `translations/<code>/*.json` for one language, e.g. `dzikr-indonesian.zip`, `dzikr-english.zip` |
| `dzikr-all.zip` | Everything above in one file |
| `registry.json` | Every asset with its URL, size, sha256 and language info |

Get the base plus the languages you want, and unzip them all into the same folder:

```bash
TAG=v0.3.0
BASE=https://github.com/bdsanxz/islamic-library-registry/releases/download/$TAG
mkdir -p assets/dzikr && cd assets/dzikr
for a in base indonesian english; do curl -sSLO "$BASE/dzikr-$a.zip" && unzip -oq "dzikr-$a.zip" && rm "dzikr-$a.zip"; done
```

Result:

```
assets/dzikr/
  collections.json
  languages.json
  collections/pagi-petang.json
  collections/doa-harian.json
  translations/ind/pagi-petang.json
  translations/ind/doa-harian.json
  translations/eng/pagi-petang.json
```

Language asset names are the language in lowercase with spaces and symbols replaced by hyphens: `dzikr-indonesian.zip`, `dzikr-malay.zip`, `dzikr-chinese-simplified.zip`, and so on. [`registry.json`](registry.json) lists all of them.

## Data format

**`collections/<id>.json`**: the language-neutral part of a collection.

```jsonc
{
  "id": "pagi-petang",
  "source": { "title", "author", "book", "publisher", "url", "published", "retrieved" },
  "items": [
    {
      "number": 2,
      "id": "ayat-kursi",
      "time": ["morning", "evening"],
      "count": 1,
      "quran": { "chapter": 2, "verses": [255, 255] },
      "arabic": "اللَّهُ لاَ إِلَهَ إِلاَّ هُوَ ..."
    }
  ]
}
```

| Field | Meaning |
|---|---|
| `time` | When to read it: any of `morning`, `evening`, `daily` |
| `count` | How many times to read it each time |
| `group` | Links a morning form with its evening form (e.g. أَصْبَحْنَا / أَمْسَيْنَا). Show the one that fits the time |
| `quran` | For Qur'an passages: chapter and verse range, matching [quran-registry](https://github.com/bdsanxz/quran-registry) |
| `basmalah` | `true` when the passage is a surah read with the basmalah before it (not included in `arabic`) |
| `category` | In collections that list `categories` (e.g. `doa-harian`): the situation the item belongs to. `categories` in the collection gives their order, the translation file their names |
| `source` | In `doa-harian`: the article the item was taken from |
| `latin` | In `doa-harian`: a Latin reading of `arabic` in Indonesian spelling (e.g. *Bismika rabbii wadho'tu janbii*). It is made by rule from the Arabic by `scripts/transliterate.mjs` and has not been checked by a person, so show it as an automatic transliteration |

**`translations/<code>/<id>.json`**: one language, with items keyed by item `id`:

```jsonc
{
  "collection": "pagi-petang",
  "language": "eng",
  "title": "Morning and Evening Remembrance",
  "times": { "morning": "...", "evening": "...", "daily": "..." },
  "introduction": "...",
  "categories": { "tidur": "Sleeping and waking" },
  "items": {
    "ayat-kursi": {
      "title": "Ayat al-Kursi",
      "translation": "Allah - there is no deity except Him, ...",
      "virtue": "Whoever recites this verse in the morning ...",
      "reference": "Mustadrak Al-Hakim 1/562, ..."
    }
  }
}
```

| Field | Meaning |
|---|---|
| `title` | Name of the item |
| `translation` | Meaning of the Arabic |
| `intro` | A short lead-in line, e.g. "In the morning, the Messenger of Allah ﷺ would say:" |
| `count_note` | When the count has an alternative, e.g. "1x morning and evening, or 10x every day" |
| `virtue` | The fadhilah, when the source gives one |
| `reference` | Takhrij (hadith sources and grading) |
| `notes` | Further explanation from the source |

**`languages.json`**: `[{ code, language, native, direction, translator, method, reviewed, quran_edition }]`. `method` is `source`, `machine` or `human`.

**`collections.json`**: `[{ id, title: { <code>: text }, file, source, items, languages }]`.

```js
import pagiPetang from "./assets/dzikr/collections/pagi-petang.json" with { type: "json" };
import eng from "./assets/dzikr/translations/eng/pagi-petang.json" with { type: "json" };

const time = new Date().getHours() < 12 ? "morning" : "evening";
for (const it of pagiPetang.items.filter((it) => it.time.includes(time))) {
  const t = eng.items[it.id];
  console.log(`${it.number}. ${t.title} (${it.count}x)\n${it.arabic}\n${t.translation}\n`);
}
```

## Repository layout

```
data/collections.json             index of all collections
data/languages.json               index of all languages
data/collections/*.json           Arabic text, time and count of every item
data/translations/<code>/*.json   one language
registry.json                     asset list of the latest release
scripts/check-translation.mjs     check one language file against the Indonesian source
scripts/extract-doa-harian.mjs    cut doa-harian from the saved articles in references/doa-harian/
scripts/fill-quran.mjs            fill Qur'an passages from quran-registry editions
scripts/validate.mjs              check everything, refresh collections.json
scripts/build-release.mjs         build dist/*.zip + registry.json (runs validate first)
```

To add a language: add it to `data/languages.json`, write `data/translations/<code>/<collection>.json` with the same item ids and fields as the Indonesian file (put `"__QURAN__"` as the translation of Qur'an passages), then:

```bash
node scripts/check-translation.mjs <code> <collection>
node scripts/fill-quran.mjs --quran-dir ../quran-registry/data
node scripts/validate.mjs --write
```

To release:

```bash
node scripts/build-release.mjs v0.3.0
gh release create v0.3.0 dist/*
```

## License

[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). You may use, share and modify this data, including commercially, **as long as you credit it**:

> Islamic library data: [islamic-library-registry](https://github.com/bdsanxz/islamic-library-registry) by bdsanxz, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Source: <the `source` of the collection you use>. Translation: <the `translator` of the language you use>.

Every release zip contains `LICENSE` and [`ATTRIBUTION.md`](ATTRIBUTION.md). The Indonesian translation, virtues and takhrij come from each collection's source author, whose rights this license does not override; see [`ATTRIBUTION.md`](ATTRIBUTION.md).
