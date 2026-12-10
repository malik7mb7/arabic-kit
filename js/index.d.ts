// Types for @malik7mb7/arabic-kit.

export interface NormalizeOptions {
  /** Remove harakat, tanween, shadda, sukun and the dagger alef. Default true. */
  diacritics?: boolean;
  /** Remove tatweel (ـ). Default true. */
  tatweel?: boolean;
  /** أ إ آ ٱ → ا. Default true. */
  alef?: boolean;
  /** ى → ي. Default true. */
  yaa?: boolean;
  /** ة → ه. Default false. */
  taaMarbuta?: boolean;
  /** ؤ → و and ئ → ي. Default false. */
  hamza?: boolean;
  /** Persian ک and ی → Arabic ك and ي. Default true. */
  persianLetters?: boolean;
  /** Arabic presentation forms (such as ﻻ) → normal letters. Default true. */
  presentationForms?: boolean;
  /** Convert digits: "latin", "arabic", or false to keep them. Default false. */
  digits?: "latin" | "arabic" | false;
  /** Collapse runs of whitespace and trim. Default true. */
  whitespace?: boolean;
}

export function normalize(text: string, options?: NormalizeOptions): string;
export function removeDiacritics(text: string): string;
export function removeTatweel(text: string): string;
export function toLatinDigits(text: string): string;
export function toArabicDigits(text: string): string;
export function searchKey(text: string): string;
export function compare(a: string, b: string): number;

export interface NumberOptions {
  /** Gender of the counted noun. Default "m". */
  gender?: "m" | "f";
  /** Spelling of hundred. Default "مائة". */
  hundred?: "مائة" | "مئة";
}

export interface Noun {
  singular: string;
  dual: string;
  /** Used for 3 to 10. */
  plural: string;
  /** Used for 11 to 99, for example ديناراً. */
  accusative: string;
  gender: "m" | "f";
}

export interface Currency {
  name?: string;
  /** Number of decimal places, for example 3 for 1,000 fils. Default 0. */
  decimals?: number;
  unit: Noun;
  /** Needed when decimals is more than 0. */
  subunit?: Noun;
}

export type CurrencyCode = "JOD" | "KWD" | "BHD" | "OMR" | "SAR" | "QAR" | "AED" | "SYP" | "LBP" | "USD";

export interface AmountOptions {
  /** Wrap the result in "فقط ... لا غير". */
  only?: boolean;
  hundred?: "مائة" | "مئة";
}

export const MAX_NUMBER: number;
export const CURRENCIES: Readonly<Record<CurrencyCode, Currency>>;
export function numberToWords(n: number | bigint | string, options?: NumberOptions): string;
export function amountToWords(amount: number | bigint | string, currency: CurrencyCode | Lowercase<CurrencyCode> | Currency, options?: AmountOptions): string;

export interface HijriDate {
  year: number;
  month: number;
  day: number;
  monthName: string;
}

export interface HijriOptions {
  /** Time zone for Date values and timestamps. Default "UTC". */
  timeZone?: string;
}

export interface FormatHijriOptions extends HijriOptions {
  /** Default "arabic". */
  digits?: "arabic" | "latin";
  /** Add " هـ". Default true. */
  suffix?: boolean;
}

export const HIJRI_MONTHS: readonly string[];
export function toHijri(date: string | Date | number, options?: HijriOptions): HijriDate;
export function formatHijri(date: string | Date | number, options?: FormatHijriOptions): string;

export type MobileCountry = "JO" | "PS" | "SY" | "LB" | "SA" | "AE" | "KW" | "QA" | "BH" | "OM";

export interface Mobile {
  country: MobileCountry;
  /** The number without country code or leading 0, for example "791234567". */
  nationalNumber: string;
  /** For example "+962791234567". */
  e164: string;
}

export interface MobileOptions {
  /** Country for numbers written without a country code. */
  country?: MobileCountry | Lowercase<MobileCountry>;
}

export interface FormatMobileOptions extends MobileOptions {
  /** Default "international". */
  style?: "international" | "national" | "e164";
}

export const MOBILE_COUNTRIES: readonly MobileCountry[];
export function parseMobile(input: string, options?: MobileOptions): Mobile | null;
export function isValidMobile(input: string, country?: MobileCountry | Lowercase<MobileCountry>): boolean;
export function formatMobile(input: string, options?: FormatMobileOptions): string | null;

export interface Iban {
  country: string;
  checkDigits: string;
  bban: string;
  /** Without spaces, upper case. */
  iban: string;
}

export const IBAN_LENGTHS: Readonly<Record<string, number>>;
export function parseIban(input: string): Iban | null;
export function isValidIban(input: string, country?: string): boolean;
export function formatIban(input: string): string | null;
