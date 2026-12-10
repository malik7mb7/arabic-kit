// arabic-kit: Arabic text, money in words, Hijri dates, mobile numbers and IBANs.

export { normalize, removeDiacritics, removeTatweel, toLatinDigits, toArabicDigits, searchKey, compare } from "./text.js";
export { numberToWords, amountToWords, MAX_NUMBER } from "./words.js";
export { CURRENCIES } from "./currencies.js";
export { toHijri, formatHijri, HIJRI_MONTHS } from "./hijri.js";
export { parseMobile, isValidMobile, formatMobile, MOBILE_COUNTRIES } from "./phone.js";
export { parseIban, isValidIban, formatIban, IBAN_LENGTHS } from "./iban.js";
