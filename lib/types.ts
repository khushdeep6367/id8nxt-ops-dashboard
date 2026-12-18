export type UsageRow = {
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  p95_ms: number | null;
  cost_usd: number | null;
};

export type Issue = {
  date: string;
  service: string;
  issue: string;
  action: string;
  record: UsageRow | null;
};

export type Filters = { service: string; q: string; from: string; to: string };
