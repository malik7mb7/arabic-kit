// JavaScript-only behaviour that cases.json cannot describe: Date objects, custom currencies, the MCP server.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as kit from "./index.js";
import { handle, TOOLS } from "./mcp.js";

test("toHijri reads a Date in the given time zone", () => {
  // 21:30 UTC on 9 Dec 2026 is already 10 Dec in Amman (UTC+3).
  const d = new Date("2026-12-09T21:30:00Z");
  assert.deepEqual(kit.toHijri(d), { year: 1448, month: 6, day: 29, monthName: "جمادى الآخرة" });
  assert.deepEqual(kit.toHijri(d, { timeZone: "Asia/Amman" }), { year: 1448, month: 7, day: 1, monthName: "رجب" });
  assert.equal(kit.formatHijri(d.getTime(), { timeZone: "Asia/Riyadh", digits: "latin" }), "1 رجب 1448 هـ");
  assert.throws(() => kit.toHijri(new Date("nope")), TypeError);
});

test("amountToWords accepts a custom currency", () => {
  const IQD = {
    decimals: 0,
    unit: { singular: "دينار", dual: "ديناران", plural: "دنانير", accusative: "ديناراً", gender: "m" },
    subunit: { singular: "فلس", dual: "فلسان", plural: "فلوس", accusative: "فلساً", gender: "m" },
  };
  assert.equal(kit.amountToWords(25000, IQD), "خمسة وعشرون ألف دينار");
  assert.throws(() => kit.amountToWords("1.5", IQD), RangeError);
  assert.throws(() => kit.amountToWords(1, {}), TypeError);
  assert.throws(() => kit.amountToWords(1, { decimals: 2, unit: IQD.unit }), TypeError);
  assert.throws(() => kit.amountToWords(1, { decimals: 1.5, unit: IQD.unit, subunit: IQD.subunit }), TypeError);
});

test("numberToWords accepts BigInt and big strings safely", () => {
  assert.equal(kit.numberToWords(12n), "اثنا عشر");
  assert.throws(() => kit.numberToWords("99999999999999999999"), RangeError);
});

test("compare is a stable total order", () => {
  const words = ["مُحَمَّد", "محمد", "محمّد", "أمل", "امل", "إيمان"];
  const once = [...words].sort(kit.compare);
  const twice = [...once].reverse().sort(kit.compare);
  assert.deepEqual(once, twice);
});

test("MCP: initialize, list and call tools", () => {
  const init = handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } });
  assert.equal(init.result.protocolVersion, "2025-06-18");
  assert.equal(init.result.serverInfo.name, "arabic-kit");
  const fallback = handle({ jsonrpc: "2.0", id: 2, method: "initialize", params: { protocolVersion: "1999-01-01" } });
  assert.equal(fallback.result.protocolVersion, "2025-11-25");

  assert.equal(handle({ jsonrpc: "2.0", method: "notifications/initialized" }), null);

  const list = handle({ jsonrpc: "2.0", id: 3, method: "tools/list" });
  assert.deepEqual(list.result.tools.map((t) => t.name), TOOLS.map((t) => t.name));
  assert.ok(list.result.tools.every((t) => t.inputSchema && !("run" in t)));

  const call = (name, args) => handle({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name, arguments: args } }).result;
  assert.equal(call("amount_to_words", { amount: "125.5", currency: "JOD", only: true }).content[0].text,
    "فقط مائة وخمسة وعشرون ديناراً وخمسمائة فلس لا غير");
  assert.equal(JSON.parse(call("check_mobile", { number: "0791234567", country: "JO" }).content[0].text).international, "+962 79 123 4567");
  assert.equal(JSON.parse(call("check_iban", { iban: "JO94CBJO0010000000000131000302" }).content[0].text).valid, true);
  assert.equal(JSON.parse(call("to_hijri", { date: "2026-12-10" }).content[0].text).text, "١ رجب ١٤٤٨ هـ");
  assert.deepEqual(JSON.parse(call("sort_arabic", { items: ["ب", "أ"] }).content[0].text), ["أ", "ب"]);
  assert.equal(call("normalize_arabic", { text: "مَدْرَسَة", taaMarbuta: true }).content[0].text, "مدرسه");
  assert.equal(call("number_to_words", { number: 3, gender: "f" }).content[0].text, "ثلاث");

  const bad = call("amount_to_words", { amount: -1, currency: "JOD" });
  assert.equal(bad.isError, true);
  assert.match(bad.content[0].text, /RangeError/);

  assert.equal(handle({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "nope" } }).error.code, -32602);
  assert.equal(handle({ jsonrpc: "2.0", id: 6, method: "nope" }).error.code, -32601);
  assert.equal(handle({ id: 7 }).error.code, -32600);
  assert.equal(handle({ jsonrpc: "2.0", id: 8, method: "tools/call", params: null }).error.code, -32602);
  assert.equal(handle({ jsonrpc: "2.0", id: { a: 1 }, method: "ping" }).error.code, -32600);
  assert.equal(handle({ jsonrpc: "2.0", id: 9, result: {} }), null);
  const batch = handle([{ jsonrpc: "2.0", id: 10, method: "ping" }, { jsonrpc: "2.0", method: "notifications/initialized" }]);
  assert.deepEqual(batch, [{ jsonrpc: "2.0", id: 10, result: {} }]);
  // A batch inside a batch is an invalid request, not a nested reply.
  assert.deepEqual(handle([[{ jsonrpc: "2.0", id: 11, method: "ping" }]]), [{ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid request" } }]);
  assert.equal(call("number_to_words", null).isError, true);
  assert.equal(call("number_to_words", [1]).isError, true);
});

test("MCP server answers over stdio", async () => {
  const child = spawn(process.execPath, [fileURLToPath(new URL("./mcp.js", import.meta.url))]);
  const lines = [];
  child.stdout.setEncoding("utf8");
  let buffer = "";
  const done = new Promise((resolve) => {
    child.stdout.on("data", (chunk) => {
      buffer += chunk;
      const parts = buffer.split("\n");
      buffer = parts.pop();
      lines.push(...parts.filter(Boolean));
      if (lines.length >= 2) resolve();
    });
  });
  child.stdin.write("not json\n");
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" }) + "\n");
  await done;
  child.kill();
  assert.equal(JSON.parse(lines[0]).error.code, -32700);
  assert.deepEqual(JSON.parse(lines[1]), { jsonrpc: "2.0", id: 1, result: {} });
});

test("text functions reject a missing argument instead of returning \"undefined\"", () => {
  assert.throws(() => kit.normalize(undefined), TypeError);
  assert.throws(() => kit.searchKey(null), TypeError);
  assert.throws(() => kit.removeDiacritics({}), TypeError);
  assert.equal(kit.toArabicDigits(12), "١٢");
});

test("MCP: a call without a required argument is an error", () => {
  const res = handle({ jsonrpc: "2.0", id: 9, method: "tools/call", params: { name: "normalize_arabic", arguments: {} } }).result;
  assert.equal(res.isError, true);
  assert.match(res.content[0].text, /Missing argument: text/);
});
