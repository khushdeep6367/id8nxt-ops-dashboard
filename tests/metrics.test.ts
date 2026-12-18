import { expect, it } from "vitest";
import { change, median, metrics } from "../lib/metrics";
import raw from "../service-usage.json";

const row = { ...raw[0], requests: 100, errors: 10, cost_usd: 0.1 };
const full = metrics([row], 1);

it("weights error rates, sums cents and uses the median of available latencies", () => {
  const result = metrics([row, { ...row, requests: 900, cost_usd: 0.2, p95_ms: null }], 2);
  expect(result).toMatchObject({errorRate: 0.02, costUsd: 0.3, medianP95: 89});
  expect(median([400, 100, 300, 200])).toBe(250);
});

it("keeps unknown measurements and undefined rates null", () => {
  expect(metrics([], 1)).toMatchObject({ errorRate: null, costUsd: null, medianP95: null });
  expect(metrics([{...row, requests: 0, errors: 0}], 1).errorRate).toBeNull();
});

it("suppresses either partial window only for affected measures", () => {
  const partial = metrics([row, {...row, cost_usd: null}], 2);
  expect(change(full, partial, "costUsd")).toBeNull();
  expect(change(partial, full, "costUsd")).toBeNull();
  expect(change(full, partial, "errorRate", true)).toBe(0);
  expect(change(full, metrics([row], 2), "errorRate", true)).toBeNull();
  expect(change(full, metrics([{...row, cost_usd: 0}], 1), "costUsd")).toBeNull();
});
