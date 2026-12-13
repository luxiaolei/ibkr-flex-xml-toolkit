#!/usr/bin/env node
/**
 * Offline IBKR Flex Query XML Structural & Cross-Border Completeness Auditor (MIT, zero deps).
 * Verifies required sections (<Trades>, <CashReportCurrency>, <CorporateActions>, <ConversionRates>)
 * locally without uploading sensitive account numbers, positions, or balances anywhere.
 *
 * Usage:
 *   node scripts/audit-flex-xml.mjs --file ./sample-flex.xml
 */
import { readFileSync } from "node:fs";

const fileIdx = process.argv.indexOf("--file");
if (fileIdx === -1 || !process.argv[fileIdx + 1]) {
  console.error("Usage: node scripts/audit-flex-xml.mjs --file <flex-query.xml>");
  process.exit(1);
}

const xml = readFileSync(process.argv[fileIdx + 1], "utf8");
if (/<!DOCTYPE|<!ENTITY/i.test(xml)) {
  console.error("Rejected XML containing DOCTYPE/ENTITY declarations.");
  process.exit(2);
}

const countTags = (tag) => (xml.match(new RegExp(`<${tag}\\b`, "g")) || []).length;
const currencies = new Set([...xml.matchAll(/\bcurrency="([A-Z]{3})"/g)].map((m) => m[1]));
const missingFx = [...xml.matchAll(/<Trade\b([^>]*)>/g)].filter((m) => !/fxRateToBase=/.test(m[1])).length;
const countries = new Set([...xml.matchAll(/\bissuerCountryCode="([A-Z]{2})"/g)].map((m) => m[1]));

const summary = {
  file: process.argv[fileIdx + 1],
  statements: countTags("FlexStatement"),
  trades: countTags("Trade"),
  corporateActions: countTags("CorporateAction"),
  cashTransactions: countTags("CashTransaction"),
  cashReportCurrencies: countTags("CashReportCurrency"),
  openPositions: countTags("OpenPosition"),
  conversionRates: countTags("ConversionRate"),
  currenciesDetected: [...currencies].sort(),
  issuerCountriesDetected: [...countries].sort(),
  tradesMissingFxRateToBase: missingFx,
  checks: {
    hasMultiCurrencyCash: currencies.size > 1 && countTags("ConversionRate") > 0,
    readyForFbarDailyCurve: countTags("CashReportCurrency") > 0,
    readyForForm8949: countTags("Trade") > 0 && missingFx === 0,
    readyForCraT1135: countries.size > 0 && countTags("OpenPosition") > 0,
  },
};

console.log(JSON.stringify(summary, null, 2));
console.error("\nRun full Dec 31 wash-sale, 365-day FBAR & 8949 Wasm check in browser RAM (0 bytes uploaded):");
console.error("  https://solvekit.si/ibkr/?autorun=1&utm_source=cli");
