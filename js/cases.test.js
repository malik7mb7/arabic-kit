// Runs the shared cases in tests/cases.json. The PHP tests read the same file.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as kit from "./index.js";

const cases = JSON.parse(readFileSync(new URL("../tests/cases.json", import.meta.url), "utf8"));

const runners = {
  normalize: (c) => kit.normalize(c.in, c.options),
  removeDiacritics: (c) => kit.removeDiacritics(c.in),
  removeTatweel: (c) => kit.removeTatweel(c.in),
  toLatinDigits: (c) => kit.toLatinDigits(c.in),
  toArabicDigits: (c) => kit.toArabicDigits(c.in),
  searchKey: (c) => kit.searchKey(c.in),
  sort: (c) => [...c.in].sort(kit.compare),
  numberToWords: (c) => kit.numberToWords(c.in, c.options),
  amountToWords: (c) => kit.amountToWords(c.in, c.currency, c.options),
  toHijri: (c) => kit.toHijri(c.in, c.options),
  formatHijri: (c) => kit.formatHijri(c.in, c.options),
  parseMobile: (c) => kit.parseMobile(c.in, c.options),
  isValidMobile: (c) => kit.isValidMobile(c.in, c.country),
  formatMobile: (c) => kit.formatMobile(c.in, c.options),
  parseIban: (c) => kit.parseIban(c.in),
  isValidIban: (c) => kit.isValidIban(c.in, c.country),
  formatIban: (c) => kit.formatIban(c.in),
};

test("every group in cases.json has a runner", () => {
  assert.deepEqual(Object.keys(cases).sort(), Object.keys(runners).sort());
});

for (const [name, list] of Object.entries(cases)) {
  test(`${name} (${list.length} cases)`, () => {
    for (const c of list) {
      const label = `${name}(${JSON.stringify(c.in)}${c.currency ? ", " + JSON.stringify(c.currency) : ""}${c.options ? ", " + JSON.stringify(c.options) : ""})`;
      if (c.error) {
        assert.throws(() => runners[name](c), (e) => e.name === c.error, label);
      } else {
        assert.deepEqual(runners[name](c), c.out, label);
      }
    }
  });
}
