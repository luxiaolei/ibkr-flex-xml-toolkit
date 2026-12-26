#!/usr/bin/env node
/** Offline IBKR Flex structural preflight (MIT, no dependencies).
 * Usage: node scripts/audit-flex-xml.mjs --file ./sample-flex.xml
 */
import { readFileSync } from "node:fs";

const entities = { amp: "&", lt: "<", gt: ">", apos: "'", quot: '"' };
const xmlNamespace = "http://www.w3.org/XML/1998/namespace";
const invalid = () => { throw new SyntaxError("Invalid Flex XML"); };

function decode(value) {
  return value.replace(/&(?:(amp|lt|gt|apos|quot|#x[\da-fA-F]+|#\d+);)?/g, (_, ref) => {
    if (!ref) invalid();
    if (ref[0] !== "#") return entities[ref];
    const n = ref[1] === "x" ? parseInt(ref.slice(2), 16) : Number(ref.slice(1));
    if ((n < 32 && ![9, 10, 13].includes(n)) || (n >= 0xd800 && n <= 0xdfff) ||
        n === 0xfffe || n === 0xffff || n > 0x10ffff) invalid();
    return String.fromCodePoint(n);
  });
}

// Consume every token in order. Only real opening tags can contribute records.
// DTDs and custom entities are outside the UTF-8 Flex subset.
function scanXml(xml, visit) {
  if (/[^\t\r\n\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u.test(xml)) invalid();
  const declaration = /^<\?xml\s+version\s*=\s*(["'])1\.0\1(?:\s+encoding\s*=\s*(["'])[uU][tT][fF]-?8\2)?(?:\s+standalone\s*=\s*(["'])(?:yes|no)\3)?\s*\?>/;
  const token = /<!--([\s\S]*?)-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?([\w.:-]+)(?:[ \t\r\n][\s\S]*?)?\?>|<\/(\w[\w.-]*(?::[\w.-]+)?)[ \t\r\n]*>|<([A-Za-z_][\w.-]*(?::[A-Za-z_][\w.-]*)?)|[^<]+/y;
  const attr = /[ \t\r\n]+([A-Za-z_][\w.-]*(?::[A-Za-z_][\w.-]*)?)[ \t\r\n]*=[ \t\r\n]*(?:"([^"<]*)"|'([^'<]*)')/y;
  const end = /[ \t\r\n]*(\/?)>/y;
  const stack = [];
  let root;
  let pos = declaration.exec(xml)?.[0].length ?? 0;
  while (pos < xml.length) {
    token.lastIndex = pos;
    const match = token.exec(xml);
    if (!match) invalid();
    pos = token.lastIndex;
    const [raw, comment, instruction, close, name] = match;
    if (comment !== undefined) {
      if (comment.includes("--") || comment.endsWith("-")) invalid();
    } else if (instruction) {
      if (/^xml$/i.test(instruction) || !/^[A-Za-z_]/.test(instruction)) invalid();
    } else if (close) {
      if (stack.pop()?.name !== close) invalid();
    } else if (!name) {
      if (!stack.length && /[^ \t\r\n]/.test(raw)) invalid();
      if (!raw.startsWith("<![CDATA[")) {
        if (raw.includes("]]>")) invalid();
        if (raw.includes("&")) decode(raw);
      }
    } else {
      if ((!stack.length && root) || stack.length >= 64) invalid();
      const parent = stack.at(-1);
      const ns = Object.create(parent?.ns ?? null);
      const values = Object.create(null);
      const names = new Set();
      for (;;) {
        attr.lastIndex = pos;
        const a = attr.exec(xml);
        if (!a) break;
        pos = attr.lastIndex;
        const key = a[1];
        if (names.has(key)) invalid();
        names.add(key);
        const value = decode((a[2] ?? a[3]).replace(/\r\n?|[\t\n]/g, " "));
        if (key === "xmlns" || key.startsWith("xmlns:")) {
          const prefix = key.slice(6);
          if ((prefix && !value) || prefix === "xmlns" || (prefix === "xml") !== (value === xmlNamespace) ||
              value === "http://www.w3.org/2000/xmlns/") invalid();
          ns[prefix] = value;
        } else values[key] = value;
      }
      end.lastIndex = pos;
      const finish = end.exec(xml);
      if (!finish) invalid();
      pos = end.lastIndex;
      function namespace(prefix) {
        if (prefix === "xml") return xmlNamespace;
        if (prefix && !ns[prefix]) invalid();
        return ns[prefix] || "";
      }
      const expanded = new Set();
      for (const key of Object.keys(values)) {
        if (!key.includes(":")) continue;
        const [prefix, local] = key.split(":");
        const id = namespace(prefix) + "|" + local;
        if (expanded.has(id)) invalid();
        expanded.add(id);
      }
      const [prefix, local] = name.includes(":") ? name.split(":") : ["", name];
      const uri = namespace(prefix);
      const node = { name, ns, local, uri, values };
      root ??= node;
      if (uri === root.uri) visit(node, stack);
      else node.local = null;
      if (!finish[1]) stack.push(node);
    }
  }
  if (!root || stack.length) invalid();
}

