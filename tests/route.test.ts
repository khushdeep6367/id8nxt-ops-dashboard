import { expect, it } from "vitest";
import { GET } from "../app/api/usage/route";

const request = (query = "") => GET(new Request("http://localhost/api/usage" + query));

it("returns cleaned JSON and exact issue records", async () => {
  const response = request();
  expect(response.status).toBe(200);
  const data = await response.json();
  expect(data.rows).toHaveLength(239);
  expect(data.quality.issues).toContainEqual(expect.objectContaining({
    date: "2026-10-19", service: "Payments-API", record: expect.objectContaining({requests: 588035}),
    action: expect.stringContaining("Quarantined")
  }));
});

it("combines inclusive dates, exact service and case-insensitive substring search", async () => {
  const res = request("?from=2026-10-29&to=2026-10-30&service=SEARCH&q=arc");
  expect(res.status).toBe(200);
  expect((await res.json()).rows).toMatchObject([
    {date: "2026-10-29", service: "search"}, {date: "2026-10-30", service: "search"}
  ]);
  expect((await request("?q=API").json()).byService).toHaveLength(2);
  expect((await request("?q=none&service=search").json()).rows).toEqual([]);
});

it("returns 200 for an empty range", async () => {
  const res = request("?from=2026-11-01&to=2026-11-02");
  expect(res.status).toBe(200);
  expect((await res.json()).rows).toEqual([]);
});

it.each(["?from=bad", "?to=2026-10-32", "?from=2026-02-29", "?to=", "?service=unknown",
  "?from=2026-10-10&to=2026-10-09"])("rejects %s", async query => {
  const res = request(query);
  expect(res.status).toBe(400);
  expect((await res.json()).error).toBeTruthy();
});
