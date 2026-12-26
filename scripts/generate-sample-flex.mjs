#!/usr/bin/env node
/**
 * Synthetic Anonymized IBKR Flex Query XML Generator CLI.
 * Generates realistic multi-currency, multi-lot, wash-sale, corporate-action split,
 * option-assignment, FBAR single-day spike, and CRA T1135 test fixtures with 0 real PII.
 *
 * Usage:
 *   node scripts/generate-sample-flex.mjs [outputPath] [--year 2025] [--account U9001234]
 */
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

function parseArgs(argv) {
  let outPath = null;
  let year = 2025;
  let accountId = 'U9001234';
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--year' && /^\d{4}$/.test(argv[i + 1])) {
      year = Number(argv[++i]);
    } else if (a === '--account' && argv[i + 1]) {
      accountId = argv[++i];
    } else if (!a.startsWith('-') && !outPath) {
      outPath = a;
    } else {
      throw new TypeError('Expected [outputPath] [--year YYYY] [--account syntheticId].');
    }
  }
  return { outPath, year, accountId };
}

export function generateSampleFlexXml({ year = 2025, accountId = 'U9001234' } = {}) {
  if (!Number.isInteger(year) || year < 1001 || year > 9999) throw new RangeError("Expected a four-digit year with a four-digit prior year.");
  if (typeof accountId !== "string" || !accountId.trim() || /[\p{Cc}\p{Cs}\uFFFE\uFFFF]/u.test(accountId)) {
    throw new TypeError("Expected a nonempty synthetic account ID without control characters.");
  }
  const account = accountId.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const prevYear = year - 1;
  const expiry = String(year).slice(-2) + "0620";
  let tradeId = 0;
  return `<?xml version="1.0" encoding="UTF-8"?>
<FlexQueryResponse queryName="Synthetic-IBKR-CrossBorder-Fixture" type="AF">
  <FlexStatements count="1">
    <FlexStatement accountId="${account}" fromDate="${year}0101" toDate="${year}1231" currency="USD">
      <CashReport>
        <CashReportCurrency currency="USD" startingCash="25000.00" endingCash="51250.00" fxRateToBase="1" />
        <CashReportCurrency currency="EUR" startingCash="0.00" endingCash="0.00" fxRateToBase="1.10" />
        <CashReportCurrency currency="CAD" startingCash="12000.00" endingCash="6600.00" fxRateToBase="0.72" />
      </CashReport>
      <ConversionRates>
        <ConversionRate reportDate="${year}0101" fromCurrency="CAD" toCurrency="USD" rate="0.72" />
        <ConversionRate reportDate="${year}0714" fromCurrency="EUR" toCurrency="USD" rate="1.15" />
        <ConversionRate reportDate="${year}0716" fromCurrency="EUR" toCurrency="USD" rate="1.14" />
        <ConversionRate reportDate="${year}1231" fromCurrency="CAD" toCurrency="USD" rate="0.71" />
      </ConversionRates>
      <CashTransactions>
        <CashTransaction type="Deposits/Withdrawals" dateTime="${year}0714" amount="100000.00" currency="EUR" description="Synthetic EUR Wire In" />
        <CashTransaction type="Deposits/Withdrawals" dateTime="${year}0716" amount="-100000.00" currency="EUR" description="Synthetic EUR Wire Out" />
        <CashTransaction symbol="NVDA" type="Dividends" dateTime="${year}0915" amount="250.00" currency="USD" description="NVDA Cash Dividend" />
        <CashTransaction symbol="MSFT" type="Dividends" dateTime="${year}1118" amount="380.00" currency="USD" description="MSFT Cash Dividend" />
      </CashTransactions>
      <CorporateActions>
        <CorporateAction symbol="NVDA" type="FS" exDate="${year}0401" actionDescription="NVDA SPLIT 4 FOR 1" />
        <CorporateAction symbol="RIVX" type="RS" exDate="${year}0501" actionDescription="RIVX REVERSE SPLIT 1 FOR 10" />
      </CorporateActions>
      <Trades>
        <!-- Long-term vs short-term FIFO/LIFO divergence on MSFT -->
        <Trade tradeID="${++tradeId}" symbol="MSFT" issuerCountryCode="US" listingExchange="NASDAQ" assetCategory="STK" tradeDate="${prevYear}0201" quantity="100" tradePrice="350.00" ibCommission="-1.00" currency="USD" fxRateToBase="1" buySell="BUY" />
        <Trade tradeID="${++tradeId}" symbol="MSFT" issuerCountryCode="US" listingExchange="NASDAQ" assetCategory="STK" tradeDate="${year}0310" quantity="100" tradePrice="430.00" ibCommission="-1.00" currency="USD" fxRateToBase="1" buySell="BUY" />
        <Trade tradeID="${++tradeId}" symbol="MSFT" issuerCountryCode="US" listingExchange="NASDAQ" assetCategory="STK" tradeDate="${year}0820" quantity="-100" tradePrice="410.00" ibCommission="-1.00" currency="USD" fxRateToBase="1" buySell="SELL" />

        <!-- 30-day Forward Wash Sale on TSLA -->
        <Trade tradeID="${++tradeId}" symbol="TSLA" issuerCountryCode="US" listingExchange="NASDAQ" assetCategory="STK" tradeDate="${year}0110" quantity="100" tradePrice="220.00" ibCommission="0" currency="USD" fxRateToBase="1" buySell="BUY" />
        <Trade tradeID="${++tradeId}" symbol="TSLA" issuerCountryCode="US" listingExchange="NASDAQ" assetCategory="STK" tradeDate="${year}0210" quantity="-100" tradePrice="180.00" ibCommission="0" currency="USD" fxRateToBase="1" buySell="SELL" />
        <Trade tradeID="${++tradeId}" symbol="TSLA" issuerCountryCode="US" listingExchange="NASDAQ" assetCategory="STK" tradeDate="${year}0224" quantity="100" tradePrice="185.00" ibCommission="0" currency="USD" fxRateToBase="1" buySell="BUY" />
        <Trade tradeID="${++tradeId}" symbol="TSLA" issuerCountryCode="US" listingExchange="NASDAQ" assetCategory="STK" tradeDate="${year}0605" quantity="-100" tradePrice="245.00" ibCommission="0" currency="USD" fxRateToBase="1" buySell="SELL" />

        <!-- Forward Split 4:1 on NVDA & Reverse Split 1:10 on RIVX -->
        <Trade tradeID="${++tradeId}" symbol="NVDA" issuerCountryCode="US" listingExchange="NASDAQ" assetCategory="STK" tradeDate="${year}0115" quantity="100" tradePrice="100.00" ibCommission="0" currency="USD" fxRateToBase="1" buySell="BUY" />
        <Trade tradeID="${++tradeId}" symbol="NVDA" issuerCountryCode="US" listingExchange="NASDAQ" assetCategory="STK" tradeDate="${year}0615" quantity="-200" tradePrice="35.00" ibCommission="0" currency="USD" fxRateToBase="1" buySell="SELL" />
        <Trade tradeID="${++tradeId}" symbol="RIVX" issuerCountryCode="US" listingExchange="NASDAQ" assetCategory="STK" tradeDate="${year}0201" quantity="100" tradePrice="10.00" ibCommission="0" currency="USD" fxRateToBase="1" buySell="BUY" />
        <Trade tradeID="${++tradeId}" symbol="RIVX" issuerCountryCode="US" listingExchange="NASDAQ" assetCategory="STK" tradeDate="${year}0615" quantity="-10" tradePrice="130.00" ibCommission="0" currency="USD" fxRateToBase="1" buySell="SELL" />

        <!-- Short Put Assignment on AAPL integrating $399 net premium into stock lot basis -->
        <Trade tradeID="${++tradeId}" symbol="AAPL  ${expiry}P00180000" underlyingSymbol="AAPL" putCall="P" strike="180" multiplier="100" assetCategory="OPT" tradeDate="${year}0502" quantity="-1" tradePrice="4.00" ibCommission="-1.00" currency="USD" fxRateToBase="1" buySell="SELL" />
        <Trade tradeID="${++tradeId}" symbol="AAPL  ${expiry}P00180000" underlyingSymbol="AAPL" putCall="P" strike="180" multiplier="100" assetCategory="OPT" tradeDate="${year}0620" quantity="1" tradePrice="0" ibCommission="0" currency="USD" fxRateToBase="1" buySell="BUY" transactionType="Assignment" notes="A" />
        <Trade tradeID="${++tradeId}" symbol="AAPL" issuerCountryCode="US" listingExchange="NASDAQ" assetCategory="STK" tradeDate="${year}0620" quantity="100" tradePrice="180.00" ibCommission="-1.00" currency="USD" fxRateToBase="1" buySell="BUY" transactionType="Assignment" notes="A" />
        <Trade tradeID="${++tradeId}" symbol="AAPL" issuerCountryCode="US" listingExchange="NASDAQ" assetCategory="STK" tradeDate="${year}1001" quantity="-100" tradePrice="195.00" ibCommission="-1.00" currency="USD" fxRateToBase="1" buySell="SELL" />

        <!-- Canadian TSX security (excluded from CRA T1135 foreign property schedule) -->
        <Trade tradeID="${++tradeId}" symbol="RY.TO" issuerCountryCode="CA" listingExchange="TSX" assetCategory="STK" tradeDate="${year}0120" quantity="40" tradePrice="135.00" ibCommission="0" currency="CAD" fxRateToBase="0.72" buySell="BUY" />
      </Trades>
      <OpenPositions>
        <OpenPosition symbol="MSFT" issuerCountryCode="US" listingExchange="NASDAQ" assetCategory="STK" reportDate="${year}1231" position="100" markPrice="440.00" currency="USD" fxRateToBase="1" />
        <OpenPosition symbol="NVDA" issuerCountryCode="US" listingExchange="NASDAQ" assetCategory="STK" reportDate="${year}1231" position="200" markPrice="40.00" currency="USD" fxRateToBase="1" />
        <OpenPosition symbol="RY.TO" issuerCountryCode="CA" listingExchange="TSX" assetCategory="STK" reportDate="${year}1231" position="40" markPrice="145.00" currency="CAD" fxRateToBase="0.71" />
      </OpenPositions>
    </FlexStatement>
  </FlexStatements>
</FlexQueryResponse>
`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let opts, xml;
  try {
    opts = parseArgs(process.argv.slice(2));
    xml = generateSampleFlexXml(opts);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
  if (opts.outPath) {
    writeFileSync(opts.outPath, xml, 'utf8');
    console.error(`Wrote synthetic IBKR Flex XML to ${opts.outPath}`);
    console.error("Inspect Dec 31 wash sales & 365-day FBAR peaks locally (0 bytes uploaded): https://solvekit.si/ibkr/?autorun=1&utm_source=cli");
  } else {
    process.stdout.write(xml);
  }
}
