# arabic-kit

Small, zero-dependency Arabic tools for JavaScript and PHP: money amounts in words, text cleanup for search, Hijri dates, and mobile number and IBAN checks for Jordan, the Levant and the Gulf.

```js
amountToWords("1250.750", "JOD", { only: true });
// "فقط ألف ومائتان وخمسون ديناراً وسبعمائة وخمسون فلساً لا غير"
```

## Why arabic-kit

Most Arabic libraries focus on one country, usually Saudi Arabia, or on one language. arabic-kit is built for invoices, cheques, forms, search and online stores across the whole region.

- **The region's currencies.** Dinars with 1,000 fils (JOD, KWD, BHD), the Omani rial with 1,000 baisa, the Saudi and Qatari rials, the UAE dirham, the Syrian and Lebanese lira, and the US dollar.
- **Correct noun agreement.** دينار واحد، ديناران، ثلاثة دنانير، أحد عشر ديناراً، مائة دينار. Feminine nouns such as ليرة and هللة get feminine numbers.
- **Cheque wording.** `only: true` wraps the amount in فقط ... لا غير.
- **The same API in JavaScript and PHP.** Same function names, same option keys, same results. One shared file of 267 test cases ([tests/cases.json](tests/cases.json)) runs against both languages.
- **Small and dependency-free.** No runtime dependencies in either language.
- **An MCP server** so AI coding agents can call the same functions.

## Requirements

| Language | Needs |
|---|---|
| JavaScript | Node.js 22 or newer, or a modern browser. ES modules. TypeScript types included. |
| PHP | PHP 8.1 or newer with the `intl` and `mbstring` extensions. |

> **Status:** version 0.1.2. The packages are not on npm or Packagist yet, so the commands below install them from GitHub.

## Quick start

### JavaScript

```bash
npm install github:malik7mb7/arabic-kit#v0.1.2
```

```js
import { amountToWords, normalize, formatMobile } from "@malik7mb7/arabic-kit";

amountToWords("11", "JOD");                         // "أحد عشر ديناراً"
normalize("  أَحْمَـــد   إلى  مدرسةٍ ");             // "احمد الي مدرسة"
formatMobile("0791234567", { country: "JO" });      // "+962 79 123 4567"
```

### PHP

```bash
composer config repositories.arabic-kit vcs https://github.com/malik7mb7/arabic-kit
composer require malik7mb7/arabic-kit:^0.1
```

```php
use ArabicKit\Arabic;

Arabic::amountToWords('11', 'JOD');                     // "أحد عشر ديناراً"
Arabic::normalize('  أَحْمَـــد   إلى  مدرسةٍ ');         // "احمد الي مدرسة"
Arabic::formatMobile('0791234567', ['country' => 'JO']); // "+962 79 123 4567"
```

In PHP, every function is a static method of `ArabicKit\Arabic`. Options are associative arrays with the same keys as the JavaScript option objects.

## Usage

The examples below use JavaScript. The PHP calls are the same, as `Arabic::name(...)` with array options.

### Money in words

`amountToWords(amount, currency, options)` writes an amount for a cheque or an invoice.

```js
import { amountToWords } from "@malik7mb7/arabic-kit";

amountToWords("1", "JOD");         // "دينار واحد"
amountToWords("2", "JOD");         // "ديناران"
amountToWords("3", "JOD");         // "ثلاثة دنانير"
amountToWords("11", "JOD");        // "أحد عشر ديناراً"
amountToWords("101", "JOD");       // "مائة وواحد دينار"
amountToWords("0.500", "JOD");     // "خمسمائة فلس"
amountToWords("250.75", "SAR");    // "مائتان وخمسون ريالاً وخمس وسبعون هللة"
amountToWords("1200", "AED");      // "ألف ومائتا درهم"
amountToWords("3", "SYP");         // "ثلاث ليرات"
amountToWords("15.5", "OMR", { only: true });
// "فقط خمسة عشر ريالاً وخمسمائة بيسة لا غير"
amountToWords("200", "USD", { hundred: "مئة" });
// "مئتا دولار"
```

How the counted noun is chosen:

