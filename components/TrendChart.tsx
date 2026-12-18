import { useId, useState } from "react";
import { shift } from "../lib/dates";
import type { Series } from "../lib/series";
import type { Usage } from "../lib/usage";
import { Icon, count, dateLabel, percent } from "./ui";

type Value = number | null;

// Split the line and fill at every missing day, including consecutive gaps.
function Line({ values, max }: { values: Value[]; max: number }) {
  const id = useId();
  const runs: number[][] = [];
  values.forEach((v, i) => {
    if (v === null) return;
    if (i === 0 || values[i - 1] === null) runs.push([]);
    runs[runs.length - 1].push(i);
  });
  const x = (i: number) => position(i, values.length) * 10;
  const y = (i: number) => 100 * (max - Number(values[i])) / max;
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
  if (valid.length < 2) return null;
  return <div className="spark"><Line values={values} max={Math.max(...valid) * 1.08 || 1} /></div>;
}

type Props = {
  data: Usage;
  series: Series;
  selected: string;
  setSelected: (name: string) => void;
  latency: boolean;
  setLatency: (latency: boolean) => void;
};

export function TrendChart({ data, series, selected, setSelected, latency, setLatency }: Props) {
  const { days, services } = series;
  const { service: name, health } = data.byService.find(s => s.service === selected) ??
    data.byService.find(s => s.missing < days.length) ?? data.byService[0];
  const { rates, p95 } = services.get(name)!;
  const to = data.meta.to;
  const single = days.length === 1;
  const comparison = latency ? health.p95 : health.rate;
  const baseline = comparison ? comparison.baseline * (latency ? 1 : 100) : null;
  const values = latency ? p95 : rates.map(r => r === null ? null : r * 100);
  const format = (v: Value, exact = false) => v === null ? "No data" :
    latency ? count(v) + " ms" : v.toFixed(exact ? 3 : 2) + "%";
  return <section className="panel trends" aria-label="Service trends">
    <div className="chart-head">
      <div className="inline"><h2>{single ? "Daily snapshot" : "Performance trend"}</h2>
        {!data.meta.service && <label className="select chart-select"><i />
          <select aria-label="Chart service" value={name} onChange={e => setSelected(e.target.value)}>
            {data.byService.map(s => <option key={s.service}>{s.service}</option>)}
          </select><Icon name="down" size={14} />
        </label>}
        {!single && <strong className="latest">{dateLabel(to)} · {format(values[values.length - 1])}</strong>}
      </div>
      {!single && <div className="segment">
        <button aria-pressed={!latency} onClick={() => setLatency(false)}>Error rate (%)</button>
        <button aria-pressed={latency} onClick={() => setLatency(true)}>P95 latency (ms)</button>
      </div>}
    </div>
    {single ? <div className="snapshot">
      <span>{dateLabel(to, true)}</span>
      <span>Error rate <strong>{rates[0] === null ? "No data" : percent(rates[0])}</strong></span>
      <span>P95 latency <strong>{p95[0] === null ? "No data" : count(p95[0]) + " ms"}</strong></span>
    </div> : <>
      {baseline !== null && <small className="reference">Alert baseline · {dateLabel(shift(to, -9))} – {dateLabel(shift(to, -3))} · {format(baseline)}</small>}
      <Plot key={[name, latency, days[0], to].join("-")} days={days} values={values}
        latency={latency} baseline={baseline} format={format} />
    </>}
  </section>;
}

type PlotProps = {
  days: string[];
  values: Value[];
  baseline: Value;
  latency: boolean;
  format: (value: Value, exact?: boolean) => string;
};

function Plot({ days, values, baseline, latency, format }: PlotProps) {
  const [active, setActive] = useState<number | null>(null);
  const last = days.length - 1;
  const index = active ?? last;
  const left = position(index, days.length);
  const peak = Math.max(baseline ?? 0, ...values.map(v => v ?? 0));
  const unit = latency ? " ms" : "%";
  const rawStep = (peak || 1) / 4;
  const factor = 10 ** Math.floor(Math.log10(rawStep));
  const step = ([1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(v => v * factor >= rawStep) ?? 10) * factor;
  const max = 4 * step;
  const stride = Math.ceil(last / 6);
  const clamp = (i: number) => Math.max(0, Math.min(last, i));
  const pointAt = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setActive(clamp(Math.round((e.clientX - rect.left) / rect.width * last)));
  };
  return <>
    <div className="plot" role="slider" tabIndex={0} aria-label={latency ? "Daily P95 latency" : "Daily error rate"}
      aria-valuemin={1} aria-valuemax={days.length} aria-valuenow={index + 1}
      aria-valuetext={dateLabel(days[index], true) + ", " + format(values[index], true)}
      onPointerMove={pointAt} onPointerDown={pointAt}
      onPointerLeave={e => { if (e.pointerType === "mouse") setActive(null); }}
      onFocus={() => setActive(i => i ?? last)} onBlur={() => setActive(null)}
      onKeyDown={e => {
        const keys: Record<string, number> = { ArrowLeft: index - 1, ArrowDown: index - 1,
          ArrowRight: index + 1, ArrowUp: index + 1, Home: 0, End: last };
        if (e.key === "Escape") setActive(null);
        if (Object.hasOwn(keys, e.key)) {
          e.preventDefault();
          setActive(clamp(keys[e.key]));
        }
      }}>
      {[0,1,2,3,4].map(n => <div className="gridline" key={n} style={{ bottom: n * 25 + "%" }}>
        <span>{Number((n * step).toFixed(4))}{unit}</span>
      </div>)}
      <Line values={values} max={max} />
      {baseline !== null && <div className="baseline" style={{bottom: baseline / max * 100 + "%"}} />}
      {days.map((date, i) => {
        const x = position(i, days.length) + "%";
        const value = values[i];
        const label = !i || i === days.length - 1 || (i % stride === 0 && days.length - 1 - i >= stride / 2);
        return <div key={date}>
          <span className={"point" + (value == null ? " gap" : "") + (i === active || i === last ? " active" : "")}
            style={{ left: x, bottom: value == null ? "50%" : value / max * 100 + "%" }} />
          {label && <span style={{ left: x }} className={"tick" + (i && i < days.length - 1 && (i / stride) % 2 ? " minor" : "")}>{dateLabel(date)}</span>}
        </div>;
      })}
      {active !== null && <div className="crosshair" style={{ left: left + "%" }}>
        <div className={"tip" + (left > 55 ? " before" : "")}>{dateLabel(days[active], true)}
          <strong>{format(values[active], true)}</strong>
        </div>
      </div>}
    </div>
    {values.includes(null) && <small className="note">× Missing observations are shown as gaps</small>}
  </>;
}
