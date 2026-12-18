import { lengthInDays, shift } from "../lib/dates";
import type { Usage } from "../lib/usage";
import { count, percent, usd } from "./ui";
import { Spark } from "./TrendChart";

export function ServiceTable({ data, focus }: { data: Usage; focus: (name: string) => void }) {
  const days = Array.from({length: lengthInDays(data.meta.from, data.meta.to)}, (_, i) => shift(data.meta.from, i));
  return <section className="panel services">
    <h2>Service health <span className="count">{data.byService.length}</span></h2>
    <div className="scroll">
      <table>
        <thead><tr><th>Service</th><th>Status</th><th>Requests</th><th>Errors</th>
          <th>Error rate</th><th>Median daily P95</th><th>Spend</th><th>Error trend</th></tr></thead>
        <tbody>{data.byService.map(r => {
          const rates = days.map(day => {
            const row = data.rows.find(item => item.date === day && item.service === r.service);
            return row?.requests ? row.errors / row.requests : null;
          });
          const empty = r.missing === days.length;
          return <tr key={r.service}>
            <td><button onClick={() => focus(r.service)}>{r.service}</button><small>{r.region}</small>
              {!!r.missing && <small className="note">{r.missing} missing {r.missing === 1 ? "day" : "days"}</small>}</td>
            <td><span className={"status " + r.health.severity}>
              {r.health.severity === "insufficient" ? "Insufficient data" : r.health.severity}</span>
              {r.health.partial && r.health.severity !== "insufficient" && <small className="note">Partial history</small>}</td>
            <td>{empty ? "—" : count(r.requests)}</td>
            <td>{empty ? "—" : count(r.errors)}</td>
            <td>{percent(r.errorRate)}{!!r.zeroTraffic && <small className="note">Zero traffic days excluded</small>}</td>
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
