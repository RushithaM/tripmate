import type { TripDetail, TripInput } from "@tripmate/shared";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app";
import { devAuth } from "../src/auth";
import { loadConfig } from "../src/config";
import { connectLocal } from "../src/db/client";

let app: Awaited<ReturnType<typeof buildApp>>;
let close: () => Promise<void>;
let asha: string;
let ravi: string;

const goa: TripInput = {
  place: "Goa",
  startDate: "2027-01-23",
  endDate: "2027-01-26",
  cover: "beach",
};

beforeAll(async () => {
  const local = await connectLocal();
  const auth = devAuth();
  app = await buildApp({ db: local.db, auth });
  close = local.close;
  asha = await auth.devLogin!("Asha");
  ravi = await auth.devLogin!("Ravi");
});
afterAll(async () => {
  await app.close();
  await close();
});

function call(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", url: string, token?: string, body?: object) {
  return app.inject({
    method,
    url,
    headers: token ? { authorization: `Bearer ${token}` } : {},
    ...(body ? { payload: body } : {}),
  });
}
const newTrip = async (token = asha, input: TripInput = goa) =>
  (await call("POST", "/trips", token, input)).json().id as string;

describe("login", () => {
  it("refuses requests without a valid login", async () => {
    expect((await call("GET", "/trips")).statusCode).toBe(401);
    expect((await call("GET", "/trips", "made-up")).statusCode).toBe(401);
    const other = await devAuth().devLogin!("Asha"); // signed with a different key
    expect((await call("GET", "/trips", other)).statusCode).toBe(401);
  });

  it("won't start in production with the test login or local database", () => {
    expect(() => loadConfig({ NODE_ENV: "production" })).toThrow();
    expect(() => loadConfig({ NODE_ENV: "production", DATABASE_URL: "postgres://x" })).toThrow();
    expect(() => loadConfig({ RENDER: "true" })).toThrow();
  });
});

describe("trips", () => {
  it("creates a trip and reads it back", async () => {
    const created = await call("POST", "/trips", asha, goa);
    expect(created.statusCode).toBe(201);
    const read = await call("GET", `/trips/${created.json().id}`, asha);
    expect(read.json()).toMatchObject({ ...goa, stops: [] });
  });

  it("allows an idea without dates and lists it after dated trips", async () => {
    const token = (await call("POST", "/dev/login", undefined, { name: "Lister" })).json().token;
    await newTrip(token, { ...goa, place: "Meghalaya", startDate: null, endDate: null });
    await newTrip(token, { ...goa, place: "Ladakh", startDate: "2027-06-12", endDate: "2027-06-19" });
    await newTrip(token);
    const places = (await call("GET", "/trips", token)).json().map((t: { place: string }) => t.place);
    expect(places).toEqual(["Goa", "Ladakh", "Meghalaya"]);
  });

  it.each([
    [{ ...goa, place: "  " }, "Enter a place"],
    [{ ...goa, endDate: null }, "Add both dates, or leave both empty"],
    [{ ...goa, endDate: "2027-01-20" }, "The trip can't end before it starts"],
    [{ ...goa, endDate: "2027-12-20" }, "A trip can be up to 60 days"],
  ])("explains what is wrong with bad input", async (input, message) => {
    const res = await call("POST", "/trips", asha, input);
    expect(res.statusCode).toBe(400);
    expect(res.json().message).toBe(message);
  });
});

describe("privacy", () => {
  it("hides one person's trip from another, for every action", async () => {
    const id = await newTrip();
    const stopId = (
      await call("POST", `/trips/${id}/stops`, asha, { name: "Fort", day: 1, time: null })
    ).json().id;
    const attempts = await Promise.all([
      call("GET", `/trips/${id}`, ravi),
      call("PUT", `/trips/${id}`, ravi, goa),
      call("DELETE", `/trips/${id}`, ravi),
      call("POST", `/trips/${id}/stops`, ravi, { name: "Mine", day: 1, time: null }),
      call("PATCH", `/trips/${id}/stops/${stopId}`, ravi, { visited: true }),
      call("DELETE", `/trips/${id}/stops/${stopId}`, ravi),
    ]);
    expect(attempts.map((r) => r.statusCode)).toEqual([404, 404, 404, 404, 404, 404]);
    const mine = (await call("GET", `/trips/${id}`, asha)).json() as TripDetail;
    expect(mine.stops).toMatchObject([{ name: "Fort", visited: false }]);
  });

  it("can't reach a place through a different trip you own", async () => {
    const [a, b] = [await newTrip(asha), await newTrip(ravi)];
    const stopId = (
      await call("POST", `/trips/${a}/stops`, asha, { name: "Fort", day: 1, time: null })
    ).json().id;
    expect((await call("DELETE", `/trips/${b}/stops/${stopId}`, ravi)).statusCode).toBe(404);
  });
});

describe("daily plan", () => {
  it("sorts by day and time, and marks places visited", async () => {
    const id = await newTrip();
    const add = (name: string, day: number, time: string | null) =>
      call("POST", `/trips/${id}/stops`, asha, { name, day, time });
    await add("Old Goa", 2, "10:00");
    await add("Any time", 1, null);
    await add("Lunch", 1, "13:00");
    const fort = (await add("Fort", 1, "09:30")).json().id;

    const res = await call("PATCH", `/trips/${id}/stops/${fort}`, asha, { visited: true });
    expect(res.json().visited).toBe(true);
    const { stops } = (await call("GET", `/trips/${id}`, asha)).json() as TripDetail;
    expect(stops.map((s) => s.name)).toEqual(["Fort", "Lunch", "Any time", "Old Goa"]);
  });

  it("only accepts days inside the trip", async () => {
    const id = await newTrip();
    const res = await call("POST", `/trips/${id}/stops`, asha, { name: "Late", day: 5, time: null });
    expect(res.statusCode).toBe(400);
    const idea = await newTrip(asha, { ...goa, startDate: null, endDate: null });
    const early = await call("POST", `/trips/${idea}/stops`, asha, { name: "X", day: 1, time: null });
    expect(early.json().message).toBe("Add trip dates first");
  });

  it("won't shorten a trip if that would lose places", async () => {
    const id = await newTrip();
    await call("POST", `/trips/${id}/stops`, asha, { name: "Market", day: 4, time: null });
    const short = { ...goa, endDate: "2027-01-24" };
    const res = await call("PUT", `/trips/${id}`, asha, short);
    expect(res.statusCode).toBe(409);
    expect(res.json().message).toContain("day 4");
  });
});
