import type { Usage } from "../lib/usage";
import { Icon } from "./ui";

export function Alerts({ data, focus }: { data: Usage; focus: (name: string) => void }) {
  return data.alerts.map(alert => {
    const increase = (value: number | null) => value === null ? " increased" : " up " + value.toFixed(1) + "%";
    const reasons = [
      alert.errors && "Error rate" + increase(alert.errorRateChangePct),
      alert.latency && "P95 latency" + increase(alert.latencyChangePct),
      "Last 3 days vs prior 7",
      alert.partial && "Partial history",
    ].filter(Boolean);
    return <section className={"alert " + alert.severity} key={alert.service}>
      <span className="alert-icon"><Icon name="warning" size={22} /></span>
      <div>
        <h2>{alert.service} is degrading <span className="badge">{alert.severity}</span></h2>
        <p>{reasons.join(" · ")}</p>
      </div>
      {data.byService.length > 1 && <button className="outline" onClick={() => focus(alert.service)}>
        View service <Icon name="arrow" />
      </button>}
    </section>;
  });
}
