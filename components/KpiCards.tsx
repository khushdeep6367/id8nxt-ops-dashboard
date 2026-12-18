import { useId, useState } from "react";
import { shift } from "../lib/dates";
import type { Series } from "../lib/series";
import type { Usage } from "../lib/usage";
import { Spark } from "./TrendChart";
import { Icon, percent, usd, dateLabel } from "./ui";

function Coverage({ label, detail }: { label: string; detail: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return <div className="coverage" onMouseLeave={() => setOpen(false)}>
    <button aria-describedby={id} onMouseEnter={() => setOpen(true)} onFocus={() => setOpen(true)}
      onClick={() => setOpen(true)} onBlur={() => setOpen(false)}
      onKeyDown={event => { if (event.key === "Escape") setOpen(false); }}>
      <Icon name="info" size={14} />{label}
    </button>
    <span role="tooltip" id={id} hidden={!open}>{detail}</span>
  </div>;
}

function Comparison({ data, spend = false }: { data: Usage; spend?: boolean }) {
  const { summary, baseline, meta, quality, byService } = data;
  const delta = spend ? summary.costChangePct : summary.errorRateChangePp;
  function coverage(m: typeof baseline | typeof summary, prior: boolean) {
    const label = [
      m.missing && m.missing + " missing service-day" + (m.missing === 1 ? "" : "s"),
      spend && m.invalidCosts && m.invalidCosts + " invalid cost" + (m.invalidCosts === 1 ? "" : "s") + " excluded",
      !spend && m.zeroTraffic && "No traffic on " + m.zeroTraffic + " service-days",
    ].filter(Boolean).join(", ");
    if (!label) return null;
    if (prior && !baseline.available) return <small>No prior data</small>;
    const from = prior ? meta.baselineFrom : meta.from;
    const to = prior ? shift(meta.from, -1) : meta.to;
    const reasons = quality.issues.filter(i => i.date >= from && i.date <= to &&
      byService.some(s => s.service === i.service) &&
      (i.record === null || (spend && i.action === "Excluded cost only")))
      .map(i => i.service + " on " + dateLabel(i.date));
    if (from < meta.availableFrom) reasons.push("History starts " + dateLabel(meta.availableFrom));
    const detail = dateLabel(from) + " – " + dateLabel(to) + " · " + label +
      (reasons.length ? " (" + reasons.join(", ") + ")" : "") + ". Comparison unavailable.";
    const short = prior && m.missing === 1 && !(spend && m.invalidCosts) && !m.zeroTraffic;
    return <Coverage label={short ? "Partial baseline · 1 gap" : (prior ? "Partial baseline · " : "") + label} detail={detail} />;
  }
  const current = coverage(summary, false);
  const previous = coverage(baseline, true);
  if (current || previous) return <div className="notices">{current}{previous}</div>;
  return <small>{delta === null ? "No comparison available" :
    (delta > 0 ? "+" : "") + delta.toFixed(2) + (spend ? "%" : " pp") + " vs prior period"}</small>;
}

export function KpiCards({ data, series }: { data: Usage; series: Series }) {
  const { summary, byService, meta } = data;
  const assessed = summary.assessedServices;
  const unknown = byService.length - assessed;
  const partial = byService.some(r => r.health.partial && r.health.severity !== "insufficient");
  return <div className="cards">
    <section className="panel kpi">
      <h2><span className="symbol"><Icon name="pulse" size={18} /></span>Error rate</h2>
      <div className="value"><span>{percent(summary.errorRate)}</span>
        <Spark values={series.rates} /></div>
      <Comparison data={data} />
    </section>
    <section className="panel kpi red">
      <h2><span className="symbol"><Icon name="layers" size={18} /></span>Degrading services</h2>
      <div className="value">
        {assessed ? <span>{summary.degradingServices}<em> / {assessed}</em></span> :
          <span className="unknown">Insufficient history</span>}
        {assessed > 0 && <div className="bars" aria-hidden="true">{byService.map(r =>
          <i key={r.service} className={r.health.severity} />)}</div>}
      </div>
      <small>{unknown ? assessed + " of " + byService.length + " assessed" + (assessed ? " · " + unknown + " unassessed" : "") :
        "As of " + dateLabel(meta.to) + (partial ? " · Partial history" : " · 3 days vs prior 7")}</small>
    </section>
    <section className="panel kpi green">
      <h2><span className="symbol"><Icon name="money" size={18} /></span>Total spend</h2>
      <div className="value"><span>{usd(summary.costUsd)}</span>
        <Spark values={series.costs} /></div>
      <Comparison data={data} spend />
    </section>
  </div>;
}
