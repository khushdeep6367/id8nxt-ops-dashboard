import { shift } from "./dates";
import { change, incomplete, metrics } from "./metrics";
import type { UsageRow } from "./types";

export function detect(history: UsageRow[], end: string) {
  const start = shift(end, -9);
  const split = shift(end, -2);
  const window = history.filter(r => r.date >= start && r.date <= end);
  const recent = metrics(window.filter(r => r.date >= split), 3);
  const base = metrics(window.filter(r => r.date < split), 7);
  const rateReady = recent.missing + recent.zeroTraffic === 0 && base.missing + base.zeroTraffic <= 2;
  const latencyReady = recent.missing + recent.missingLatency === 0 && base.missing + base.missingLatency <= 2;
  const errors = rateReady && recent.errorRate !== null && base.errorRate !== null &&
    recent.errorRate >= base.errorRate * 1.5 && recent.errorRate >= base.errorRate + 0.002;
  const latency = latencyReady && recent.medianP95 !== null && base.medianP95 !== null &&
    recent.medianP95 > base.medianP95 && recent.medianP95 >= base.medianP95 * 1.5;
  const severity = errors && latency ? "critical" : errors || latency ? "warning" :
    !rateReady || !latencyReady ? "insufficient" : "stable";
  // A partial baseline may trigger a warning, but cannot support a numeric comparison.
  const comparison = (key: "errorRate" | "medianP95") =>
    incomplete(recent, key) || incomplete(base, key) ? null :
      { baseline: base[key]!, recent: recent[key]! };
  return {
    severity, errors, latency,
    rate: comparison("errorRate"),
    p95: comparison("medianP95"),
    partial: !!(recent.missing || base.missing || recent.missingLatency || base.missingLatency ||
      recent.zeroTraffic || base.zeroTraffic),
    errorRateChangePct: change(recent, base, "errorRate"),
    latencyChangePct: change(recent, base, "medianP95"),
  } as const;
}
