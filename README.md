# IBKR Flex Query XML Fixture Generator & Offline Tax Pre-Auditor

Browser-based offline IBKR Flex XML auditor (runs locally, no file uploads): https://solvekit.si/ibkr/

<p align="center">
  <a href="https://solvekit.si/ibkr/?autorun=1"><img src="./assets/ibkr_preview.gif" alt="IBKR-ZeroTax Rust Wasm Demo" width="760" /></a>
</p>

**Live Interactive Zero-Upload Wasm App (0 Bytes Leave Chrome)**: [**Try Instant Browser Sample (`?autorun=1`)**](https://solvekit.si/ibkr/?autorun=1) | [**solvekit.si/ibkr/**](https://solvekit.si/ibkr/) | [**15s Chrome DevTools (`F12`) 0KB-Upload Proof**](https://x.com/TheSilverDoggy/status/2131899061724905933) | [**24-Point Flex XML Tax Checklist**](https://github.com/luxiaolei/ibkr-flex-query-tax-checklist) | [**Launch Hugging Face Space**](https://huggingface.co/spaces/XiaoleiLu/ibkr-flex-xml-wasm-demo) ([Direct Wasm App](https://xiaoleilu-ibkr-flex-xml-wasm-demo.static.hf.space/) | [GitHub Pages Mirror](https://luxiaolei.github.io/ibkr-flex-xml-toolkit/)) · [**One-Time Tiers (`$9`/`$49`/`$79`)**](https://tools.intellifin.org/ibkr-pro) · [Local Wasm vs. Excel Comparison](https://solvekit.si/compare/ibkr-flex-query-xml-vs-manual-spreadsheet-tax-prep/)

Generate an anonymized IBKR Flex XML fixture and audit FBAR, CRA T1135, Form 8949, and Wash Sales locally in 15 seconds (0 bytes uploaded):
```bash
git clone https://github.com/luxiaolei/ibkr-flex-xml-toolkit && cd ibkr-flex-xml-toolkit && node scripts/generate-sample-flex.mjs ./sample-ibkr-2025.xml --year 2025 --account U9001234 && node scripts/audit-flex-xml.mjs --file ./sample-ibkr-2025.xml
```

| Solution | PII Upload Required? | Coverage | Price |
|---|---|---|---|
| **IBKR Flex CLI & Live Wasm Preview** | No (100% offline browser/Node) | Synthetic Flex fixtures, FBAR 365-day peak, CRA T1135, 8949 | **Free (`MIT`)** |
| **IBKR-ZeroTax Pro Archive (Live)** | No (100% local browser Wasm) | Full multi-account FBAR Archive, T1135, 8949 FIFO/LIFO + Wash Sales | `From $49` (`$79` Cross-Border Archive Pro) |
| Hosted Crypto/Broker Tax Portals | Yes (uploads raw trade PII) | Generic CSV only, often misses T1135/1091 | `$79-$199/yr` |

## Why Offline Zero-Upload Tools Matter for Cross-Border IBKR Investors

Most tax tools ask you to upload raw broker statements containing your full account ID, legal name, balances, and trade history onto remote servers. Even worse, naive CSV scripts frequently miscalculate:
1. **FinCEN Form 114 (FBAR) / Form 8938 365-Day Daily Peak Balance** during brief multi-currency FX wires or intraday margin shifts
2. **IRS Section 1091 61-Day (`[-30, +30]`) Wash Sales** across multiple accounts and replacement lots
3. **Corporate Actions & Option Assignments** (`FS`/`RS` split-adjusted cost basis and option premium integration)
4. **Canada CRA T1135 Max Cost Amount** in CAD (properly excluding Canadian-domiciled issuers)

## Live Engine: **IBKR-ZeroTax Wasm** (100% Browser WebAssembly Engine)

We are shipping the deterministic **Rust → WebAssembly (`wasm32-unknown-unknown`)** workpaper engine that executes inside your local browser memory (verifiable in Chrome DevTools `F12` Network panel: **0 bytes leave your computer**), outputting:
- FinCEN FBAR 365-day USD curve & exact peak date
- CRA T1135 max cost basis & year-end FMV schedule
- IRS Form 8949 FIFO + LIFO + Section 1091 Wash Sale CSV workpapers for CPA review

*Live now (`$0` instant XML / CSV sample, `$9` 1-Run Snapshot, `$49` Single-Account Pro, `$79` Cross-Border Archive Pro one-time, no subscription): [**Run Sample Now**](https://solvekit.si/ibkr/?autorun=1) · [**Unlock Full Export**](https://tools.intellifin.org/ibkr-pro) · [**Watch 15s F12 0KB-Upload Proof**](https://x.com/TheSilverDoggy/status/2131899061724905933).*

## Quick Start (100% Offline CLI)

### 1. Generate a Realistic Anonymized IBKR Flex Query XML Fixture (No Real PII)
```bash
node scripts/generate-sample-flex.mjs ./sample-ibkr-2025.xml --year 2025 --account U9001234
```
Includes multi-lot MSFT FIFO/LIFO divergence, TSLA 30-day forward wash sale, NVDA 4:1 split, RIVX 1:10 reverse split, AAPL short put option assignment, EUR wire single-day FBAR spike, and Canadian TSX (`RY.TO`) CRA T1135 exclusion.

### 2. Audit Any Flex XML Export Locally Before Importing
```bash
node scripts/audit-flex-xml.mjs --file ./sample-ibkr-2025.xml
```

### 3. Verify Canada Section 47 Weighted-Average ACB vs FIFO Vector (Fixture C)
```bash
node scripts/verify-ca-acb.mjs fixtures/canada_acb_3lot_vector.json
```
Reproduces why copying IBKR FIFO (`C$984.77` gain) overstates Canadian Schedule 3 gains versus Section 47 weighted-average CAD ACB (`C$780.17` gain) using Bank of Canada daily settlement USD/CAD rates across three synthetic lots (ordinary buy/sell lots; corporate actions are outside this simplified vector).

---
More zero-server/developer utilities by **IntelliFin Limited** (HK):
- [Lemon Squeezy `/v1/licenses/*` → Stripe Migration Spec](https://github.com/luxiaolei/lemon-squeezy-stripe-license-spec) · Live Hub: https://tools.intellifin.org/
- [B2B Permits & SEC Form D MCP + n8n Workflows](https://github.com/luxiaolei/b2b-permits-formd-mcp-workflows)
- [Meta Ad Library CSV Toolkit](https://github.com/luxiaolei/meta-ad-library-csv-toolkit) · [Amazon ASIN/BSR Auditor](https://github.com/luxiaolei/amazon-asin-bsr-fee-auditor)

> *Workpaper tool disclaimer: Mathematical data-aggregation CLI/fixtures only, not tax, accounting, or legal advice.*
