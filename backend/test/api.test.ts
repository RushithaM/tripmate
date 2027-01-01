import type { Documents, Money, People, Task, TripDetail, TripInput } from "@tripmate/shared";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app";
import { devAuth } from "../src/auth";
import { loadConfig } from "../src/config";
import { connectLocal } from "../src/db/client";
import { localFiles } from "../src/files";

let app: Awaited<ReturnType<typeof buildApp>>;
const files = localFiles();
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
  app = await buildApp({ db: local.db, auth, files });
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

  it("keeps the trip name, notes and a place's category until they are cleared, and never shows notes to friends", async () => {
    const id = await newTrip(asha, { ...goa, name: "Goa Getaway", notes: "Beaches and food" });
    const place = { name: "Baga", day: 1, time: null, category: "beach", notes: "Sunset" };
    const stopId = (await call("POST", `/trips/${id}/stops`, asha, place)).json().id;
    const read = async () => (await call("GET", `/trips/${id}`, asha)).json();

    await call("PUT", `/trips/${id}`, asha, goa); // an older version of the app doesn't send the new fields
    await call("PATCH", `/trips/${id}/stops/${stopId}`, asha, { visited: true });
    expect(await read()).toMatchObject({ name: "Goa Getaway", notes: "Beaches and food", stops: [place] });

    const token = (await call("POST", `/trips/${id}/share`, asha)).json().shareToken;
    const shared = await call("GET", `/join/${token}`);
    expect(shared.json().stops).toMatchObject([{ name: "Baga", category: "beach" }]);
    expect(shared.body).not.toMatch(/Sunset|Beaches and food/);

    await call("PUT", `/trips/${id}`, asha, { ...goa, name: null, notes: null });
    await call("PATCH", `/trips/${id}/stops/${stopId}`, asha, { category: null, notes: null });
    expect(await read()).toMatchObject({ name: null, notes: null, stops: [{ category: null, notes: null }] });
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

let phones = 0; // each friend has their own address, as joining is limited per address
/** A trip with approved friends, and a way to act as each of them. */
const withFriends = async (...names: string[]) => {
  const id = await newTrip();
  const token = (await call("POST", `/trips/${id}/share`, asha)).json().shareToken as string;
  const friends = [];
  for (const name of names) {
    const joined = await app.inject({ method: "PUT", url: `/join/${token}`, payload: { name, reply: "in" }, remoteAddress: `10.0.${++phones >> 8}.${phones & 255}` });
    const cookie = String(joined.headers["set-cookie"]).split(";")[0]!;
    const act = (method: "GET" | "PUT" | "POST", path = "", payload?: object) =>
      app.inject({ method, url: `/join/${token}${path}`, headers: { cookie }, ...(payload ? { payload } : {}) });
    friends.push({ act });
  }
  const { members } = (await call("GET", `/trips/${id}/people`, asha)).json() as People;
  for (const m of members) await call("POST", `/trips/${id}/members/${m.id}/approve`, asha);
  return { id, token, friends: friends.map((f, i) => ({ ...f, id: members[i]!.id })) };
};

describe("money, tasks and reminders", () => {
  const hotel = { name: "Hotel advance", amount: 2000, dueDate: "2027-01-05" };
  const moneyOf = async (id: string) => (await call("GET", `/trips/${id}/money`, asha)).json() as Money;

  it("counts a payment only after the organiser confirms it", async () => {
    const { id, friends } = await withFriends("Neha", "Rahul");
    const [neha, rahul] = friends;
    const costId = (await call("POST", `/trips/${id}/costs`, asha, hotel)).json().id;
    await call("PUT", "/me/upi", asha, { upiId: "asha@okbank" });
    expect((await neha!.act("GET")).json()).toMatchObject({ upiId: "asha@okbank", costs: [{ ...hotel, status: "unpaid" }] });

    expect((await neha!.act("PUT", `/costs/${costId}`, { paid: true })).statusCode).toBe(204);
    expect((await moneyOf(id)).costs[0]!.shares.map((s) => s.status)).toEqual(["said", "unpaid"]);
    expect((await call("GET", `/trips/${id}`, asha)).json()).toMatchObject({ toConfirm: 1, saysPaid: "Neha" });

    const pay = (memberId: string, paid: boolean) =>
      call("PUT", `/trips/${id}/costs/${costId}/payments/${memberId}`, asha, { paid });
    await pay(neha!.id, true);
    await pay(rahul!.id, true); // cash
    expect((await moneyOf(id)).costs[0]!.shares.map((s) => s.status)).toEqual(["paid", "paid"]);
    // A friend can't take back or repeat a confirmed payment.
    await neha!.act("PUT", `/costs/${costId}`, { paid: false });
    await neha!.act("PUT", `/costs/${costId}`, { paid: true });
    expect((await neha!.act("GET")).json().costs[0].status).toBe("paid");
    await pay(neha!.id, false);
    expect((await neha!.act("GET")).json().costs[0].status).toBe("unpaid");
  });

  it("never loses a payment by accident", async () => {
    const { id, friends } = await withFriends("Neha");
    const neha = friends[0]!;
    const costId = (await call("POST", `/trips/${id}/costs`, asha, hotel)).json().id;
    await neha.act("PUT", `/costs/${costId}`, { paid: true });
    expect((await call("DELETE", `/trips/${id}/members/${neha.id}`, asha)).statusCode).toBe(409);
    expect((await call("PUT", `/trips/${id}/costs/${costId}`, asha, { ...hotel, amount: 2500 })).statusCode).toBe(409);
    expect((await call("PUT", `/trips/${id}/costs/${costId}`, asha, { ...hotel, name: "Hotel" })).json().name).toBe("Hotel");
    // Dropping out keeps the payment on both sides, and owes nothing new.
    await call("POST", `/trips/${id}/costs`, asha, { ...hotel, name: "Train" });
    await neha.act("PUT", "", { name: "Neha", reply: "no" });
    expect((await moneyOf(id)).costs.map((c) => c.shares.length)).toEqual([1, 0]);
    expect((await neha.act("GET")).json().costs).toHaveLength(1);
    // Deleting the whole trip still works.
    expect((await call("DELETE", `/trips/${id}`, asha)).statusCode).toBe(204);
  });

  it("gives tasks to people, and lets friends tick only their own", async () => {
    const { id, friends } = await withFriends("Aman", "Neha");
    const [aman, neha] = friends;
    const add = (name: string, memberId: string | null, dueDate: string | null = null) =>
      call("POST", `/trips/${id}/tasks`, asha, { name, memberId, dueDate });
    await add("Bring the speaker", neha!.id);
    await add("Rent two scooters", aman!.id, "2027-01-20");
    await add("Book return train", null, "2027-01-05");
    const list = async () => (await call("GET", `/trips/${id}/tasks`, asha)).json() as Task[];
    expect((await list()).map((t) => [t.name, t.memberName])).toEqual([
      ["Book return train", null],
      ["Rent two scooters", "Aman"],
      ["Bring the speaker", "Neha"],
    ]);
    const mine = (await aman!.act("GET")).json().tasks;
    expect(mine).toMatchObject([{ name: "Rent two scooters", done: false }]);
    expect((await neha!.act("PUT", `/tasks/${mine[0].id}`, { done: true })).statusCode).toBe(404);
    expect((await aman!.act("PUT", `/tasks/${mine[0].id}`, { done: true })).statusCode).toBe(204);
    expect((await list()).at(-1)).toMatchObject({ name: "Rent two scooters", done: true });
    // A removed person's tasks come back to the organiser.
    await call("DELETE", `/trips/${id}/members/${neha!.id}`, asha);
    expect((await list()).find((t) => t.name === "Bring the speaker")?.memberId).toBeNull();
  });

  it("keeps money and tasks from people who aren't approved", async () => {
    const { id, token, friends } = await withFriends("Neha");
    const costId = (await call("POST", `/trips/${id}/costs`, asha, hotel)).json().id;
    await call("PUT", "/me/upi", asha, { upiId: "asha@okbank" });
    const stranger = await app.inject({ method: "GET", url: `/join/${token}` });
    expect(stranger.json()).toMatchObject({ upiId: null, costs: [], tasks: [] });
    const asked = await app.inject({ method: "PUT", url: `/join/${token}`, payload: { name: "X", reply: "in" } });
    const cookie = String(asked.headers["set-cookie"]).split(";")[0]!;
    const early = await app.inject({ method: "PUT", url: `/join/${token}/costs/${costId}`, headers: { cookie }, payload: { paid: true } });
    expect(early.statusCode).toBe(403);

    const other = await newTrip(ravi);
    const mine = friends[0]!.id;
    const attempts = await Promise.all([
      call("GET", `/trips/${id}/money`, ravi),
      call("POST", `/trips/${id}/costs`, ravi, hotel),
      call("DELETE", `/trips/${other}/costs/${costId}`, ravi),
      call("PUT", `/trips/${other}/costs/${costId}/payments/${mine}`, ravi, { paid: true }),
      call("GET", `/trips/${id}/tasks`, ravi),
      call("POST", `/trips/${other}/reminders`, ravi, { costId, memberIds: [mine] }),
      call("GET", `/trips/${id}/reminders`, ravi),
    ]);
    expect(attempts.map((r) => r.statusCode)).toEqual(Array(7).fill(404));
    expect((await call("POST", `/trips/${other}/tasks`, ravi, { name: "X", memberId: mine, dueDate: null })).statusCode).toBe(400);
  });

  it("notes when a reminder was opened", async () => {
    const { id, friends } = await withFriends("Rahul");
    const costId = (await call("POST", `/trips/${id}/costs`, asha, hotel)).json().id;
    const body = { costId, memberIds: [friends[0]!.id] };
    expect((await call("POST", `/trips/${id}/reminders`, asha, body)).statusCode).toBe(204);
    expect((await call("GET", `/trips/${id}/reminders`, asha)).json()).toMatchObject([{ costId, taskId: null, memberId: friends[0]!.id }]);
    expect((await call("POST", `/trips/${id}/reminders`, asha, { memberIds: body.memberIds })).statusCode).toBe(400);
  });

  it("lets the organiser change the name friends see", async () => {
    const token = (await call("POST", "/dev/login", undefined, { name: "Renamer" })).json().token;
    expect((await call("GET", "/me", token)).json()).toEqual({ name: "Renamer", upiId: null });
    expect((await call("PUT", "/me/name", token, { name: "  " })).statusCode).toBe(400);
    expect((await call("PUT", "/me/name", token, { name: " Rena " })).statusCode).toBe(204);
    const id = await newTrip(token);
    expect((await call("GET", "/me", token)).json().name).toBe("Rena");
    const { shareToken } = (await call("POST", `/trips/${id}/share`, token)).json();
    expect((await call("GET", `/join/${shareToken}`)).json().organiser).toBe("Rena");
  });

  it.each(["not a upi id", "name@", "a b@bank"])("refuses “%s” as a UPI ID", async (upiId) => {
    expect((await call("PUT", "/me/upi", asha, { upiId })).statusCode).toBe(400);
  });
});

describe("documents and screenshots", () => {
  const send = (url: string, type = "application/pdf", size = 10) =>
    app.inject({ method: "PUT", url: url.replace("/api", ""), headers: { "content-type": type }, payload: Buffer.alloc(size, 1) });
  const uploadTo = async (id: string, type?: string) => {
    const { fileId, url } = (await call("POST", `/trips/${id}/uploads`, asha)).json();
    expect((await send(url, type)).statusCode).toBe(204);
    return fileId as string;
  };
  const add = async (id: string, access: string, name = "Train to Goa") =>
    call("POST", `/trips/${id}/documents`, asha, { name, kind: "travel", access, fileId: await uploadTo(id) });
  const read = async (id: string) => (await call("GET", `/trips/${id}/documents`, asha)).json() as Documents;
  const inFolder = (id: string) => files.stored().filter((path) => path.startsWith(id));

  it("lets each friend open only what is shared with them", async () => {
    const { id, token, friends } = await withFriends("Neha", "Rahul");
    const [neha, rahul] = friends;
    await add(id, "everyone", "Hotel");
    await add(id, neha!.id, "Neha's ticket");
    await add(id, "organiser", "Private");
    const docs = (await read(id)).documents;
    const seen = async (f: typeof neha) => (await f!.act("GET")).json().documents.map((d: { name: string }) => d.name);
    expect(await seen(neha)).toEqual(["Hotel", "Neha's ticket"]);
    expect(await seen(rahul)).toEqual(["Hotel"]);
    const open = async (f: typeof neha, i: number) => (await f!.act("GET", `/documents/${docs[i]!.id}/file`)).statusCode;
    expect([await open(neha, 0), await open(neha, 1), await open(neha, 2)]).toEqual([200, 200, 404]);
    expect([await open(rahul, 0), await open(rahul, 1)]).toEqual([200, 404]);

    // Dropping out closes what was for everyone going.
    await rahul!.act("PUT", "", { name: "Rahul", reply: "no" });
    expect([await seen(rahul), await open(rahul, 0)]).toEqual([[], 404]);
    // Strangers and other organisers get nothing.
    expect((await app.inject({ method: "GET", url: `/join/${token}` })).json().documents).toEqual([]);
    expect((await app.inject({ method: "GET", url: `/join/${token}/documents/${docs[0]!.id}/file` })).statusCode).toBe(403);
    for (const [method, path] of [["GET", ""], ["GET", `/${docs[0]!.id}/file`], ["DELETE", `/${docs[0]!.id}`]] as const) {
      expect((await call(method, `/trips/${id}/documents${path}`, ravi)).statusCode).toBe(404);
    }
    // A removed friend's document stays with the organiser only.
    await call("DELETE", `/trips/${id}/members/${neha!.id}`, asha);
    expect((await read(id)).documents[1]!.access).toBe("organiser");
  });

  it("saves only files that were really uploaded to this trip", async () => {
    const [id, other] = [await newTrip(), await newTrip()];
    const body = { name: "X", kind: "other", access: "everyone" };
    const missing = (await call("POST", `/trips/${id}/uploads`, asha)).json().fileId;
    expect((await call("POST", `/trips/${id}/documents`, asha, { ...body, fileId: missing })).statusCode).toBe(400);
    const elsewhere = await uploadTo(other);
    expect((await call("POST", `/trips/${id}/documents`, asha, { ...body, fileId: elsewhere })).statusCode).toBe(400);
    const { url } = (await call("POST", `/trips/${id}/uploads`, asha)).json();
    expect((await send(url, "text/html")).statusCode).toBe(415);
    expect((await call("POST", `/trips/${id}/documents`, asha, { ...body, fileId: await uploadTo(id), access: crypto.randomUUID() })).statusCode).toBe(400);
  });

  it("deletes the stored file when it is replaced, deleted, or its trip goes", async () => {
    const id = await newTrip();
    const doc = (await add(id, "everyone")).json();
    const fileId = await uploadTo(id, "image/jpeg");
    const changed = await call("PATCH", `/trips/${id}/documents/${doc.id}`, asha, { fileId, name: "New" });
    expect(changed.json()).toMatchObject({ name: "New", type: "image/jpeg", access: "everyone" });
    expect(inFolder(id)).toEqual([`${id}/organiser-${fileId}`]);
    expect((await call("DELETE", `/trips/${id}/documents/${doc.id}`, asha)).statusCode).toBe(204);
    expect(inFolder(id)).toEqual([]);
    await add(id, "everyone");
    await call("DELETE", `/trips/${id}`, asha);
    expect(inFolder(id)).toEqual([]);
  });

  it("shows a payment screenshot to the organiser, and deletes it with the payment", async () => {
    const { id, friends } = await withFriends("Neha", "Rahul");
    const [neha, rahul] = friends;
    const cost = (await call("POST", `/trips/${id}/costs`, asha, { name: "Hotel", amount: 2000, dueDate: null })).json().id;
    const { fileId, url } = (await neha!.act("POST", `/costs/${cost}/screenshot`)).json();
    await send(url, "image/jpeg");
    // Someone else's file can't be claimed.
    expect((await rahul!.act("PUT", `/costs/${cost}`, { paid: true, screenshotId: fileId })).statusCode).toBe(400);
    expect((await neha!.act("PUT", `/costs/${cost}`, { paid: true, screenshotId: fileId })).statusCode).toBe(204);
    const shares = ((await call("GET", `/trips/${id}/money`, asha)).json() as Money).costs[0]!.shares;
    expect(shares.map((s) => s.screenshot)).toEqual([true, false]);
    const path = `/trips/${id}/costs/${cost}/payments/${neha!.id}`;
    expect((await call("GET", `${path}/screenshot`, asha)).statusCode).toBe(200);
    expect((await call("GET", `${path}/screenshot`, ravi)).statusCode).toBe(404);
    expect((await neha!.act("POST", `/costs/${cost}/screenshot`)).statusCode).toBe(409);
    await call("PUT", path, asha, { paid: false });
    expect(inFolder(id)).toEqual([]);
  });

  it("keeps a tick for each person's ID, and no copy of it", async () => {
    const { id, friends } = await withFriends("Neha", "Rahul");
    await friends[0]!.act("PUT", "/id", { ready: true });
    expect((await friends[0]!.act("GET")).json().idReady).toBe(true);
    await call("PUT", `/trips/${id}/ids`, asha, { memberId: null, ready: true });
    expect((await read(id)).ids.map((p) => [p.name, p.ready])).toEqual([[null, true], ["Neha", true], ["Rahul", false]]);
    expect((await call("PUT", `/trips/${await newTrip()}/ids`, asha, { memberId: friends[0]!.id, ready: false })).statusCode).toBe(404);
  });

  it("works without file storage, except for files", async () => {
    const local = await connectLocal();
    const auth = devAuth();
    const bare = await buildApp({ db: local.db, auth });
    const headers = { authorization: `Bearer ${await auth.devLogin!("Asha")}` };
    const { id } = (await bare.inject({ method: "POST", url: "/trips", headers, payload: goa })).json();
    expect((await bare.inject({ method: "POST", url: `/trips/${id}/uploads`, headers })).statusCode).toBe(503);
    expect((await bare.inject({ method: "DELETE", url: `/trips/${id}`, headers })).statusCode).toBe(204);
    await bare.close();
    await local.close();
  });
});
