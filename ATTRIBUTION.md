# Attribution

**islamic-library-registry** by bdsanxz is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Source: https://github.com/bdsanxz/islamic-library-registry

## How to credit

If you use this data in an app, website, book or dataset, include a credit like this one in your about page, credits screen, README or documentation:

> Islamic library data: [islamic-library-registry](https://github.com/bdsanxz/islamic-library-registry) by bdsanxz, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Source: <the `source` of the collection you use>. Translation: <the `translator` of the language you use>.

CC BY 4.0 requires you to:

1. **Credit** islamic-library-registry with a link to this repository.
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

### `doa-harian`: Doa Harian

- Book: *Mukhtashar al-Fiqh al-Islami* by Syaikh Muhammad bin Ibrahim at-Tuwaijri, chapter *Fiqih Al-Qur'an dan Sunnah (Keutamaan Amal, Adab, Dzikir dan Doa-Doa)*.
- Indonesian translation: Tim Indonesia islamhouse.com (Eko Haryanto Abu Ziyad and Mohammad Latif Lc.), Maktab Dakwah dan Bimbingan Jaliyat Rabwah, IslamHouse.com, 2012.
- Articles on almanhaj.or.id, series *A8. Ringkasan Fiqih Islam*, retrieved 11 December 2026. Each item's `source` field gives its article:
  - [Dzikir Dalam Keadaan Biasa](https://almanhaj.or.id/84301-dzikir-dalam-keadaan-biasa.html)
  - [Adab Tidur dan Bangun Tidur](https://almanhaj.or.id/84783-adab-tidur-dan-bangun-tidur.html)
  - [Adab Makan dan Minum](https://almanhaj.or.id/85574-adab-makan-dan-minum.html)
  - [Adab Bepergian](https://almanhaj.or.id/85425-adab-bepergian.html)
  - [Doa Saat Jalan Mendaki dan Saat Jalan Menurun](https://almanhaj.or.id/85420-doa-saat-jalan-mendaki-dan-saat-jalan-menurun.html)
  - [Dzikir Pada Waktu-Waktu Tertentu](https://almanhaj.or.id/84279-dzikir-pada-waktu-waktu-tertentu.html)
  - [Dzikir yang Diucapkan pada Waktu Kesulitan](https://almanhaj.or.id/84289-dzikir-yang-diucapkan-pada-waktu-kesulitan.html)
  - [Adab Menjenguk Orang Sakit](https://almanhaj.or.id/84509-adab-menjenguk-orang-sakit.html)
  - [Adab Bersin](https://almanhaj.or.id/84523-adab-bersin.html)

The collection is cut from saved copies of these articles (`references/doa-harian/`) by `scripts/extract-doa-harian.mjs`, which records the article line of every text. Changes from the articles:

- Only the du'a are taken: for each, `arabic` holds the words to say, without the rest of the hadith; `translation` is the article's meaning of those words; `reference` is the article's footnote (the takhrij). Adab and instructions that have no words to say are left out. Where the article gives how or how often to say it, that sentence is kept in `notes` or `count_note`.
- Items are grouped by situation (`category`) in an order that follows the day, not by article. Category names and item titles in Latin script were added by this repository.
- `bersin`: the article gives the sneezer's words only as "Alhamdulillah"; its translation, "Segala puji bagi Allah", is the book's own rendering of الحمد لله in *Adab Tidur dan Bangun Tidur*. The reply phrases use the book's renderings in the same *Adab Bersin* article.
- `naik-kendaraan-1` is Qur'an 43:13-14; in languages other than Indonesian its translation comes from quran-registry, as for the Qur'an passages of `pagi-petang`. `doa-safar` begins with the same verses but is translated as a whole.
- Typos fixed: Arabic `مِن ْ` → `مِنْ` (`berpakaian`), a stray tatweel and a doubled fatha in `رَبَّنـَا` / `وََأَنْتَ` (`tidur-3`), `سَيْيَا` → `صَيِّبًا` (`hujan-turun`, as in Sahih al-Bukhari 1032); Indonesian `perilaharalah` → `peliharalah`, `hadapakan` → `hadapkan`, `lamgit` → `langit`, `dan dia akhir` → `dan di akhir`, `dari dari` → `dari`, `Segal puji` → `Segala puji`, `kami kami` → `kami`, `Adabuk mufrad` → `Adabul Mufrad`.
- `latin` is not in the articles. It was made by rule from `arabic` by `scripts/transliterate.mjs` (Indonesian spelling: long vowels doubled, sun letters assimilated, ص ض ط ظ with o), with no person checking it. Where the Arabic is unvowelled or has a typo, the Latin follows it as written.
- Quotation marks, the collector line after each text and the footnote marks were removed; spacing before punctuation was tidied and each translation ends with a full stop.
