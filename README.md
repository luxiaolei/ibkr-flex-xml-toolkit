# IBKR Flex XML fixtures and offline preflight

Generate a synthetic Flex export and inspect its structure with Node.js 20+ and no package install. The [MIT](LICENSE) scripts work offline. They read local files and print results. Use synthetic data for demos and avoid account details in filenames, which appear in output.

## Quick start

Run from a fresh checkout. The generator overwrites its output path, so give it a new filename.

```sh
git clone https://github.com/luxiaolei/ibkr-flex-xml-toolkit.git
cd ibkr-flex-xml-toolkit
node scripts/generate-sample-flex.mjs ./sample-ibkr-2025.xml --year 2025 --account U9001234
node scripts/audit-flex-xml.mjs --file ./sample-ibkr-2025.xml
```

The fixture contains **1 statement, 16 trades, 2 corporate actions, 4 cash transactions, 3 cash report currencies, 3 open positions and 4 conversion rates**. It includes earlier lot history, a repurchase, splits, an option assignment and CAD, EUR and USD entries. Omit the output path to print XML to stdout.

### Reading the report

The auditor writes JSON to stdout. It reads a UTF-8 Flex subset, checks element nesting and record locations, and ignores lookalike tags inside comments and CDATA. It checks selected decimal fields, FX rates and trade IDs within accounts. A duplicate ID or missing FX rate can turn a check false.

| Exit | Meaning |
|---|---|
| `0` | The file was parsed. Inspect `checks` and error counters even on success. |
| `1` | Missing file argument or file read error. |
| `2` | Malformed or unsupported input, including DTDs or invalid UTF-8. |

The four booleans are input hints. For instance, `readyForFbarDailyCurve` can be true with cash report rows and no daily series. The script does no tax filing, peak reconstruction, wash-sale calculation or full Flex schema validation. All four checks should be true for the generated sample.

### Fixture C · Canada weighted-average ACB vs FIFO

```sh
node scripts/verify-ca-acb.mjs fixtures/canada_acb_3lot_vector.json
```

The [three-lot vector](fixtures/canada_acb_3lot_vector.json) has 200 shares purchased and 120 sold. With the supplied exchange rates and rounding, the FIFO gain is **C$984.77** and the weighted-average gain is **C$780.17**. The C$204.60 difference is specific to these inputs. This independent arithmetic example reads JSON, excludes corporate actions and does not fetch rates. It is for review only.

## Separate browser demo

[Open the free sample](https://solvekit.si/ibkr/?autorun=1) or see the [IBKR browser workbench](https://solvekit.si/ibkr/) for exports starting at US$9. The browser app is separate from the CLI. The commands above work without opening it.

[![Preview of the browser workbench](./assets/ibkr_preview.gif)](https://solvekit.si/ibkr/?autorun=1)

[Static preview](./assets/ibkr_wasm_preview.png)
