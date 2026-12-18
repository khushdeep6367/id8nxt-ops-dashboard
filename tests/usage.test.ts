import { expect, it } from "vitest";
import { defaultUsage, getUsage } from "../lib/usage";
import { shift } from "../lib/dates";
import { dailySeries } from "../lib/series";

it("uses the actual dataset boundaries and only known spend", () => {
  const data = getUsage();
  expect(data.summary).toMatchObject({requests: 44229319, errors: 167518, costUsd: 16713.25, missing: 1, invalidCosts: 1});
});

it("shows the latest week with no misleading deltas against October 17–23", () => {
  const data = defaultUsage();
  expect(data.meta).toMatchObject({from: "2026-10-24", to: "2026-10-30"});
  expect(data.summary).toMatchObject({errors: 62655, requests: 10454127, costUsd: 3974.71,
    costChangePct: null, errorRateChangePp: null, degradingServices: 1});
  expect(data.baseline.missing).toBe(1);
  expect(data.alerts).toMatchObject([{service: "search", severity: "critical"}]);
});

it("checks incomplete current and previous spend independently of reliability", () => {
  for (const date of ["2026-10-09", "2026-10-10"]) {
    const {summary} = getUsage({from: date, to: date, service: "search"});
    expect(summary.costChangePct).toBeNull();
    expect(summary.errorRateChangePp).toBeTypeOf("number");
  }
});

it("uses history outside the filter without looking ahead or flagging weekend dips", () => {
  for (let i = 0; i < 30; i++) {
    const date = shift("2026-10-01", i);
    const {alerts} = getUsage({from: date, to: date});
    expect(alerts.map(a => a.service)).toEqual(i < 21 ? [] : ["search"]);
    if (i >= 21) expect(alerts[0].severity).toBe(i === 21 ? "warning" : "critical");
  }
});

it("keeps latest-day impact scoped to the whole fleet during drill-down", () => {
  const alert = defaultUsage().alerts[0];
  expect(alert.impact).toEqual({ errors: 9911, share: 9911 / 12884 });
  expect(alert.rate?.baseline).toBeCloseTo(0.017366, 6);
  expect(alert.p95).toEqual({ baseline: 713, recent: 1252 });
  expect(getUsage({service: "search", q: "arc"}).alerts[0]).toEqual(alert);
  expect(getUsage({to: "2026-10-29"}).alerts[0].impact?.errors).toBe(8486);
});

it("separates unassessed services from fully assessed services", () => {
  expect(getUsage({to: "2026-10-07"}).summary.assessedServices).toBe(0);
  expect(getUsage({to: "2026-10-19"}).summary.assessedServices).toBe(7);
  expect(defaultUsage().summary.assessedServices).toBe(8);
});

it("keeps gaps aligned across chart series and limits exclusions to the affected measure", () => {
  const all = dailySeries(getUsage());
  expect(all.days).toHaveLength(30);
  expect(all.rates[18]).toBeNull();
  expect(all.costs[8]).toBeNull();
  expect(all.rates[8]).toBeGreaterThan(0);
  expect(all.services.get("web-gateway")?.rates[18]).toBeNull();
  expect(all.services.get("media-resize")?.p95[4]).toBeNull();
  expect(all.services.get("media-resize")?.rates[4]).toBeGreaterThan(0);
});
