import { calendar, validDate } from "./dates";
import type { Issue, UsageRow } from "./types";

export function clean(raw: UsageRow[]) {
  const issues: Issue[] = [];
  const seen = new Set<string>();
  const groups = new Map<string, UsageRow[]>();
  let duplicatesRemoved = 0;
  let quarantinedRows = 0;
  const flag = (record: UsageRow, issue: string, action: string) =>
    issues.push({ date: record.date, service: record.service, issue, action, record });

  for (const row of raw) {
    const { date, service, region, requests, errors, p95_ms, cost_usd } = row;
    const id = JSON.stringify([date, service, region, requests, errors, p95_ms, cost_usd]);
    if (seen.has(id)) {
      duplicatesRemoved++;
      flag(row, "Exact duplicate", "Removed extra copy");
      continue;
    }
    seen.add(id);
    if (!validDate(date) || !service?.trim() || !region?.trim() ||
        !Number.isSafeInteger(requests) || requests < 0 ||
        !Number.isSafeInteger(errors) || errors < 0 || errors > requests) {
      quarantinedRows++;
      flag(row, "Invalid identity, date or counts", "Quarantined");
      continue;
    }
    const key = [date, service.trim().toLowerCase(), region].join("|");
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  }

  const rows: UsageRow[] = [];
  for (const group of groups.values()) {
    const service = group[0].service.trim().toLowerCase();
    const canonical = group.filter(r => r.service === service);
    // Never pick an arbitrary winner when two canonical rows disagree.
    const keep = group.length === 1 ? group[0] : canonical.length === 1 ? canonical[0] : null;
    for (const row of group) {
      if (row !== keep) {
        quarantinedRows++;
        flag(row, "Conflicting record for " + service, "Quarantined without reassignment");
        continue;
      }
      const copy = { ...row, service };
      if (service !== row.service) flag(row, "Inconsistent name", "Normalized to " + service);
      if (row.p95_ms == null || !Number.isFinite(row.p95_ms) || row.p95_ms < 0) {
        flag(row, "Missing or invalid P95", "Excluded latency only");
        copy.p95_ms = null;
      }
      if (row.cost_usd == null || !Number.isFinite(row.cost_usd) || row.cost_usd < 0) {
        flag(row, "Invalid cost (" + row.cost_usd + " USD)", "Excluded cost only");
        copy.cost_usd = null;
      }
      rows.push(copy);
    }
  }
  rows.sort((a, b) => a.date.localeCompare(b.date) || a.service.localeCompare(b.service));
  const services = [...new Set(rows.map(r => r.service))].sort();
  const keys = new Set(rows.map(r => r.date + "|" + r.service));
  const dates = raw.map(r => r.date).filter(validDate).sort();
  for (const date of dates.length ? calendar(dates[0], dates[dates.length - 1]) : []) {
    for (const service of services) {
      if (!keys.has(date + "|" + service)) {
        issues.push({ date, service, issue: "Missing service-day", action: "Left a gap", record: null });
      }
    }
  }
  issues.sort((a, b) => a.date.localeCompare(b.date));
  return { rows, services, quality: { duplicatesRemoved, quarantinedRows, issues,
    missingLatency: rows.filter(r => r.p95_ms === null).length,
    invalidCosts: rows.filter(r => r.cost_usd === null).length } };
}
