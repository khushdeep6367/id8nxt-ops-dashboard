"use client";

import { useEffect, useRef, useState } from "react";
import type { Filters as Query } from "../lib/types";
import type { Usage } from "../lib/usage";
import { Alerts } from "./Alerts";
import { Filters } from "./Filters";
import { KpiCards } from "./KpiCards";
import { ServiceTable } from "./ServiceTable";
import { TrendChart } from "./TrendChart";
import { dateLabel, Icon } from "./ui";

export default function Dashboard({ initial }: { initial: Usage }) {
  const defaults = { service: "", q: "", from: initial.meta.from, to: initial.meta.to };
  const [filters, setFilters] = useState<Query>(defaults);
  const [data, setData] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const pending = useRef<AbortController | null>(null);
  const quality = useRef<HTMLDetailsElement>(null);
  useEffect(() => () => pending.current?.abort(), []);

  async function update(next: Query) {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setFilters(next);
    setFailure("");
    setBusy(true);
    try {
      const response = await fetch("/api/usage?" + new URLSearchParams(next), { signal: controller.signal });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load usage.");
      if (!controller.signal.aborted) setData(result);
    } catch (error) {
      if (!controller.signal.aborted) setFailure(error instanceof Error ? error.message : "Could not load usage.");
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const focus = (service: string) => {
    update({ ...filters, service, q: "" });
    window.scrollTo({ top: 0 });
  };
  const reset = () => update(defaults);
  const filtered = !!(filters.service || filters.q || filters.from !== defaults.from || filters.to !== defaults.to);
  return <>
    <header><div className="wrap">
      <div className="brand">
        <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
          <rect width="32" height="32" rx="9" fill="currentColor"/>
          <path d="M6 21 11 11l5 10 5-10 5 10" stroke="white" fill="none" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
        </svg>id8nxt<span>Operations</span>
      </div>
      <div className="tools"><span className="updated">Data through {dateLabel(data.meta.availableTo, true)}</span>
        <button onClick={() => {
          if (quality.current) {
            quality.current.open = true;
            quality.current.scrollIntoView({ block: "start" });
            quality.current.querySelector("summary")?.focus({preventScroll: true});
          }
        }}><Icon name="database" />Data quality<span className="count">{data.quality.issues.length}</span></button>
      </div>
    </div></header>
    <main className="wrap">
      <div className="toolbar">
        <div className="inline"><h1>Service overview</h1>
          {filtered && <button className="reset" onClick={reset}>Reset</button>}</div>
        <Filters value={filters} meta={initial.meta} update={update} />
      </div>
      <div className="results" aria-busy={busy}>
        {failure ? <div className="panel empty" role="alert">{failure}
          <button className="outline" onClick={() => update(filters)}>Retry</button></div> :
        !data.rows.length ? <div className="panel empty"><h2>No matching usage</h2>
          <button className="outline" onClick={reset}>Reset filters</button></div> :
        <>
          <Alerts data={data} focus={focus} />
          <KpiCards data={data} />
          <TrendChart data={data} />
          <ServiceTable data={data} focus={focus} />
        </>}
      </div>
      <details className="panel quality" ref={quality}>
        <summary><Icon name="database" size={18} />Data quality <span className="count">{data.quality.issues.length}</span>
          <Icon name="down" /></summary>
        <p>All dates and services. Missing observations are excluded from the affected metrics.</p>
        <div className="scroll"><table><thead><tr><th>Date</th><th>Service</th><th>Issue</th><th>Action taken</th></tr></thead>
          <tbody>{data.quality.issues.map((issue, i) => <tr key={i}><td>{issue.date}</td>
            <td>{issue.service}</td><td>{issue.issue}</td><td>{issue.action}</td></tr>)}</tbody>
        </table></div>
      </details>
    </main>
  </>;
}