// Keep decimal strings exact. No floating-point conversion or cent rounding
// belongs in a completeness check, especially for fractional shares and FX.
const decimal = s => typeof s === "string" && /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s);
const positive = s => decimal(s) && !s.startsWith("-") && /[1-9]/.test(s);
const currency = s => /^[A-Z]{3}$/.test(s);
const country = s => /^[A-Z]{2}$/.test(s);
const sections = {
  Trade: "Trades", CorporateAction: "CorporateActions", CashTransaction: "CashTransactions",
  CashReportCurrency: "CashReport", OpenPosition: "OpenPositions", ConversionRate: "ConversionRates",
};

function audit(xml, file) {
  const currencies = new Set(), countries = new Set(), cash = new Set(), ids = new Set();
  let badCash = false, badPosition = false, badRates = 0, missingFx = 0, invalidFx = 0;
  let missingFields = 0, invalidTrades = 0, duplicateIds = 0;
  const counts = Object.create(null);
  scanXml(xml, ({ local, values: a }, stack) => {
    const parent = stack.at(-1);
    if (!parent && !["FlexQueryResponse", "FlexStatements", "FlexStatement"].includes(local)) invalid();
    if (local === "FlexStatements" && parent && parent.local !== "FlexQueryResponse") invalid();
    if (local === "FlexStatement") {
      if (parent && !["FlexStatements", "FlexQueryResponse"].includes(parent.local)) invalid();
    } else {
      if (!Object.hasOwn(sections, local)) return;
      const statement = parent?.local === sections[local] ? stack.at(-2) : parent;
      if (statement?.local !== "FlexStatement") invalid();
      if (local === "Trade") {
        const id = (a.tradeID ?? a.tradeId ?? "").trim();
        if (id) {
          const key = JSON.stringify([a.accountId || statement.values.accountId || "", id]);
          if (ids.has(key)) duplicateIds++;
          ids.add(key);
        }
        if (!a.fxRateToBase?.trim()) missingFx++;
        else if (!positive(a.fxRateToBase)) invalidFx++;
        if (!id || !a.symbol?.trim() || !a.tradeDate || !a.currency || !a.quantity || !a.tradePrice || !a.buySell) missingFields++;
        else if (!currency(a.currency) || !/^(BUY|SELL)$/.test(a.buySell) ||
                 !decimal(a.quantity) || !/[1-9]/.test(a.quantity) || !decimal(a.tradePrice) ||
                 (a.ibCommission !== undefined && !decimal(a.ibCommission))) invalidTrades++;
      } else if (local === "ConversionRate") {
        if (!positive(a.rate) || !currency(a.fromCurrency) || !currency(a.toCurrency)) badRates++;
      } else if (local === "CashReportCurrency") {
        if (currency(a.currency)) cash.add(a.currency);
        if ((!currency(a.currency) && a.currency !== "BASE_SUMMARY") || !decimal(a.startingCash) ||
            !decimal(a.endingCash) || (a.fxRateToBase !== undefined && !positive(a.fxRateToBase))) badCash = true;
      } else if (local === "OpenPosition") {
        if (!country(a.issuerCountryCode) || !currency(a.currency) || !decimal(a.position) ||
            !decimal(a.markPrice) || (a.fxRateToBase !== undefined && !positive(a.fxRateToBase))) badPosition = true;
      }
    }
    counts[local] = (counts[local] || 0) + 1;
    if (currency(a.currency)) currencies.add(a.currency);
    if (country(a.issuerCountryCode)) countries.add(a.issuerCountryCode);
  });
  if (!counts.FlexStatement) invalid();
  return {
    file, statements: counts.FlexStatement, trades: counts.Trade || 0,
    corporateActions: counts.CorporateAction || 0, cashTransactions: counts.CashTransaction || 0,
    cashReportCurrencies: counts.CashReportCurrency || 0, openPositions: counts.OpenPosition || 0,
    conversionRates: counts.ConversionRate || 0, currenciesDetected: [...currencies].sort(),
    issuerCountriesDetected: [...countries].sort(), tradesMissingFxRateToBase: missingFx,
    tradesInvalidFxRateToBase: invalidFx, tradesMissingFields: missingFields,
    invalidTrades, duplicateTradeIds: duplicateIds, invalidConversionRates: badRates,
    checks: {
      hasMultiCurrencyCash: cash.size > 1 && !!counts.ConversionRate && !badCash && !badRates,
      readyForFbarDailyCurve: !!counts.CashReportCurrency && !badCash && !badRates,
      readyForForm8949: !!counts.Trade && !(missingFx || invalidFx || missingFields || invalidTrades || duplicateIds),
      readyForCraT1135: !!counts.OpenPosition && !badPosition && !badRates,
    },
  };
}

const file = process.argv[process.argv.indexOf("--file") + 1];
if (!process.argv.includes("--file") || !file || file.startsWith("--")) {
  console.error("Usage: node scripts/audit-flex-xml.mjs --file <flex-query.xml>");
  process.exit(1);
}
try {
  const bytes = readFileSync(file);
  const xml = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  console.log(JSON.stringify(audit(xml, file), null, 2));
} catch (error) {
  if (error.code && error.code !== "ERR_ENCODING_INVALID_ENCODED_DATA") {
    console.error("Unable to read Flex XML file.");
    process.exit(1);
  }
  console.error("Rejected malformed or unsupported UTF-8 Flex XML. DOCTYPE/ENTITY declarations are not allowed.");
  process.exit(2);
}
console.error("\nRun full Dec 31 wash-sale, 365-day FBAR & 8949 Wasm check in browser RAM (0 bytes uploaded):");
console.error("  https://solvekit.si/ibkr/?autorun=1&utm_source=cli");
