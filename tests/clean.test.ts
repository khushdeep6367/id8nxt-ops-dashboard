import { expect, it } from "vitest";
import { clean } from "../lib/clean";
import raw from "../service-usage.json";

it("preserves input and removes only the duplicate and ambiguous entry", () => {
  const snapshot = structuredClone(raw);
  const { rows, services, quality } = clean(raw);
  expect(raw).toEqual(snapshot);
  expect(rows).toHaveLength(239);
  expect(services).toHaveLength(8);
  expect(quality).toMatchObject({ duplicatesRemoved: 1, quarantinedRows: 1, missingLatency: 2, invalidCosts: 1 });
  expect(quality.issues).toHaveLength(6);
  expect(quality.issues.find(i => i.service === "Payments-API")?.record).toEqual(raw[151]);
  expect(rows.filter(r => r.date === "2026-10-19" && r.service === "payments-api"))
    .toMatchObject([{ requests: 95398 }]);
  expect(rows.some(r => r.date === "2026-10-19" && r.service === "web-gateway")).toBe(false);
  expect(rows.map(r => r.date)).toEqual(rows.map(r => r.date).sort());
});

it("normalizes unambiguous variants and never chooses between conflicting canonical rows", () => {
  const row = raw[0];
  expect(clean([{ ...row, service: " Auth-API " }]).rows[0].service).toBe("auth-api");
  expect(clean([row, { ...row, requests: 99999 }]).quality.quarantinedRows).toBe(2);
});

it("rejects impossible dates and impossible counts", () => {
  expect(clean([{ ...raw[0], date: "2026-02-29" }, { ...raw[1], requests: 1 }]).rows).toEqual([]);
});

it("retains valid metrics when cost or latency is unusable", () => {
  const {rows} = clean(raw);
  expect(rows.find(r => r.cost_usd === null)).toMatchObject({ service: "search", requests: 273809, p95_ms: 248 });
  expect(rows.filter(r => r.p95_ms === null).map(r => r.date)).toEqual(["2026-10-05", "2026-10-15"]);
});

it("reports a missing calendar day even when every service is absent", () => {
  const { quality, rows } = clean(raw.filter(row => row.date !== "2026-10-07"));
  const missing = quality.issues.filter(i => i.date === "2026-10-07");
  expect(missing).toHaveLength(8);
  expect(missing.every(i => i.record === null)).toBe(true);
  expect(rows.some(row => row.date === "2026-10-07")).toBe(false);
});
