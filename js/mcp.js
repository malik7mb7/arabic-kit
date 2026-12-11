#!/usr/bin/env node
// arabic-kit MCP server: exposes the kit as tools for AI coding agents.
// Speaks JSON-RPC 2.0 over stdio (one JSON message per line). No dependencies.

import { createInterface } from "node:readline";
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as kit from "./index.js";

const VERSION = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;
const PROTOCOL_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

const str = (description) => ({ type: "string", description });

export const TOOLS = [
  {
    name: "normalize_arabic",
    description: "Normalize Arabic text for search and comparison: remove diacritics and tatweel, unify alef and yaa forms, and optionally taa marbuta, hamza and digits.",
    inputSchema: {
      type: "object",
      properties: {
        text: str("Arabic text"),
        taaMarbuta: { type: "boolean", description: "Also turn ة into ه" },
        hamza: { type: "boolean", description: "Also turn ؤ into و and ئ into ي" },
        digits: { type: "string", enum: ["latin", "arabic"], description: "Convert all digits to this style" },
      },
      required: ["text"],
    },
    run: ({ text, ...options }) => kit.normalize(text, options),
  },
  {
    name: "number_to_words",
    description: "Write a whole number (0 to 999,999,999,999) in Arabic words.",
    inputSchema: {
      type: "object",
      properties: {
        number: { type: ["integer", "string"], description: "The number; Arabic digits and commas are accepted in strings" },
        gender: { type: "string", enum: ["m", "f"], description: "Gender of the counted noun (default m)" },
        hundred: { type: "string", enum: ["مائة", "مئة"], description: "Spelling of hundred (default مائة)" },
      },
      required: ["number"],
    },
    run: ({ number, ...options }) => kit.numberToWords(number, options),
  },
  {
    name: "amount_to_words",
    description: "Write a money amount in Arabic words for cheques and invoices (tafqeet), with correct noun agreement. Currencies: " + Object.keys(kit.CURRENCIES).join(", ") + ".",
    inputSchema: {
      type: "object",
      properties: {
        amount: { type: ["number", "string"], description: "The amount, for example \"1250.750\". Strings avoid rounding errors." },
        currency: { type: "string", enum: Object.keys(kit.CURRENCIES) },
        only: { type: "boolean", description: "Wrap in فقط ... لا غير" },
        hundred: { type: "string", enum: ["مائة", "مئة"] },
      },
      required: ["amount", "currency"],
    },
    run: ({ amount, currency, ...options }) => kit.amountToWords(amount, currency, options),
  },
  {
    name: "to_hijri",
    description: "Convert a Gregorian date to the Hijri (Umm al-Qura) calendar.",
    inputSchema: {
      type: "object",
      properties: {
        date: str("Gregorian date as YYYY-MM-DD"),
        digits: { type: "string", enum: ["arabic", "latin"], description: "Digits in the formatted text (default arabic)" },
      },
      required: ["date"],
    },
    run: ({ date, digits }) => ({ ...kit.toHijri(date), text: kit.formatHijri(date, { digits }) }),
  },
  {
    name: "check_mobile",
    description: "Check and format a mobile number from " + kit.MOBILE_COUNTRIES.join(", ") + ". Returns null fields when the number is not valid.",
    inputSchema: {
      type: "object",
      properties: {
        number: str("The number in any common form: 0791234567, +962 79 123 4567, Arabic digits"),
        country: { type: "string", enum: kit.MOBILE_COUNTRIES, description: "Country for numbers written without a country code" },
      },
      required: ["number"],
    },
    run: ({ number, country }) => {
      const p = kit.parseMobile(number, { country });
      return {
        valid: p !== null,
        ...(p ?? {}),
        international: kit.formatMobile(number, { country }),
        national: kit.formatMobile(number, { country, style: "national" }),
      };
    },
  },
  {
    name: "check_iban",
    description: "Check an IBAN (mod-97 and the exact length for the country) and format it in groups of four.",
    inputSchema: {
      type: "object",
      properties: { iban: str("The IBAN; spaces and Arabic digits are accepted") },
      required: ["iban"],
    },
    run: ({ iban }) => {
      const p = kit.parseIban(iban);
      return { valid: p !== null, ...(p ?? {}), formatted: kit.formatIban(iban) };
    },
  },
  {
    name: "sort_arabic",
    description: "Sort a list of Arabic strings in correct alphabetical order, ignoring diacritics and letter forms.",
    inputSchema: {
      type: "object",
      properties: { items: { type: "array", items: { type: "string" } } },
      required: ["items"],
    },
    run: ({ items }) => {
      if (!Array.isArray(items)) throw new TypeError("items must be an array of strings");
      return [...items].map(String).sort(kit.compare);
    },
  },
];

