import type { UsageRow } from "./types";

export function median(values: number[]) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return (sorted[mid] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2;
}

export function metrics(rows: UsageRow[], expected: number) {
  const requests = rows.reduce((sum, r) => sum + r.requests, 0);
  const errors = rows.reduce((sum, r) => sum + r.errors, 0);
  const latency = rows.flatMap(r => r.p95_ms === null ? [] : [r.p95_ms]);
  const costs = rows.flatMap(r => r.cost_usd === null ? [] : [Math.round(100 * r.cost_usd)]);
  return {
    requests, errors,
    errorRate: requests ? errors / requests : null,
    medianP95: median(latency),
    costUsd: costs.length ? costs.reduce((sum, c) => sum + c, 0) / 100 : null,
    missing: expected - rows.length,
    invalidCosts: rows.length - costs.length,
    missingLatency: rows.length - latency.length,
    zeroTraffic: rows.filter(r => !r.requests).length,
  };
}

export type Metrics = ReturnType<typeof metrics>;
export type Metric = "costUsd" | "errorRate" | "medianP95";

export function incomplete(data: Metrics, key: Metric) {
  const invalid = { costUsd: data.invalidCosts, errorRate: data.zeroTraffic, medianP95: data.missingLatency };
  return data.missing > 0 || invalid[key] > 0 || data[key] === null;
}

// Error rate changes use percentage points. Spend and alert changes use relative %.
export function change(now: Metrics, base: Metrics, key: Metric, points = false) {
  const a = now[key], b = base[key];
  if (a === null || b === null || incomplete(now, key) || incomplete(base, key)) return null;
  return points ? (a - b) * 100 : b ? (a / b - 1) * 100 : null;
}
