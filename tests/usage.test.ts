import { expect, it } from "vitest";
import { defaultUsage, getUsage } from "../lib/usage";
import { shift } from "../lib/dates";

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
