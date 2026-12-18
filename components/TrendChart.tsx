import { useId, useState } from "react";
import { lengthInDays, shift } from "../lib/dates";
import type { Usage } from "../lib/usage";
import { Icon, count, dateLabel } from "./ui";

type Value = number | null;

// Split the line and fill at every missing day, including consecutive gaps.
function Line({ values, max, min = 0 }: { values: Value[]; max: number; min?: number }) {
  const id = useId();
  const runs: number[][] = [];
  values.forEach((v, i) => {
    if (v === null) return;
    if (i === 0 || values[i - 1] === null) runs.push([]);
    runs[runs.length - 1].push(i);
  });
  const x = (i: number) => position(i, values.length) * 10;
  const y = (i: number) => 100 * (max - Number(values[i])) / (max - min || 1);
  return <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="currentColor" stopOpacity=".20" />
      <stop offset="100%" stopColor="currentColor" stopOpacity=".01" />
    </linearGradient></defs>
    {runs.map(run => {
      const start = run[0], end = run[run.length - 1];
      const path = "M" + run.map(i => x(i) + "," + y(i)).join(" L");
      return <g key={start}>
        <path d={path + " L" + x(end) + ",100 L" + x(start) + ",100 Z"} fill={"url(#" + id + ")"} />
        <path d={path} fill="none" stroke="currentColor" strokeWidth="2.5"
          vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
      </g>;
    })}
  </svg>;
}

function position(i: number, length: number) {
  return length === 1 ? 50 : 100 * i / (length - 1);
}

export function Spark({ values }: { values: Value[] }) {
  const valid = values.filter(v => v !== null);
  const min = Math.min(...valid), max = Math.max(...valid);
  if (valid.length < 2) return null;
  return <div className="spark"><Line values={values} min={min - (max - min || 1) * .25} max={max} /></div>;
}

export function TrendChart({ data }: { data: Usage }) {
  const [latency, setLatency] = useState(false);
  const [selected, setSelected] = useState("");
  const [hover, setHover] = useState<number | null>(null);
  const { from, to } = data.meta;
  const name = data.byService.find(s => s.service === selected)?.service ?? data.byService[0].service;
  const days = Array.from({ length: lengthInDays(from, to) }, (_, i) => shift(from, i));
  const values = days.map(day => {
    const row = data.rows.find(r => r.date === day && r.service === name);
    if (!row) return null;
    return latency ? row.p95_ms : row.requests ? row.errors * 100 / row.requests : null;
  });
  const peak = Math.max(0, ...values.map(v => v ?? 0));
  const unit = latency ? " ms" : "%";
  const rawStep = (peak || 1) / 4;
  const factor = 10 ** Math.floor(Math.log10(rawStep));
  const step = ([1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(v => v * factor >= rawStep) ?? 10) * factor;
  const max = 4 * step;
  const display = (i: number) => {
    const v = values[i];
    return v == null ? "No data" : (latency ? count(v) : v.toFixed(3)) + unit;
  };
  const active = hover !== null && hover < days.length ? hover : null;
  const left = active === null ? 0 : position(active, days.length);
  const gap = values.includes(null);

  return <section className="panel trends" aria-label="Service trends">
    <div className="chart-head">
      <div className="inline"><h2>Performance trend</h2>
        <label className="select chart-select"><i />
          <select aria-label="Chart service" value={name} onChange={e => setSelected(e.target.value)}>
            {data.byService.map(s => <option key={s.service}>{s.service}</option>)}
          </select><Icon name="down" size={14} />
        </label>
      </div>
      <div className="segment">
        <button aria-pressed={!latency} onClick={() => setLatency(false)}>Error rate (%)</button>
        <button aria-pressed={latency} onClick={() => setLatency(true)}>P95 latency (ms)</button>
      </div>
    </div>
    <div className="plot" onPointerLeave={() => setHover(null)}
      onPointerMove={e => {
        const rect = e.currentTarget.getBoundingClientRect();
        setHover(Math.round(Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) * (days.length - 1)));
      }}>
      {[0,1,2,3,4].map(n => <div className="gridline" key={n} style={{ bottom: n * 25 + "%" }}>
        <span>{Number((n * step).toFixed(4))}{unit}</span>
      </div>)}
      <Line values={values} max={max} />
      {days.map((date, i) => {
        const x = position(i, days.length) + "%";
        const value = values[i];
        const stride = Math.ceil((days.length - 1) / 6);
        const label = !i || i === days.length - 1 || (i % stride === 0 && days.length - 1 - i >= stride / 2);
        return <div key={date}>
          <button className={"point" + (value == null ? " gap" : "") + (i === active ? " active" : "")}
            style={{ left: x, bottom: value == null ? "50%" : value / max * 100 + "%" }}
            onFocus={() => setHover(i)} onBlur={() => setHover(null)} onClick={() => setHover(i)}
            aria-label={dateLabel(date, true) + ", " + display(i)} />
          {label && <span style={{ left: x }} className={"tick" + (i && i < days.length - 1 && (i / stride) % 2 ? " minor" : "")}>{dateLabel(date)}</span>}
        </div>;
      })}
      {active !== null && <div className="crosshair" style={{ left: left + "%" }}>
        <div className={"tip" + (left > 55 ? " before" : "")}>{dateLabel(days[active], true)}
          <strong>{display(active)}</strong>
        </div>
      </div>}
    </div>
    {gap && <small className="note">× Missing observations are shown as gaps</small>}
  </section>;
}
