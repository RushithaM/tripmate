import type { People, TripDetail, TripInput } from "@tripmate/shared";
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

const aPhoto = {
  url: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Fort.jpg/960px-Fort.jpg",
  page: "https://commons.wikimedia.org/wiki/File:Fort.jpg",
  author: "A. Photographer",
  license: "CC BY-SA 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
};

describe("photos", () => {
  it("keeps a photo with its credit, and drops it when the place is renamed", async () => {
    const id = await newTrip();
    const fort = { name: "Fort Aguada", day: 1, time: null };
    const stopId = (await call("POST", `/trips/${id}/stops`, asha, fort)).json().id;
    const read = async () => (await call("GET", `/trips/${id}`, asha)).json() as TripDetail;
    expect((await read()).stops[0]).toMatchObject({ photo: null, photoChecked: false });

    await call("PUT", `/trips/${id}/photo`, asha, { name: "Goa", photo: aPhoto });
    await call("PUT", `/trips/${id}/stops/${stopId}/photo`, asha, { name: "Fort Aguada", photo: aPhoto });
    await call("PATCH", `/trips/${id}/stops/${stopId}`, asha, { ...fort, time: "10:00" });
    await call("PUT", `/trips/${id}`, asha, { ...goa, cover: "hills" });
    expect(await read()).toMatchObject({ photo: aPhoto, stops: [{ photo: aPhoto, photoChecked: true }] });

    await call("PATCH", `/trips/${id}/stops/${stopId}`, asha, { name: "Old Goa" });
    await call("PUT", `/trips/${id}`, asha, { ...goa, place: "Hampi" });
    // A slow answer for the old name must not land on the new place.
    await call("PUT", `/trips/${id}/stops/${stopId}/photo`, asha, { name: "Fort Aguada", photo: aPhoto });
    expect(await read()).toMatchObject({ photo: null, photoChecked: false, stops: [{ photo: null, photoChecked: false }] });
  });

  it("accepts both of Wikimedia's picture addresses", async () => {
    const id = await newTrip();
    const resized = { ...aPhoto, url: aPhoto.url.replace("upload.", "thumb.") };
    expect((await call("PUT", `/trips/${id}/photo`, asha, { name: "Goa", photo: resized })).statusCode).toBe(204);
  });

  it("refuses pictures from anywhere else, and other people's trips", async () => {
    const id = await newTrip();
    const bad = { ...aPhoto, url: "https://thumb.wikimedia.org.example.com/x.jpg" };
    expect((await call("PUT", `/trips/${id}/photo`, asha, { name: "Goa", photo: bad })).statusCode).toBe(400);
    expect((await call("PUT", `/trips/${id}/photo`, ravi, { name: "Goa", photo: aPhoto })).statusCode).toBe(404);
  });
});