| Number | Noun form | Example |
|---|---|---|
| Exactly 1 | singular, then واحد | دينار واحد |
| Exactly 2 | dual | ديناران |
| Last two digits 3 to 10 | plural | ثلاثة دنانير، مائة وخمسة دنانير |
| Last two digits 11 to 99 | accusative singular | أحد عشر ديناراً، ألف ومائتان وخمسون ديناراً |
| All others, such as 0, 100, 101 and 102 | singular | مائة دينار، مائة وواحد دينار، مائة واثنان دينار |

Numbers such as 101 and 102 keep the number before the noun (مائة وواحد دينار), which is the form used on cheques.

Thousands, millions and billions are counted in the formal way: 101,000 is «مائة ألف وألف» and 102,000 is «مائة ألف وألفان», not «مائة وواحد ألف».

| Option | Values | Default | What it does |
|---|---|---|---|
| `only` | `true`, `false` | `false` | Wraps the result in فقط ... لا غير. Only the value `true` turns it on. |
| `hundred` | `"مائة"`, `"مئة"` | `"مائة"` | Spelling of hundred. |

Things to know:

- **Pass amounts as strings**, for example `"1250.750"`. Strings are exact. Extra decimals that are zero are ignored (`"10.1230"` for JOD), and extra non-zero decimals throw (`"10.1234"` for JOD).
- **Numbers are rounded** half up to the currency's decimals, starting from their shortest exact form:

  ```js
  amountToWords(1.005, "USD");      // "دولار واحد وسنت واحد"
  amountToWords(0.1 + 0.2, "USD");  // "ثلاثون سنتاً"
  amountToWords("1.005", "USD");    // throws RangeError: USD has 2 decimal places
  ```

- Arabic digits and separators are accepted: `"١٬٢٥٠٫٥٠٠"` works. Thousands separators (`,`, `٬` or a space) are accepted only between groups of three digits, so `"1,250.500"` works but a decimal comma such as `"1,5"` or `"12,50"` throws `TypeError` instead of being read as 15 or 1,250. Write decimals with `.` or `٫`. The invisible direction marks that Arabic apps add around numbers are ignored.
- Negative amounts and amounts above 999,999,999,999 throw.
- `currency` is a code (upper or lower case) or your own currency object:

```js
const EGP = {
  decimals: 2,
  unit: { singular: "جنيه", dual: "جنيهان", plural: "جنيهات", accusative: "جنيهاً", gender: "m" },
  subunit: { singular: "قرش", dual: "قرشان", plural: "قروش", accusative: "قرشاً", gender: "m" },
};
amountToWords("25", EGP); // "خمسة وعشرون جنيهاً"
```

A custom currency's `decimals` must be a whole number from 0 to 6 (default 0). When `decimals` is above 0, the currency needs a `subunit`. Each noun needs `singular`, `dual`, `plural` and `accusative` as text, and `gender` as `"m"` or `"f"`. In PHP, pass the same keys as an associative array.

### Currencies

| Code | Currency | Unit | Subunit | Decimals |
|---|---|---|---|---|
| `JOD` | دينار أردني | دينار | فلس | 3 (1,000 fils) |
| `KWD` | دينار كويتي | دينار | فلس | 3 (1,000 fils) |
| `BHD` | دينار بحريني | دينار | فلس | 3 (1,000 fils) |
| `OMR` | ريال عماني | ريال | بيسة | 3 (1,000 baisa) |
| `SAR` | ريال سعودي | ريال | هللة | 2 (100 halalas) |
| `QAR` | ريال قطري | ريال | درهم | 2 (100 dirhams) |
| `AED` | درهم إماراتي | درهم | فلس | 2 (100 fils) |
| `SYP` | ليرة سورية | ليرة | قرش | 2 (100 piastres) |
| `LBP` | ليرة لبنانية | ليرة | قرش | 2 (100 piastres) |
| `USD` | دولار أمريكي | دولار | سنت | 2 (100 cents) |

The full data is in `CURRENCIES` (JavaScript) and `Currencies::all()` (PHP).

### Numbers in words

`numberToWords(n, options)` writes a whole number from 0 to 999,999,999,999 (`MAX_NUMBER`).