function result(id, value) {
  return { jsonrpc: "2.0", id, result: value };
}

function error(id, code, message) {
  return { jsonrpc: "2.0", id, error: { code, message } };
}

/** Handle one JSON-RPC message. Returns the response, or null for notifications. */
export function handle(message) {
  if (Array.isArray(message)) {
    // A batch (allowed in protocol version 2025-03-26).
    if (message.length === 0) return error(null, -32600, "Invalid request");
    // A batch inside a batch is not allowed.
    const replies = message.map((m) => (Array.isArray(m) ? error(null, -32600, "Invalid request") : handle(m))).filter(Boolean);
    return replies.length ? replies : null;
  }
  if (!message || typeof message !== "object" || message.jsonrpc !== "2.0") {
    return error(null, -32600, "Invalid request");
  }
  // A response from the client to a request we never send: ignore it.
  if (message.method === undefined && ("result" in message || "error" in message)) return null;
  const { id, method } = message;
  const validId = typeof id === "string" || Number.isInteger(id);
  if (typeof method !== "string" || (id !== undefined && id !== null && !validId)) {
    return error(validId ? id : null, -32600, "Invalid request");
  }
  if (id === undefined || id === null) return null; // notification, e.g. notifications/initialized
  const params = message.params ?? {};
  if (typeof params !== "object" || Array.isArray(params)) return error(id, -32602, "params must be an object");

  switch (method) {
    case "initialize": {
      const asked = params.protocolVersion;
      return result(id, {
        protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: { name: "arabic-kit", version: VERSION },
      });
    }
    case "ping":
      return result(id, {});
    case "tools/list":
      return result(id, { tools: TOOLS.map(({ run, ...t }) => t) });
    case "tools/call": {
      const tool = TOOLS.find((t) => t.name === params.name);
      if (!tool) return error(id, -32602, `Unknown tool: ${params.name}`);
      try {
        const args = params.arguments ?? {};
        if (typeof args !== "object" || Array.isArray(args)) throw new TypeError("arguments must be an object");
        const missing = (tool.inputSchema.required ?? []).filter((k) => args[k] === undefined || args[k] === null);
        if (missing.length) throw new TypeError(`Missing argument: ${missing.join(", ")}`);
        const value = tool.run(args);
        const text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
        return result(id, { content: [{ type: "text", text }], isError: false });
      } catch (e) {
        return result(id, { content: [{ type: "text", text: `${e.name}: ${e.message}` }], isError: true });
      }
    }
    default:
      return error(id, -32601, `Method not found: ${method}`);
  }
}

function serve() {
  // The client closed the pipe: nothing more to say.
  process.stdout.on("error", () => process.exit(0));
  const rl = createInterface({ input: process.stdin });
  rl.on("line", (line) => {
    if (!line.trim()) return;
    let response;
    try {
      response = handle(JSON.parse(line));
    } catch {
      response = error(null, -32700, "Parse error");
    }
    if (response) process.stdout.write(JSON.stringify(response) + "\n");
  });
}

function isMain() {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}
if (isMain()) serve();
