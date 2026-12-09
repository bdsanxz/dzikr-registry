# Attribution

**dzikr-registry** by bdsanxz is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Source: https://github.com/bdsanxz/dzikr-registry

## How to credit

If you use this data in an app, website, book or dataset, include a credit like this one in your about page, credits screen, README or documentation:

> Dzikr data: [dzikr-registry](https://github.com/bdsanxz/dzikr-registry) by bdsanxz, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Source: <the `source` of the collection you use>. Translation: <the `translator` of the language you use>.

CC BY 4.0 requires you to:

1. **Credit** dzikr-registry with a link to this repository.
2. **Link to the license**: https://creativecommons.org/licenses/by/4.0/
3. **Say whether you changed the data**, for example "converted to SQLite" or "only the morning items".

## Upstream sources

Each collection names its source in its `source` field. The Arabic texts are from the Qur'an and the hadith. The Indonesian translations, virtues (`virtue`), takhrij (`reference`) and notes come from the source author, and their rights stay with that author and publisher. This license covers the structure and packaging of this repository and does not override those rights.

### Other languages

- Every language except Indonesian is a machine translation (Claude Haiku) of the Arabic, with the Indonesian as a guide, made for this repository. These translations have not been reviewed; `method` and `reviewed` in `languages.json` record this per language.
- Qur'an passages in those languages are not machine translated. They are copied from the edition named in `quran_edition` in `languages.json`, taken from [quran-registry](https://github.com/bdsanxz/quran-registry), which is based on [fawazahmed0/quran-api](https://github.com/fawazahmed0/quran-api). Please also credit that translator, as quran-registry asks.

### `pagi-petang`: Dzikir Pagi dan Petang

- Article: [Dzikir Pagi dan Petang](https://almanhaj.or.id/11518-dzikir-pagi-dan-petang.html), almanhaj.or.id, 26 April 2019.
- Author: Al-Ustadz Yazid bin 'Abdul Qadir Jawas.
- Book: *Do'a dan Wirid Mengobati Guna-guna dan Sihir Menurut Al-Qur'an dan As-Sunnah*, Pustaka Imam Syafi'i, Jakarta.

Changes from the article:

- Split into one item per dzikir, with time (`morning`, `evening`, `daily`), count, and Qur'an chapter and verses where the text is a Qur'an passage.
- Each footnote is split into `virtue` (the fadhilah, when the footnote quotes one), `reference` (the takhrij) and `notes` (any further explanation).
- The evening forms (items 7, 9 and 18) have no footnote of their own in the article; they carry the footnote of their morning form, which cites the same hadith.
- Item titles in Latin script were added by this repository.
- Missing spaces in the Arabic were fixed: `أَعُوذُبِكَ` → `أَعُوذُ بِكَ`, `أَصْبَحْنَا،وَبِكَ` → `أَصْبَحْنَا، وَبِكَ`, `وَ النَّاسِ` → `وَالنَّاسِ`.
