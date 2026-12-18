# id8nxt operations dashboard

Use Node 24 and npm. From the repository root, run

```sh
npm install && npm run dev
```

Open http://localhost:3000. Run `npm test` for the Vitest suite and `npm run build` for a type-checked production build. Use `npm start` to serve that build. Vercel can import the project with its Next.js preset and the default root directory. No environment variables or database are needed.

## Data and API

The home page is pre-rendered on the server from the bundled JSON with the latest seven calendar days selected. Replace the file and rebuild to update the snapshot. The browser requests JSON only when filters change. Each new request cancels the previous one.

`GET /api/usage?service=search&q=arc&from=2026-10-24&to=2026-10-30`

- All four parameters are optional. The endpoint defaults to the full dataset. Service names are exact after trimming and lowercasing. The case-insensitive substring query narrows the selected service set.
- Both ISO dates are inclusive. Invalid dates, reversed ranges and unknown service names return 400. A valid range or search with no matches returns 200 with empty rows.
- The response includes metadata, current totals, previous-window coverage, service summaries, alerts, cleaned rows and dataset-wide quality issues. Error rates are fractions. Changes use percentage points (Pp) or relative percentages (Pct).
- The chart's service picker changes only the displayed series. The main filters scope the dashboard. Select a table service or use View service to focus the page.

## Interpretation

The input has one region per service and one expected record per service per calendar day. The cleaner drops exact duplicates, normalizes names and sorts by date. For conflicting records it keeps a unique canonical spelling if one exists and quarantines the others. The October 19 Payments-API record stays quarantined. Its identity cannot be verified. The missing web-gateway day remains a gap. Null latency and negative cost affect only those metrics. Each quality issue includes the original record when present.

Error rate is total errors divided by total requests. Spend is summed in cents. The table shows the median of a service's observed daily P95s. Daily percentiles cannot establish a pooled percentile. The line chart shows individual days, with gaps for missing values. Comparisons use the prior equal-length period. Incomplete coverage in either window suppresses the affected change.

Status is evaluated as of the selected end date, even for a single-day filter. The detector compares the latest three calendar days against the previous seven for each service. It requires all three recent and at least five baseline observations per metric. Error rate must rise by at least 50% and 0.2 percentage points. Median daily P95 must rise by at least 50%. One trigger gives a warning, both give critical. These are heuristics, not contractual service targets. Partial history is labeled and incomplete comparisons have no numeric delta. A rolling baseline can adapt to a prolonged incident.