```js
import { numberToWords } from "@malik7mb7/arabic-kit";

numberToWords(0);                         // "صفر"
numberToWords(1999);                      // "ألف وتسعمائة وتسعة وتسعون"
numberToWords(2500000);                   // "مليونان وخمسمائة ألف"
numberToWords(101000);                    // "مائة ألف وألف"
numberToWords(102000);                    // "مائة ألف وألفان"
numberToWords(21, { gender: "f" });       // "إحدى وعشرون"
numberToWords(12, { gender: "f" });       // "اثنتا عشرة"
numberToWords(300, { hundred: "مئة" });   // "ثلاثمئة"
numberToWords("١٢٣");                     // "مائة وثلاثة وعشرون"
```

| Option | Values | Default | What it does |
|---|---|---|---|
| `gender` | `"m"`, `"f"` | `"m"` | Gender of the noun being counted. |
| `hundred` | `"مائة"`, `"مئة"` | `"مائة"` | Spelling of hundred. |

### Arabic text

Use `normalize` and `searchKey` for search and comparison, not for display. They remove letters and marks that a reader needs.

```js
import { normalize, searchKey, compare, removeDiacritics, removeTatweel, toLatinDigits, toArabicDigits } from "@malik7mb7/arabic-kit";

normalize("  أَحْمَـــد   إلى  مدرسةٍ ");            // "احمد الي مدرسة"
normalize("مدرسة", { taaMarbuta: true });          // "مدرسه"
normalize("رقم ١٢٣", { digits: "latin" });         // "رقم 123"

searchKey("مُستشفى الأمل");                         // "مستشفي الامل"
searchKey("مستشفي الامل");                          // "مستشفي الامل"

["يوسف", "أحمد", "إبراهيم", "باسل", "آمنة"].sort(compare);
// ["إبراهيم", "أحمد", "آمنة", "باسل", "يوسف"]

removeDiacritics("السَّلامُ عَلَيْكُمْ");               // "السلام عليكم"
removeTatweel("جـــمـيـل");                         // "جميل"
toLatinDigits("٠٧٩١٢٣٤٥٦٧");                       // "0791234567"
toArabicDigits("2026");                            // "٢٠٢٦"
```

- `searchKey(text)` turns on every normalize option, converts digits to Latin and lowers the case. Store it next to the original text and search on it.
- `compare(a, b)` sorts in Arabic alphabetical order and ignores diacritics and letter forms. In PHP, use `usort($list, [Arabic::class, 'compare'])`.
- `toLatinDigits` also converts Persian digits (۰ to ۹).

#### normalize options

| Option | Default | What it does |
|---|---|---|
| `diacritics` | `true` | Removes harakat, tanween, shadda, sukun, the dagger alef and Quranic marks. |
| `tatweel` | `true` | Removes tatweel (ـ). |
| `alef` | `true` | Turns أ إ آ ٱ into ا. |
| `yaa` | `true` | Turns ى into ي. |
| `taaMarbuta` | `false` | Turns ة into ه. |
| `hamza` | `false` | Turns ؤ into و and ئ into ي. |
| `persianLetters` | `true` | Turns Persian ک and ی into Arabic ك and ي. |
| `presentationForms` | `true` | Turns presentation forms such as ﻻ into normal letters. |
| `digits` | `false` | `"latin"` or `"arabic"` converts all digits. `false` keeps them. |
| `whitespace` | `true` | Collapses runs of spaces and trims the ends. |

### Hijri dates

`toHijri(date, options)` and `formatHijri(date, options)` use the Umm al-Qura calendar from ICU.

```js
import { toHijri, formatHijri } from "@malik7mb7/arabic-kit";

toHijri("2026-12-10");
// { year: 1448, month: 7, day: 1, monthName: "رجب" }

formatHijri("2026-12-10");                                   // "١ رجب ١٤٤٨ هـ"
formatHijri("2026-12-10", { digits: "latin", suffix: false }); // "1 رجب 1448"

toHijri(new Date("2026-12-10T23:30:00Z"), { timeZone: "Asia/Amman" });
// { year: 1448, month: 7, day: 2, monthName: "رجب" }
```

| Option | Values | Default | What it does |
|---|---|---|---|
| `timeZone` | an IANA name such as `"Asia/Amman"` | `"UTC"` | Time zone for a `Date`, `DateTime` or timestamp. |
| `digits` | `"arabic"`, `"latin"` | `"arabic"` | Digits in `formatHijri`. |
| `suffix` | `true`, `false` | `true` | Adds " هـ" in `formatHijri`. |

