#!/usr/bin/env node
/**
 * Zero-dependency Canadian Section 47 Weighted-Average ACB vs FIFO Verification Vector (MIT).
 * Compares broker FIFO cost against CAD weighted-average ACB at Bank of Canada settlement rates
 * on ordinary buy/sell lots (no corporate actions).
 */
import { readFileSync } from "node:fs";

const path = process.argv[2] || "fixtures/canada_acb_3lot_vector.json";
const vec = JSON.parse(readFileSync(path, "utf8"));
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

let totalShares = 0;
let totalAcbCad = 0;
const fifoLots = [];
for (const b of vec.buys) {
  const cad = b.shares * b.usd_per_share * b.boc_usdcad;
  totalShares += b.shares;
  totalAcbCad += cad;
  fifoLots.push({ rem: b.shares, cadPerShare: b.usd_per_share * b.boc_usdcad });
}

const avgAcbPerShare = totalAcbCad / totalShares;
const s = vec.sale;
const proceedsCad = round2(s.shares * s.usd_per_share * s.boc_usdcad);
const commCad = round2(s.commission_usd * s.boc_usdcad);
const acbCostCad = round2(s.shares * avgAcbPerShare);
const acbGainCad = round2(proceedsCad - commCad - acbCostCad);

let need = s.shares;
let fifoCostRaw = 0;
for (const lot of fifoLots) {
  if (need <= 0) break;
  const take = Math.min(need, lot.rem);
  fifoCostRaw += take * lot.cadPerShare;
  need -= take;
}
const fifoCostCad = round2(fifoCostRaw);
const fifoGainCad = round2(proceedsCad - commCad - fifoCostCad);
const remainingAcbCad = round2(totalAcbCad - acbCostCad);

const actual = {
  total_acb_cad: round2(totalAcbCad),
  avg_acb_per_share_cad: Math.round(avgAcbPerShare * 10000) / 10000,
  proceeds_cad: proceedsCad,
  commission_cad: commCad,
  fifo_cost_cad: fifoCostCad,
  fifo_gain_cad: fifoGainCad,
  ca_acb_cost_cad: acbCostCad,
  ca_acb_gain_cad: acbGainCad,
  remaining_shares: totalShares - s.shares,
  remaining_acb_cad: remainingAcbCad,
};

for (const [k, expVal] of Object.entries(vec.expected)) {
  if (actual[k] !== expVal) {
    console.error(`MISMATCH ${k}: actual=${actual[k]} expected=${expVal}`);
    process.exit(1);
  }
}

console.log("PASS | Canada 3-lot ACB vs FIFO vector matched:", JSON.stringify(actual));
