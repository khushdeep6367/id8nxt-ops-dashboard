import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import Dashboard from "../components/Dashboard";
import { defaultUsage, getUsage, type Usage } from "../lib/usage";

const render = (initial: Usage) => renderToStaticMarkup(<Dashboard initial={initial} />);

it("shows impact and coverage on first paint with a single chart keyboard stop", () => {
  const html = render(defaultUsage());
  expect(html).toContain("76.9%");
  expect(html).toContain("9,911 errors");
  expect(html).toContain("web-gateway on Oct 19");
  expect(html.match(/role="slider"/g)).toHaveLength(1);
  expect(html).toContain("Oct 30 · 3.59%");
});

it("does not present unevaluable services as healthy", () => {
  const html = render(getUsage({to: "2026-10-07"}));
  expect(html).toContain("Insufficient history");
  expect(html).toContain("0 of 8 assessed");
  expect(html).not.toContain("Alert baseline");
});

it("distinguishes a known gap from an unsuccessful search", () => {
  const range = { from: "2026-10-19", to: "2026-10-19" };
  const missing = render(getUsage({...range, service: "web-gateway"}));
  expect(missing).toContain("No observation for web-gateway");
  expect(missing).toContain("View data quality details");
  expect(render(getUsage({...range, q: "unrelated"}))).toContain("No matching services");
});

it("shows a one-day snapshot instead of an empty trend line", () => {
  const html = render(getUsage({ from: "2026-10-05", to: "2026-10-05", service: "media-resize" }));
  expect(html).toContain("Daily snapshot");
  expect(html).toContain("No data");
  expect(html).not.toContain('role="slider"');
});
