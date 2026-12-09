# dzikr-registry

[![License: CC BY 4.0](https://img.shields.io/badge/License-CC_BY_4.0-lightgrey.svg)](https://creativecommons.org/licenses/by/4.0/)

Dzikir and du'a collections as plain JSON, ready to use as **local assets**. No API calls at runtime. The sister project of [quran-registry](https://github.com/bdsanxz/quran-registry).

## Collections

| id | Title | Items | Languages | Source |
|---|---|---|---|---|
| `pagi-petang` | Dzikir Pagi dan Petang | 25 | Indonesian | [almanhaj.or.id](https://almanhaj.or.id/11518-dzikir-pagi-dan-petang.html), from *Do'a dan Wirid* by Yazid bin 'Abdul Qadir Jawas |

## Download

Each [release](https://github.com/bdsanxz/dzikr-registry/releases/latest) has:

| Asset | Contents |
|---|---|
| `dzikr-all.zip` | `collections.json` (index) and every collection |
| `dzikr-<id>.zip` | `collections.json` and one collection, for example `dzikr-pagi-petang.zip` |
| `registry.json` | Every asset with its URL, size, sha256 and collection info |

```bash
TAG=v0.1.0
BASE=https://github.com/bdsanxz/dzikr-registry/releases/download/$TAG
mkdir -p assets/dzikr && cd assets/dzikr
curl -sSLO "$BASE/dzikr-all.zip" && unzip -oq dzikr-all.zip && rm dzikr-all.zip
```

Result:

```
assets/dzikr/
  collections.json
  collections/pagi-petang.json
```

## Data format

**`collections.json`**: `[{ id, title, file, source, items, languages }]`.

**`collections/<id>.json`**:

```jsonc
{
  "id": "pagi-petang",
  "title": { "ind": "Dzikir Pagi dan Petang" },
  "times": { "morning": { "ind": "Antara Shubuh hingga terbit matahari" }, "evening": { ... }, "daily": { ... } },
  "source": { "title", "author", "book", "publisher", "url", "published", "retrieved" },
  "introduction": { "ind": "..." },
  "items": [
    {
      "number": 2,
      "id": "ayat-kursi",
      "title": { "ind": "Ayat Kursi" },
      "time": ["morning", "evening"],
      "count": 1,
      "quran": { "chapter": 2, "verses": [255, 255] },
      "arabic": "اللَّهُ لاَ إِلَهَ إِلاَّ هُوَ ...",
      "translations": { "ind": "Allah tidak ada Ilah ..." },
      "virtue": { "ind": "Barangsiapa yang membaca ayat ini ketika pagi hari ..." },
      "reference": "Mustadrak Al-Hakim 1/562, ..."
    }
  ]
}
```

| Field | Meaning |
|---|---|
| `time` | When to read it: any of `morning`, `evening`, `daily` |
| `count` | How many times to read it each time |
| `count_note` | When the count has an alternative, e.g. "1x pagi dan sore, atau 10x setiap hari" |
| `group` | Links a morning form with its evening form (e.g. أَصْبَحْنَا / أَمْسَيْنَا). Show the one that fits the time |
| `quran` | For Qur'an passages: chapter and verse range, matching [quran-registry](https://github.com/bdsanxz/quran-registry) |
| `basmalah` | `true` when the passage is a surah read with the basmalah before it (not included in `arabic`) |
| `intro` | A short lead-in line from the source, e.g. "Ketika pagi, Rasulullah ﷺ membaca:" |
| `virtue` | The fadhilah, when the source gives one |
| `reference` | Takhrij (hadith sources and grading) |
| `notes` | Further explanation from the source |

Localized fields are objects keyed by ISO 639-3 code (`ind`, `eng`, …), like edition names in quran-registry, so more translations can be added without changing the shape. Translations and transliterations are not included yet for languages other than Indonesian.

```js
import pagiPetang from "./assets/dzikr/collections/pagi-petang.json" with { type: "json" };

const time = new Date().getHours() < 12 ? "morning" : "evening";
const list = pagiPetang.items.filter((it) => it.time.includes(time));
for (const it of list) console.log(`${it.number}. ${it.title.ind} (${it.count}x)\n${it.arabic}\n${it.translations.ind}\n`);
```

## Repository layout

```
data/collections.json          index of all collections
data/collections/*.json        every collection
registry.json                  asset list of the latest release
scripts/validate.mjs           check every collection, refresh counts in collections.json
scripts/build-release.mjs      build dist/*.zip + registry.json (runs validate first)
```

To update and release:

```bash
node scripts/validate.mjs --write
node scripts/build-release.mjs v0.1.0
gh release create v0.1.0 dist/*
```

## License

[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). You may use, share and modify this data, including commercially, **as long as you credit it**:

> Dzikr data: [dzikr-registry](https://github.com/bdsanxz/dzikr-registry) by bdsanxz, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Source: <the `source` of the collection you use>.

Every release zip contains `LICENSE` and [`ATTRIBUTION.md`](ATTRIBUTION.md). The Indonesian translations, virtues and takhrij come from each collection's source author, whose rights this license does not override; see [`ATTRIBUTION.md`](ATTRIBUTION.md).
