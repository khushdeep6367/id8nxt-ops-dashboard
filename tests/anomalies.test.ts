import { expect, it } from "vitest";
import { detect } from "../lib/anomalies";
import { shift } from "../lib/dates";
import raw from "../service-usage.json";

const end = "2026-10-30";
const series = (errors = 10, latency = 100) => Array.from({length: 10}, (_, i) => ({
  ...raw[0], date: shift(end, i - 9), requests: 1000,
  errors: i < 7 ? 10 : errors, p95_ms: i < 7 ? 100 : latency,
}));

it("detects sustained independent and simultaneous regressions", () => {
  expect(detect(series(), end).severity).toBe("stable");
  expect(detect(series(15), end).severity).toBe("warning");
  expect(detect(series(10, 150), end).severity).toBe("warning");
  expect(detect(series(20, 200), end).severity).toBe("critical");
});

it("requires a material error increase even when the relative change is large", () => {
  const tiny = series().map((r, i) => ({ ...r, errors: i < 7 ? 1 : 2 }));
  expect(detect(tiny, end).severity).toBe("stable");
});

it("uses calendar days and suppresses partial changes", () => {
  expect(detect(series().slice(3), end).severity).toBe("insufficient");
  expect(detect(series().slice(0, 9), end).severity).toBe("insufficient");
  expect(detect(series(20).slice(1), end)).toMatchObject({severity: "warning", errorRateChangePct: null, partial: true});
  const missing = series().map((r, i) => i === 9 ? {...r, p95_ms: null} : r);
  expect(detect(missing, end)).toMatchObject({severity: "insufficient", latencyChangePct: null});
});

it("handles a zero baseline without inventing a relative percentage", () => {
  const history = series().map((row, i) => ({ ...row, errors: i < 7 ? 0 : 2 }));
  expect(detect(history, end)).toMatchObject({
    severity: "warning", errorRateChangePct: null, rate: { baseline: 0, recent: 0.002 }
  });
});

it("suppresses only the incomplete latency comparison", () => {
  const history = series(20, 200).map((row, i) => i ? row : { ...row, p95_ms: null });
  expect(detect(history, end)).toMatchObject({
    severity: "critical", partial: true, errorRateChangePct: 100, latencyChangePct: null,
    rate: { baseline: 0.01, recent: 0.02 }, p95: null
  });
});
