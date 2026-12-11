// Gregorian to Hijri dates (Umm al-Qura calendar, from the ICU data built into Node.js and browsers).

import { toArabicDigits } from "./text.js";

export const HIJRI_MONTHS = Object.freeze([
  "محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة",
  "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة",
]);

// ICU has Umm al-Qura tables for these Hijri years (about 1882-2174 CE).
const MIN_YEAR = 1300;
const MAX_YEAR = 1600;

const formatters = new Map();
function formatter(timeZone) {
  if (!formatters.has(timeZone)) {
    formatters.set(timeZone, new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
      timeZone, year: "numeric", month: "numeric", day: "numeric",
    }));
  }
  return formatters.get(timeZone);
}

// A "YYYY-MM-DD" string is a calendar date; a Date (or timestamp) is a moment read in timeZone.
function toMoment(date, timeZone) {
  if (typeof date === "string") {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    if (!m) throw new TypeError(`Date must be "YYYY-MM-DD": ${date}`);
    // setUTCFullYear, because Date.UTC reads the years 0-99 as 1900-1999.
    const d = new Date(0);
    d.setUTCFullYear(+m[1], +m[2] - 1, +m[3]);
    if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) throw new RangeError(`No such date: ${date}`);
    return { d, timeZone: "UTC" };
  }
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) throw new TypeError(`Invalid date: ${date}`);
  return { d, timeZone };
}

/**
 * Hijri (Umm al-Qura) date for a Gregorian date.
 * date: "YYYY-MM-DD", a Date or a timestamp. timeZone (default "UTC") is used for Date and timestamps.
 * Returns { year, month, day, monthName }.
 */
export function toHijri(date, options = {}) {
  const { d, timeZone } = toMoment(date, options.timeZone ?? "UTC");
  const parts = Object.fromEntries(formatter(timeZone).formatToParts(d).map((p) => [p.type, p.value]));
  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  if (!(year >= MIN_YEAR && year <= MAX_YEAR)) {
    throw new RangeError(`Umm al-Qura data covers Hijri years ${MIN_YEAR}-${MAX_YEAR} only: ${String(date)}`);
  }
  return { year, month, day, monthName: HIJRI_MONTHS[month - 1] };
}

/**
 * Hijri date as Arabic text, for example "١ رجب ١٤٤٨ هـ".
 * digits: "arabic" (default) or "latin". suffix: true (default) adds " هـ".
 */
export function formatHijri(date, options = {}) {
  const h = toHijri(date, options);
  let s = `${h.day} ${h.monthName} ${h.year}`;
  if (options.suffix ?? true) s += " هـ";
  return (options.digits ?? "arabic") === "arabic" ? toArabicDigits(s) : s;
}
