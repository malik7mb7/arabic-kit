# Changelog

All notable changes to arabic-kit are listed here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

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
