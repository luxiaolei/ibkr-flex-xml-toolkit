# IBKR Flex Query XML Test Generator & Offline Tax Pre-Flight Auditor

> **Zero-Upload Offline CLI (MIT)** — Generate anonymized synthetic Interactive Brokers (IBKR) Flex Query XML fixtures and pre-flight check your real Flex XML exports (`FinCEN FBAR`, `CRA T1135`, `IRS Form 8949`, `Section 1091 Wash Sales`, corporate splits, and option assignments) 100% locally without uploading account PII to third-party SaaS servers.

## Why Offline Zero-Upload Tools Matter for Cross-Border IBKR Investors

Most tax tools ask you to upload raw broker statements containing your full account ID, legal name, balances, and trade history onto remote servers. Even worse, naive CSV scripts frequently miscalculate:
1. **FinCEN Form 114 (FBAR) / Form 8938 365-Day Daily Peak Balance** during brief multi-currency FX wires or intraday margin shifts
2. **IRS Section 1091 61-Day (`[-30, +30]`) Wash Sales** across multiple accounts and replacement lots
3. **Corporate Actions & Option Assignments** (`FS`/`RS` split-adjusted cost basis and option premium integration)
4. **Canada CRA T1135 Max Cost Amount** in CAD (properly excluding Canadian-domiciled issuers)

## Coming December 15, 2026: **IBKR-ZeroTax Wasm** (100% Browser WebAssembly Engine)

We are shipping the deterministic **Rust → WebAssembly (`wasm32-unknown-unknown`)** workpaper engine that executes inside your local browser memory (verifiable in Chrome DevTools `F12` Network panel — **0 bytes leave your computer**), outputting:
- FinCEN FBAR 365-day USD curve & exact peak date
- CRA T1135 max cost basis & year-end FMV schedule
- IRS Form 8949 FIFO + LIFO + Section 1091 Wash Sale CSV workpapers for CPA review

*Follow [luxiaolei](https://github.com/luxiaolei) or watch this repository for the December 15 public Cloudflare Pages launch (`$29` Single Tax Year / `$49` Multi-Account Pro).*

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

---
More zero-server/developer utilities by **IntelliFin Limited** (HK):
- [Lemon Squeezy `/v1/licenses/*` → Stripe Migration Spec](https://github.com/luxiaolei/lemon-squeezy-stripe-license-spec) · Live Hub: https://money-scout-cws-license.ab-claudecodegate.workers.dev/
- [B2B Permits & SEC Form D MCP + n8n Workflows](https://github.com/luxiaolei/b2b-permits-formd-mcp-workflows)
- [Meta Ad Library CSV Toolkit](https://github.com/luxiaolei/meta-ad-library-csv-toolkit) · [Amazon ASIN/BSR Auditor](https://github.com/luxiaolei/amazon-asin-bsr-fee-auditor)

> *Workpaper tool disclaimer: Mathematical data-aggregation CLI/fixtures only — not tax, accounting, or legal advice.*
