import { useRef, useState } from "react";
import { shift } from "../lib/dates";
import type { Filters as Query } from "../lib/types";
import type { Usage } from "../lib/usage";
import { dateLabel, Icon } from "./ui";

type Props = { value: Query; meta: Usage["meta"]; update: (value: Query) => void };

export function Filters({ value, meta, update }: Props) {
  const [draft, setDraft] = useState({from: value.from, to: value.to});
  const dialog = useRef<HTMLDialogElement>(null);
  const { availableFrom, availableTo } = meta;
  const apply = (from: string, to: string) => {
    update({ ...value, from, to });
    dialog.current?.close();
  };
  return <div className="filters">
    <label className="search" data-active={!!value.q}><Icon name="search" size={18} />
      <input type="search" aria-label="Search services" placeholder="Search services" value={value.q}
        onChange={e => update({ ...value, q: e.target.value })} />
    </label>
    <label className="select" data-active={!!value.service}><Icon name="grid" />
      <select aria-label="Filter by service" value={value.service}
        onChange={e => update({ ...value, service: e.target.value, q: "" })}>
        <option value="">All services</option>
        {meta.services.map(name => <option key={name}>{name}</option>)}
      </select><Icon name="down" />
    </label>
    <button className="outline dates" data-active={value.from !== meta.from || value.to !== meta.to} onClick={() => {
      setDraft({from: value.from, to: value.to});
      dialog.current?.showModal();
    }}><Icon name="calendar" />
      {value.from !== value.to && dateLabel(value.from) + " – "}{dateLabel(value.to, true)}
      <Icon name="down" /></button>
    <dialog ref={dialog} aria-label="Choose date range" onClick={e => {
      if (e.target === e.currentTarget) dialog.current?.close();
    }}>
      <form onSubmit={e => { e.preventDefault(); apply(draft.from, draft.to); }}>
        <div className="inline"><h2>Date range</h2>
          <button type="button" aria-label="Close" onClick={() => dialog.current?.close()}><Icon name="close" size={20} /></button></div>
        <div className="presets">{[1, 7, 14, 30].map(days =>
          <button type="button" className="outline" key={days}
            aria-pressed={value.from === shift(availableTo, 1 - days) && value.to === availableTo}
            onClick={() => apply(shift(availableTo, 1 - days), availableTo)}>
            {days === 1 ? "Latest day" : days + " days"}
          </button>)}
        </div>
        <div className="inline">{(["from", "to"] as const).map(key =>
          <label key={key}>{key}<input type="date" value={draft[key]} required min={availableFrom} max={availableTo}
            onChange={e => setDraft({ ...draft, [key]: e.target.value })} /></label>)}</div>
        {draft.from > draft.to && <p role="alert">End date must be on or after start date.</p>}
        <button className="primary" disabled={!draft.from || !draft.to || draft.from > draft.to}>Apply dates</button>
      </form>
    </dialog>
  </div>;
}
