import type { Series } from "../lib/series";
import type { Usage } from "../lib/usage";
import { count, percent, usd } from "./ui";
import { Spark } from "./TrendChart";

export function ServiceTable({ data, series, focus }: { data: Usage; series: Series; focus: (name: string) => void }) {
  const {days, services} = series;
  return <section className="panel services">
    <h2>Service health <span className="count">{data.byService.length}</span></h2>
    <div className="scroll">
      <table>
        <thead><tr><th>Service</th><th>Status</th><th>Error rate</th><th>Errors</th>
          <th>Requests</th><th>Median daily P95</th><th>Spend</th><th>Error rate trend</th></tr></thead>
        <tbody>{data.byService.map(r => {
          const rates = services.get(r.service)!.rates;
          const empty = r.missing === days.length;
          return <tr key={r.service}>
            <td><button onClick={() => focus(r.service)}>{r.service}</button><small>{r.region}</small>
              {!!r.missing && <small className="note">{r.missing} missing {r.missing === 1 ? "day" : "days"}</small>}</td>
            <td><span className={"status " + r.health.severity}>
              {r.health.severity === "insufficient" ? "Unassessed" : r.health.severity}</span>
              {r.health.severity === "insufficient" && <small className="note">Short history</small>}
              {r.health.partial && r.health.severity !== "insufficient" && <small className="note">Partial history</small>}</td>
            <td>{percent(r.errorRate)}{!!r.zeroTraffic && <small className="note">Zero traffic days excluded</small>}</td>
            <td>{empty ? "—" : count(r.errors)}</td>
            <td>{empty ? "—" : count(r.requests)}</td>
            <td>{r.medianP95 === null ? "—" : count(r.medianP95) + " ms"}
              {!!r.missingLatency && <small className="note">{r.missingLatency} missing P95</small>}</td>
            <td>{usd(r.costUsd)}{!!r.invalidCosts && <small className="note">{r.invalidCosts} invalid cost excluded</small>}</td>
            <td className={r.health.severity}>{days.length > 1 ? <Spark values={rates} /> : "—"}</td>
          </tr>;
        })}</tbody>
      </table>
    </div>
  </section>;
}
