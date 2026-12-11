# Changelog

All notable changes to arabic-kit are listed here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.2] - 2026-12-11

### Fixed

- `amountToWords` and `numberToWords` no longer read a decimal comma as a thousands separator: `"1,5"` gave fifteen and `"12,50"` gave one thousand two hundred and fifty. A separator (`,`, `٬` or a space) is now accepted only between groups of three digits, and any other comma throws `TypeError`. Same in PHP.
- Counts of thousands, millions and billions that end in 01 or 02 use the formal form: 101,000 is «مائة ألف وألف» and 102,000 is «مائة ألف وألفان» (was «مائة وواحد ألف»).
- PHP: `amountToWords` on a float gives the same result when the server sets `serialize_precision` to 17.
- JavaScript: the text functions throw `TypeError` for `undefined`, `null` and objects instead of returning `"undefined"` or `"null"`, as PHP does. The MCP server reports a missing required argument as an error.
- README: the MCP client configuration installs the server from the GitHub tag, because the package is not on npm.
- The GitHub archive (used by Composer) no longer carries JavaScript and PHP test files that cannot run without `tests/`.
- `readme-check`: a README with a byte order mark is read correctly, and `<a href>` links are checked.

## [0.1.1] - 2026-12-11

### Fixed

- Installing from GitHub with npm (`npm install github:malik7mb7/arabic-kit`) failed, because the GitHub archive left out `js/` and `package.json`.

## [0.1.0] - 2026-12-11

### Added

- Arabic text: `normalize`, `removeDiacritics`, `removeTatweel`, `toLatinDigits`, `toArabicDigits`, `searchKey`, `compare`.
- Numbers and money in words: `numberToWords`, `amountToWords` for JOD, KWD, BHD, OMR, SAR, QAR, AED, SYP, LBP and USD, and custom currencies.
- Hijri dates (Umm al-Qura): `toHijri`, `formatHijri`.
- Mobile numbers for JO, PS, SY, LB, SA, AE, KW, QA, BH and OM: `parseMobile`, `isValidMobile`, `formatMobile`.
- IBAN: `parseIban`, `isValidIban`, `formatIban`.
- The same functions in PHP (`ArabicKit\Arabic`), checked against the same test cases.
- An MCP server (`arabic-kit-mcp`) with seven tools.
