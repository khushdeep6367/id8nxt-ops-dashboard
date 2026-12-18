import raw from "../service-usage.json";
import { clean } from "./clean";
import { detect } from "./anomalies";
import { lengthInDays, shift, validDate } from "./dates";
import { change, metrics } from "./metrics";
import type { Filters } from "./types";

const { rows, services, quality } = clean(raw);
const availableFrom = rows[0].date;
const availableTo = rows[rows.length - 1].date;
const rank = { critical: 0, warning: 1, insufficient: 2, stable: 3 };

export class FilterError extends Error {}

export function getUsage(input: Partial<Filters> = {}) {
  const service = input.service?.trim().toLowerCase() ?? "";
  const q = input.q?.trim().toLowerCase() ?? "";
  const from = input.from ?? availableFrom;
  const to = input.to ?? availableTo;
  if (!validDate(from) || !validDate(to)) throw new FilterError("Use valid YYYY-MM-DD dates.");
  if (from > to) throw new FilterError("Start date must be on or before end date.");
  if (service && !services.includes(service)) throw new FilterError("Unknown service.");

  const names = services.filter(name => (!service || name === service) && name.includes(q));
  const days = lengthInDays(from, to);
  const baselineFrom = shift(from, -days);
  const history = rows.filter(r => names.includes(r.service));
  const current = history.filter(r => r.date >= from && r.date <= to);
  const previous = history.filter(r => r.date >= baselineFrom && r.date < from);
  const totals = metrics(current, names.length * days);
  const baseline = metrics(previous, names.length * days);
  const byService = names.map(name => {
    const records = history.filter(r => r.service === name);
    const stats = metrics(current.filter(r => r.service === name), days);
    return {
      service: name, region: records[0].region, ...stats,
      health: detect(records, to),
    };
  }).sort((a, b) => rank[a.health.severity] - rank[b.health.severity] || b.errors - a.errors);
  const assessedServices = byService.filter(r => r.health.severity !== "insufficient").length;
  // Keep the fleet denominator independent of search and service filters.
  const latest = rows.filter(r => r.date === to);
  const fleetErrors = latest.reduce((sum, row) => sum + row.errors, 0);
  const alerts = byService.filter(r => rank[r.health.severity] < 2).map(r => {
    const errors = latest.find(row => row.service === r.service)?.errors;
    const impact = latest.length === services.length && fleetErrors && errors !== undefined
      ? { errors, share: errors / fleetErrors } : null;
    return { service: r.service, impact, ...r.health };
  });
  // Percentiles for different services cannot be combined into a fleet percentile.
  return {
    meta: { from, to, service, q, availableFrom, availableTo, services, baselineFrom },
    summary: {
      requests: totals.requests, errors: totals.errors, errorRate: totals.errorRate,
      costUsd: totals.costUsd, degradingServices: alerts.length, assessedServices,
      errorRateChangePp: change(totals, baseline, "errorRate", true),
      costChangePct: change(totals, baseline, "costUsd"),
      missing: totals.missing, invalidCosts: totals.invalidCosts, zeroTraffic: totals.zeroTraffic,
    },
    baseline: { missing: baseline.missing, invalidCosts: baseline.invalidCosts,
      zeroTraffic: baseline.zeroTraffic, available: previous.length > 0 },
    byService, alerts, rows: current, quality,
  };
}

export type Usage = ReturnType<typeof getUsage>;

export function defaultUsage() {
  return getUsage({ from: shift(availableTo, -6), to: availableTo });
}
