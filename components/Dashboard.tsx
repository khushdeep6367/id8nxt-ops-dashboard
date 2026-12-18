"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { dailySeries } from "../lib/series";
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
  const series = useMemo(() => dailySeries(data), [data]);
  const [chartService, setChartService] = useState("");
  const [latency, setLatency] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const pending = useRef<AbortController | null>(null);
  const quality = useRef<HTMLDetailsElement>(null);
  useEffect(() => () => pending.current?.abort(), []);

  async function update(next: Query) {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    if (next.service !== filters.service || next.q !== filters.q) setChartService("");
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
  function reset() {
    setLatency(false);
    setChartService("");
    update(defaults);
  }
  function showQuality() {
    if (!quality.current) return;
    quality.current.open = true;
    quality.current.scrollIntoView({ block: "start" });
    quality.current.querySelector("summary")?.focus({preventScroll: true});
  }
  const filtered = filters.service || filters.q || filters.from !== defaults.from || filters.to !== defaults.to;
  const focused = data.meta.service && data.byService[0];
  const missing = data.byService.length > 0 && !data.rows.length;
  const quarantined = data.quality.issues.some(issue => issue.date === data.meta.to && issue.action.startsWith("Quarantined"));
  return <>
    <header><div className="wrap">
      <div className="brand">
        <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
          <rect width="32" height="32" rx="9" fill="currentColor"/>
          <path d="M6 21 11 11l5 10 5-10 5 10" stroke="white" fill="none" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
        </svg>id8nxt<span>Operations</span>
      </div>
      <div className="tools"><span className="updated">Data through {dateLabel(data.meta.availableTo, true)}</span>
        <button onClick={showQuality}><Icon name="database" />Data quality<span className="count">{data.quality.issues.length}</span></button>
      </div>
    </div></header>
    <main className="wrap">
      <div className="toolbar">
        <div>
          <div className="inline">
            <h1>{focused ? focused.service : "Service overview"}</h1>
            {focused && <button className="reset" onClick={() => focus("")}>← All services</button>}
            {(filtered || latency || chartService) && <button className="reset" onClick={reset}>Reset</button>}
          </div>
          {focused && <small>{focused.region} · {data.meta.from !== data.meta.to && dateLabel(data.meta.from) + " – "}{dateLabel(data.meta.to, true)}</small>}
        </div>
        <Filters value={filters} meta={initial.meta} update={update} />
      </div>
      <div className="results" aria-busy={busy}>
        {failure ? <div className="panel empty" role="alert">{failure}
          <button className="outline" onClick={() => update(filters)}>Retry</button></div> :
        missing ? <div className="panel empty" role="status">
          <h2>No observation for {data.byService.map(r => r.service).join(", ")} on {dateLabel(data.meta.to, true)}</h2>
          <p>{quarantined ? "A conflicting record was quarantined that day. Its service could not be verified." :
            "There is no recorded usage for this selection."}</p>
          <button className="outline" onClick={showQuality}>View data quality details</button>
        </div> :
        !data.rows.length ? <div className="panel empty" role="status"><h2>No matching services</h2>
          <button className="outline" onClick={reset}>Reset filters</button></div> :
        <>
          <Alerts data={data} focus={focus} />
          <KpiCards data={data} series={series} />
          <TrendChart data={data} series={series} selected={chartService} setSelected={setChartService}
            latency={latency} setLatency={setLatency} />
          <ServiceTable data={data} series={series} focus={focus} />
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
