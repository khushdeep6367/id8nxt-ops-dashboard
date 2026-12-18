# id8nxt operations dashboard

A morning check for eight services across October 1–30, 2026. The dashboard opens on the last seven days of the supplied snapshot. On October 30, **search accounted for 9,911 of 12,884 errors (76.9%)**.

## Run locally

Use Node 24 and npm from the project root.

```sh
npm install && npm run dev
```

Open [localhost:3000](http://localhost:3000). Run `npm test` for the Vitest suite, `npm run build` for a type-checked production build and `npm start` to serve it. Vercel can import the project with its Next.js preset and default root directory. No environment variables or database are needed.

## The ten-minute check

1. Read the highest-priority alert. Its impact uses the selected end date and all services, even when filtered. An incomplete fleet or zero total errors hides the share.
2. Select **Investigate search** to focus on the service. Switch between error rate and P95, then hover, tap or use the arrow keys to inspect individual days. The dashed line shows the alert baseline when coverage is complete.
3. Use **All services** to keep the dates, or **Reset** to restore the original view. Review status and error rate first in the table. Focus or hover a coverage note for details, then open **Data quality** to see the source issues.

![Default dashboard with the search alert, fleet KPIs, daily error rate and service health](dashboard.jpg)

## Data and API

Next.js pre-renders the first page directly from the bundled JSON. Replace the snapshot and rebuild to refresh it. The page and API use the same cleaning and metrics functions. Subsequent filter requests cancel superseded requests. Chart controls act locally.

`GET /api/usage?service=search&q=arc&from=2026-10-24&to=2026-10-30`

- Parameters are optional. The endpoint defaults to the full dataset. Service matches exactly after trimming and case normalization. The case-insensitive substring query narrows that selection.
- ISO dates are inclusive. Invalid dates, reversed ranges and unknown services return 400. An empty range or unmatched search returns 200 with empty rows.
- The response contains metadata, totals, prior-period coverage, per-service metrics, alerts, cleaned rows and dataset-wide quality issues. Error rates and impact shares are fractions. Changes use percentage points (Pp) or relative percentages (Pct).

## Cleaning decisions

The snapshot contains one region per service. The cleaner expects one observation per service per calendar day and sorts by date before analysis. It retains 239 of 241 rows.

| Observation | Handling |
| --- | --- |
| Exact payments-api duplicate on Oct 12 | Count it once. |
| Payments-API conflicts with payments-api on Oct 19 | Keep the unique canonical spelling. Quarantine the conflicting row without guessing its identity. |
| Missing web-gateway on Oct 19 | Leave a gap. The same rule applies to missing calendar days. |
| Missing P95 on Oct 5 and Oct 15 | Exclude only latency. |
| Negative search cost on Oct 9 | Exclude only that cost. A credit cannot be confirmed. |

Error rate is total errors divided by total requests. Spend is summed in cents. The table reports the median of observed daily P95s because daily percentiles cannot establish a pooled percentile. KPI comparisons use the prior equal-length period. Any missing observation in either period suppresses the affected change.

## Alert logic

For each service, compare the last three days ending on the selected end date with the preceding seven, even when the visible range is shorter. Three days smooth out isolated spikes. Seven days include a full weekly traffic cycle. Comparing a service with its own history accommodates different normal latencies.

- Error rate must rise by at least 50% and 0.2 percentage points. The absolute floor limits noise on low-error services.
- Median daily P95 must rise by at least 50%. One trigger gives a warning and both give critical status.
- Each metric requires three recent and at least five prior observations. Partial history can trigger a warning, but incomplete comparisons have no numeric delta. Without a trigger, unevaluable services are excluded from the assessed denominator. A zero baseline never produces a relative percentage.

These thresholds are heuristics. A rolling baseline may gradually adapt to an ongoing incident. The tests check every end date in the supplied data, including the search warning on Oct 22 and critical status from Oct 23 onward.