describe("friends", () => {
  type Friend = { cookie?: string };
  const friendCall = async (friend: Friend, method: "GET" | "PUT", token: string, body?: object) => {
    const res = await app.inject({
      method,
      url: `/join/${token}`,
      headers: friend.cookie ? { cookie: `other=1; ${friend.cookie}` } : {},
      ...(body ? { payload: body } : {}),
    });
    const set = res.headers["set-cookie"];
    if (typeof set === "string") friend.cookie = set.split(";")[0]!;
    return res;
  };
  const share = async (id: string) =>
    (await call("POST", `/trips/${id}/share`, asha)).json().shareToken as string;
  const peopleOf = async (id: string) => (await call("GET", `/trips/${id}/people`, asha)).json() as People;

  it("lets a friend join by link, and shows times and names only after approval", async () => {
    const id = await newTrip();
    await call("POST", `/trips/${id}/stops`, asha, { name: "Fort", day: 1, time: "10:00" });
    const token = await share(id);
    expect(token).toHaveLength(32);
    expect(await share(id)).toBe(token); // the same link until it is cancelled

    const neha: Friend = {};
    expect((await friendCall(neha, "GET", token)).json()).toMatchObject({
      place: "Goa",
      organiser: "Asha",
      going: 1,
      me: null,
      friends: [],
      stops: [{ name: "Fort", time: null }],
    });
    const joined = await friendCall(neha, "PUT", token, { name: "Neha", reply: "in" });
    expect(joined.statusCode).toBe(204);
    expect(joined.headers["set-cookie"]).toContain("HttpOnly; SameSite=Lax");
    expect((await friendCall(neha, "GET", token)).json()).toMatchObject({
      going: 1,
      me: { name: "Neha", reply: "in", approved: false },
      stops: [{ time: null }],
    });
    expect((await call("GET", `/trips/${id}`, asha)).json()).toMatchObject({ going: 1, asking: 1 });

    const [member] = (await peopleOf(id)).members;
    await call("POST", `/trips/${id}/members/${member!.id}/approve`, asha);
    // An approved friend keeps the approved name.
    await friendCall(neha, "PUT", token, { name: "Someone else", reply: "in" });
    expect((await friendCall(neha, "GET", token)).json()).toMatchObject({
      going: 2,
      friends: ["Neha"],
      me: { name: "Neha", approved: true },
      stops: [{ time: "10:00" }],
    });
    const listed = (await call("GET", "/trips", asha)).json().find((t: { id: string }) => t.id === id);
    expect(listed).toMatchObject({ going: 2, asking: 0 });
  });

  it("counts only yes answers, and changing an answer doesn't add a person", async () => {
    const id = await newTrip();
    const token = await share(id);
    const friend: Friend = {};
    for (const reply of ["maybe", "in", "no"]) await friendCall(friend, "PUT", token, { name: "Karan", reply });
    const { members } = await peopleOf(id);
    expect(members).toMatchObject([{ name: "Karan", reply: "no" }]);
    expect((await call("GET", `/trips/${id}`, asha)).json()).toMatchObject({ going: 1, asking: 0 });
    await call("POST", `/trips/${id}/members/${members[0]!.id}/approve`, asha);
    expect((await call("GET", `/trips/${id}`, asha)).json().going).toBe(1);
  });

  it("closes a cancelled link to everyone except approved friends", async () => {
    const id = await newTrip();
    const token = await share(id);
    const [yes, waiting, stranger]: Friend[] = [{}, {}, {}];
    await friendCall(yes!, "PUT", token, { name: "Yes", reply: "in" });
    await friendCall(waiting!, "PUT", token, { name: "Waiting", reply: "in" });
    const approved = (await peopleOf(id)).members[0]!;
    await call("POST", `/trips/${id}/members/${approved.id}/approve`, asha);
    expect((await call("DELETE", `/trips/${id}/share`, asha)).statusCode).toBe(204);

    expect((await friendCall(yes!, "GET", token)).statusCode).toBe(200);
    expect((await friendCall(waiting!, "GET", token)).statusCode).toBe(404);
    expect((await friendCall(stranger!, "PUT", token, { name: "X", reply: "in" })).statusCode).toBe(404);
    expect((await peopleOf(id)).shareToken).toBeNull();
    const fresh = await share(id);
    expect(fresh).not.toBe(token);

    // Removing a friend shuts them out too.
    await call("DELETE", `/trips/${id}/members/${approved.id}`, asha);
    expect((await friendCall(yes!, "GET", token)).statusCode).toBe(404);
  });

  it("keeps a friend's access to the trip they joined", async () => {
    const [a, b] = [await newTrip(), await newTrip()];
    const friend: Friend = {};
    await friendCall(friend, "PUT", await share(a), { name: "Neha", reply: "in" });
    await call("POST", `/trips/${a}/members/${(await peopleOf(a)).members[0]!.id}/approve`, asha);
    expect((await friendCall(friend, "GET", await share(b))).json().me).toBeNull();
    expect((await friendCall(friend, "GET", "made-up")).statusCode).toBe(404);
  });

  it("lets only the organiser share, approve and remove", async () => {
    const id = await newTrip();
    const token = await share(id);
    await friendCall({}, "PUT", token, { name: "Neha", reply: "in" });
    const member = (await peopleOf(id)).members[0]!.id;
    const own = await newTrip(ravi);
    const attempts = await Promise.all([
      call("GET", `/trips/${id}/people`, ravi),
      call("POST", `/trips/${id}/share`, ravi),
      call("DELETE", `/trips/${id}/share`, ravi),
      call("POST", `/trips/${id}/members/${member}/approve`, ravi),
      call("DELETE", `/trips/${id}/members/${member}`, ravi),
      call("POST", `/trips/${own}/members/${member}/approve`, ravi),
      call("DELETE", `/trips/${own}/members/${member}`, ravi),
    ]);
    expect(attempts.map((r) => r.statusCode)).toEqual(Array(7).fill(404));
    expect((await peopleOf(id)).members).toMatchObject([{ approved: false }]);
  });
});
