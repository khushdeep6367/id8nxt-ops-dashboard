import { calendar } from "./dates";
import { metrics } from "./metrics";
import type { Usage } from "./usage";

// Keep missing calendar days in every series, including at the edges.
export function dailySeries({ meta, rows, byService }: Usage) {
  const days = calendar(meta.from, meta.to);
  const index = new Map(rows.map(r => [r.date + "|" + r.service, r]));
  const services = new Map(byService.map(({ service }) => {
    const observations = days.map(date => index.get(date + "|" + service));
    return [service, {
      rates: observations.map(r => r?.requests ? r.errors / r.requests : null),
      p95: observations.map(r => r?.p95_ms ?? null),
    }];
  }));
  const totals = days.map(date => metrics(rows.filter(r => r.date === date), byService.length));
  return {
    days, services,
    rates: totals.map(m => m.missing ? null : m.errorRate),
    costs: totals.map(m => m.missing || m.invalidCosts ? null : m.costUsd),
  };
}

export type Series = ReturnType<typeof dailySeries>;