How the input is read:

- A `"YYYY-MM-DD"` string is that calendar date. The time zone does not matter. **Use this form when you need an exact day.**
- A `Date` or a timestamp in milliseconds (JavaScript) is a moment in time. It is read in `options.timeZone`, which defaults to UTC.
- In PHP, a timestamp is also in milliseconds and defaults to UTC. A `DateTimeInterface` is read in its own time zone, unless you pass `timeZone`.
- For a moment in time, the day comes from the runtime's time-zone data: ICU in JavaScript, and PHP's own time-zone database in PHP. Keep both up to date. PHP also accepts offset zones such as `"+03:00"` and abbreviations such as `"EST"`.
- Only Hijri years 1300 to 1600 (about 1882 to 2174 CE) are supported. Dates outside that range throw `RangeError` (PHP: `\ValueError`).

The month names are in `HIJRI_MONTHS` (JavaScript) and `Hijri::MONTHS` (PHP).

### Mobile numbers

`parseMobile`, `isValidMobile` and `formatMobile` read numbers in local, `+CC` and `00CC` forms, with spaces, dashes, Arabic digits and the invisible direction marks that Arabic apps add around numbers.

```js
import { parseMobile, isValidMobile, formatMobile } from "@malik7mb7/arabic-kit";

parseMobile("٠٧٩١٢٣٤٥٦٧", { country: "JO" });
// { country: "JO", nationalNumber: "791234567", e164: "+962791234567" }

parseMobile("+966 50 123 4567");
// { country: "SA", nationalNumber: "501234567", e164: "+966501234567" }

parseMobile("962791234567", { country: "JO" });
// { country: "JO", nationalNumber: "791234567", e164: "+962791234567" }

parseMobile("0791234567");                           // null (no country code and no country option)
isValidMobile("00971 50 123 4567");                  // true
isValidMobile("+971501234567", "SA");                // false

formatMobile("0791234567", { country: "JO" });                    // "+962 79 123 4567"
formatMobile("+962791234567", { style: "national" });             // "079 123 4567"
formatMobile("079 123 4567", { country: "JO", style: "e164" });   // "+962791234567"
```

- The `country` option is used for numbers written without `+` or `00`.
- Numbers with the country code but no `+` or `00`, such as `962791234567`, are common in exported contact lists. They are accepted when the `country` option matches the code.
- `style` is `"international"` (default), `"national"` or `"e164"`.
- Invalid numbers return `null` (or `false`). They do not throw. An unknown `country` code throws.

### Supported countries

`MOBILE_COUNTRIES` (JavaScript) and `Phone::countries()` (PHP) list these codes.

| Code | Country | Calling code | Mobile numbers start with | International | National |
|---|---|---|---|---|---|
| `JO` | Jordan | +962 | 77, 78, 79 | +962 79 123 4567 | 079 123 4567 |
| `PS` | Palestine | +970 | 56, 59 | +970 59 123 4567 | 059 123 4567 |
| `SY` | Syria | +963 | 93 to 99 | +963 933 123 456 | 0933 123 456 |
| `LB` | Lebanon | +961 | 3, 70, 71, 76, 78, 79, 81 | +961 71 123 456 | 71 123 456 |
| `SA` | Saudi Arabia | +966 | 5 | +966 50 123 4567 | 050 123 4567 |
| `AE` | United Arab Emirates | +971 | 50, 52, 54, 55, 56, 58 | +971 50 123 4567 | 050 123 4567 |
| `KW` | Kuwait | +965 | 41, 5, 6, 9 | +965 5001 2345 | 5001 2345 |
| `QA` | Qatar | +974 | 3, 5, 6, 7 | +974 3312 3456 | 3312 3456 |
| `BH` | Bahrain | +973 | 3, 66 | +973 3612 3456 | 3612 3456 |
| `OM` | Oman | +968 | 7, 9 | +968 9123 4567 | 9123 4567 |

Lebanese 8-digit mobile numbers are written without a leading 0 (`71 123 456`). The older 7-digit numbers keep it (`03 123 456`).

### IBAN

