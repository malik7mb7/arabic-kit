// IBAN checks (ISO 13616 mod-97) with exact lengths for the region.

import { toLatinDigits, SPACE_CHARS, BIDI_MARKS } from "./text.js";

const SEPARATORS = new RegExp(`[${SPACE_CHARS}${BIDI_MARKS}\\-]`, "g");

export const IBAN_LENGTHS = Object.freeze({
  JO: 30, PS: 29, LB: 28, SA: 24, AE: 23, KW: 30, QA: 29, BH: 22, OM: 23,
  EG: 29, IQ: 23, TR: 26, GB: 22, DE: 22, FR: 27,
});

function clean(input) {
  return toLatinDigits(String(input)).replace(SEPARATORS, "").toUpperCase();
}

function mod97(text) {
  let rest = 0;
  for (const ch of text) {
    const v = ch >= "A" ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of v) rest = (rest * 10 + Number(d)) % 97;
  }
  return rest;
}

/**
 * Read an IBAN (spaces, dashes, Arabic digits and invisible direction marks allowed).
 * Returns { country, checkDigits, bban, iban } or null when it is not valid.
 * Countries not in IBAN_LENGTHS are checked for format and check digits only.
 */
export function parseIban(input) {
  const s = clean(input);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return null;
  const country = s.slice(0, 2);
  const check = Number(s.slice(2, 4));
  if (check < 2 || check > 98) return null;
  if (IBAN_LENGTHS[country] && s.length !== IBAN_LENGTHS[country]) return null;
  if (mod97(s.slice(4) + s.slice(0, 4)) !== 1) return null;
  return { country, checkDigits: s.slice(2, 4), bban: s.slice(4), iban: s };
}

/** True when input is a valid IBAN (of country, when given). */
export function isValidIban(input, country) {
  const p = parseIban(input);
  return p !== null && (country === undefined || country === null || p.country === String(country).toUpperCase());
}

/** IBAN in groups of four: "JO94 CBJO 0010 0000 0000 0131 0003 02". Returns null when invalid. */
export function formatIban(input) {
  const p = parseIban(input);
  return p ? p.iban.replace(/(.{4})(?=.)/g, "$1 ") : null;
}
