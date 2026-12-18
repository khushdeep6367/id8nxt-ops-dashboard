const paths = {
  search: "M20.5 20.5 16 16 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0",
  calendar: "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM3 10h18M8 3v4m8-4v4",
  down: "m6 9 6 6 6-6",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  grid: "M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z",
  warning: "M10.3 4.4a2 2 0 0 1 3.4 0l8.1 13.7a2 2 0 0 1-1.7 3H3.9a2 2 0 0 1-1.7-3ZM12 10v4m0 3v.2",
  pulse: "M2 12h5l3-9 4 18 3-9h5",
  layers: "M2 7 12 2l10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5",
  money: "M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M15 8.4q-1-.9-3-.9c-4 0-4 4.5 0 4.5s4 4.5 0 4.5q-2 0-3.3-1M12 6v12",
  database: "M20 6c0 4.5-16 4.5-16 0s16-4.5 16 0ZM4 6v12c0 4.5 16 4.5 16 0V6M4 12c0 4.5 16 4.5 16 0",
  info: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.3",
  close: "M6 6l12 12M6 18 18 6",
};

export function Icon({ name, size = 16 }: { name: keyof typeof paths; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>;
}

export const count = (n: number) => n.toLocaleString("en-US");
export const usd = (n: number | null) => n == null ? "—" : n.toLocaleString("en-US", { style: "currency", currency: "USD" });
export const percent = (n: number | null) => n == null ? "—" : (100 * n).toFixed(2) + "%";
export const dateLabel = (iso: string, full = false) => new Date(iso).toLocaleDateString("en-US",
  { month: "short", day: "numeric", year: full ? "numeric" : undefined, timeZone: "UTC" });