`parseIban`, `isValidIban` and `formatIban` check the format, the mod-97 check digits and the exact length for the country. Spaces, dashes, Arabic digits and invisible direction marks in the input are ignored.

```js
import { parseIban, isValidIban, formatIban } from "@malik7mb7/arabic-kit";

isValidIban("JO94 CBJO 0010 0000 0000 0131 0003 02");          // true
isValidIban("JO94CBJO0010000000000131000302", "SA");            // false (not a Saudi IBAN)
formatIban("jo94cbjo0010000000000131000302");
// "JO94 CBJO 0010 0000 0000 0131 0003 02"

parseIban("JO94CBJO0010000000000131000302");
// { country: "JO", checkDigits: "94", bban: "CBJO0010000000000131000302", iban: "JO94CBJO0010000000000131000302" }

formatIban("JO95CBJO0010000000000131000302");                   // null (wrong check digits)
```

Exact lengths are known for the countries in `IBAN_LENGTHS` (JavaScript) and `Iban::LENGTHS` (PHP): JO, PS, LB, SA, AE, KW, QA, BH, OM, EG, IQ, TR, GB, DE and FR. IBANs from other countries get the format and mod-97 checks only. Check digits `00`, `01` and `99` are always rejected.

### Errors

| Problem | JavaScript | PHP |
|---|---|---|
| Wrong input type or format, for example `numberToWords(1.5)`, `toHijri("10/12/2026")` or a custom currency without a `subunit` or a noun form | `TypeError` | `\TypeError` |
| Out of range, unknown currency or country, too many decimals in a string, a date that does not exist, a Hijri year outside 1300 to 1600, an unknown time zone | `RangeError` | `\ValueError` |
| Invalid mobile number or IBAN | returns `null` or `false` | returns `null` or `false` |

## MCP server

The package includes `arabic-kit-mcp`, a Model Context Protocol server for AI coding agents. It runs over stdio and has no dependencies.

Add it to your MCP client's configuration:

```json
{
  "mcpServers": {
    "arabic-kit": {
      "command": "npx",
      "args": ["-y", "--package", "github:malik7mb7/arabic-kit#v0.1.2", "arabic-kit-mcp"]
    }
  }
}
```

From a clone of this repository, use `"command": "node"` and `"args": ["js/mcp.js"]` with the full path to the file.

The server speaks JSON-RPC 2.0, one message per line. It accepts batches, ignores responses sent by the client, returns error `-32602` when `params` is not an object, and exits cleanly when the client closes the pipe.

| Tool | What it does |
|---|---|
| `normalize_arabic` | Normalizes Arabic text for search and comparison. |
| `number_to_words` | Writes a whole number in Arabic words. |
| `amount_to_words` | Writes a money amount in Arabic words for cheques and invoices. |
| `to_hijri` | Converts a `YYYY-MM-DD` date to the Hijri (Umm al-Qura) calendar. |
| `check_mobile` | Checks a mobile number and returns its international and national formats. |
| `check_iban` | Checks an IBAN and formats it in groups of four. |
| `sort_arabic` | Sorts a list of Arabic strings in alphabetical order. |

## Limits and notes

- **Hijri dates** come from the Umm al-Qura calendar in ICU. They can differ by one day from the date set by local moon sighting. Only Gregorian to Hijri is supported, for Hijri years 1300 to 1600.
- **Mobile patterns** cover the mobile ranges in use in 2026. Operators add new ranges over time. If a valid number fails, please open an issue or a pull request.
- **Numbers** go up to 999,999,999,999. Amounts must not be negative.
- **`normalize` and `searchKey`** are for search and comparison. Do not show their output to users.
- Landline numbers and national ID numbers are not supported.

## Contributing

Bug reports, new mobile ranges and wording fixes are welcome. Every change goes into both `js/` and `php/src/`, with new cases in [tests/cases.json](tests/cases.json). Read [CONTRIBUTING.md](CONTRIBUTING.md) before you start, and see [CHANGELOG.md](CHANGELOG.md) for what changed.

```bash
npm test          # JavaScript and PHP tests
npm run test:js   # JavaScript only
npm run test:php  # PHP only
```

For security problems, follow [SECURITY.md](SECURITY.md).

## License

MIT. See [LICENSE](LICENSE).

Made by [malik7mb7](https://malik7mb7.com/en/).
