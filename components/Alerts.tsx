import type { Usage } from "../lib/usage";
import { Icon, count, dateLabel, percent } from "./ui";

export function Alerts({ data, focus }: { data: Usage; focus: (name: string) => void }) {
  return data.alerts.map(alert => {
    const { rate, p95, impact, severity, service } = alert;
    const reasons = [
      alert.errors && (rate ? "Error rate " + percent(rate.baseline) + " → " + percent(rate.recent) : "Error rate increased"),
      alert.latency && (p95 ? "P95 " + count(p95.baseline) + " → " + count(p95.recent) + " ms" : "P95 increased"),
      "Last 3 days vs prior 7",
      alert.partial && "Partial history",
    ].filter(Boolean);
    return <section className={"alert " + severity} key={service}>
      <span className="alert-icon"><Icon name="warning" size={22} /></span>
      <div>
        <h2><span>{service[0].toUpperCase() + service.slice(1)} {severity === "critical" ? "needs immediate attention" : "is degrading"}</span>
          <span className="badge">{severity}</span>
        </h2>
        {impact && <p className="impact"><strong>{count(impact.errors)} errors</strong> on {dateLabel(data.meta.to)} · <strong>
          {(impact.share * 100).toFixed(1)}%</strong> of errors across all services</p>}
        <p>{reasons.join(" · ")}</p>
      </div>
      {!data.meta.service && <button className="outline" onClick={() => focus(service)}>
        Investigate {service} <Icon name="arrow" />
      </button>}
    </section>;
  });
}
