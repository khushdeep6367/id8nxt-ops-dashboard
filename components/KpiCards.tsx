import { lengthInDays, shift } from "../lib/dates";
import { metrics } from "../lib/metrics";
import type { Usage } from "../lib/usage";
import { Spark } from "./TrendChart";
import { Icon, percent, usd, dateLabel } from "./ui";

function Comparison({ data, spend = false }: { data: Usage; spend?: boolean }) {
  const { summary, baseline } = data;
  const delta = spend ? summary.costChangePct : summary.errorRateChangePp;
  const coverage = (m: typeof baseline | typeof summary) => [
    m.missing && m.missing + " missing service-day" + (m.missing === 1 ? "" : "s"),
    spend && m.invalidCosts && m.invalidCosts + " invalid cost" + (m.invalidCosts === 1 ? "" : "s") + " excluded",
    !spend && m.zeroTraffic && "No traffic on " + m.zeroTraffic + " service-days",
  ].filter(Boolean).join(", ");
  const current = coverage(summary);
  const previous = coverage(baseline);
  if (current || previous) return <div className="coverage">
    {current && <span><Icon name="info" size={14} />{current}</span>}
    {previous && <span><Icon name="info" size={14} />
      {baseline.available ? "Partial baseline · " + previous : "No prior data"}</span>}
  </div>;
  return <small>{delta === null ? "No comparison available" :
    (delta > 0 ? "+" : "") + delta.toFixed(2) + (spend ? "%" : " pp") + " vs prior period"}</small>;
}

export function KpiCards({ data }: { data: Usage }) {
  const { summary, byService, meta } = data;
  const daily = Array.from({ length: lengthInDays(meta.from, meta.to) }, (_, i) => {
    const day = shift(meta.from, i);
    return metrics(data.rows.filter(r => r.date === day), byService.length);
  });
  const partial = byService.filter(r => r.health.partial).length;
  return <div className="cards">
    <section className="panel kpi">
      <h2><span className="symbol"><Icon name="pulse" size={18} /></span>Error rate</h2>
      <div className="value">{percent(summary.errorRate)}
        <Spark values={daily.map(r => r.missing ? null : r.errorRate)} /></div>
      <Comparison data={data} />
    </section>
    <section className="panel kpi red">
      <h2><span className="symbol"><Icon name="layers" size={18} /></span>Degrading services</h2>
      <div className="value"><div>{summary.degradingServices}<em> / {byService.length}</em></div>
        <div className="bars" aria-hidden="true">{byService.map(r =>
          <i key={r.service} className={r.health.severity} />)}</div>
      </div>
      <small>{partial ? partial + " with incomplete history" : "As of " + dateLabel(meta.to) + " · 3 days vs prior 7"}</small>
    </section>
    <section className="panel kpi green">
      <h2><span className="symbol"><Icon name="money" size={18} /></span>Total spend</h2>
      <div className="value">{usd(summary.costUsd)}
        <Spark values={daily.map(r => r.missing || r.invalidCosts ? null : r.costUsd)} /></div>
      <Comparison data={data} spend />
    </section>
  </div>;
}
