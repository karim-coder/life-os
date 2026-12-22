// Calls the real route handlers against a real database. Needs DATABASE_URL to
// point at a throwaway database whose name contains "test" or "scratch".
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { createSession } from "@/lib/session";
import { generateTOTPCode } from "@/lib/auth";
import { seedSampleData } from "@/lib/sample-data";
import { claimOrphans } from "@/lib/ownership";
import { proxy } from "@/proxy";
import * as items from "@/app/api/items/route";
import * as item from "@/app/api/items/[id]/route";
import * as links from "@/app/api/items/[id]/links/route";
import * as habitLogs from "@/app/api/items/[id]/habit-logs/route";
import * as projects from "@/app/api/projects/route";
import * as project from "@/app/api/projects/[id]/route";
import * as backup from "@/app/api/backup/route";
import * as search from "@/app/api/search/route";
import * as stats from "@/app/api/stats/route";
import * as habits from "@/app/api/habits/route";
import * as insights from "@/app/api/insights/route";
import * as graph from "@/app/api/graph/route";
import * as calendar from "@/app/api/calendar/route";
import * as exportRoute from "@/app/api/export/route";
import * as reviews from "@/app/api/reviews/route";
import * as scheduler from "@/app/api/scheduler/route";
import * as login from "@/app/api/auth/login/route";
import * as register from "@/app/api/auth/register/route";
import * as setup2fa from "@/app/api/auth/setup-2fa/route";
import * as disable2fa from "@/app/api/auth/disable-2fa/route";
import * as verify from "@/app/api/auth/verify/route";
import * as qr from "@/app/api/auth/qr-login/route";
import * as profile from "@/app/api/auth/profile/route";

const dbName = new URL(process.env.DATABASE_URL || "postgresql://x/none").pathname;
if (!/test|scratch/.test(dbName)) throw new Error(`Refusing to run against "${dbName}". Use a throwaway test database.`);

const run = crypto.randomUUID().slice(0, 8);
type Person = { id: string; email: string; cookie: string };
let alice: Person, bob: Person;

async function call(handler: any, who: Person | string | null, { method = "GET", path = "/", body, params = {}, headers = {} }: any = {}) {
  const cookie = typeof who === "string" ? who : who?.cookie;
  const req = new NextRequest(`http://localhost${path}`, {
    method,
    headers: { ...(cookie ? { cookie } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const res: Response = await handler(req, { params: Promise.resolve(params) });
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, json, text, cookie: res.headers.get("set-cookie")?.split(";")[0] };
}

async function person(name: string): Promise<Person> {
  const email = `${name}-${run}@example.test`;
  const res = await call(register.POST, null, { method: "POST", body: { email, password: "correct horse" } });
  expect(res.status).toBe(200);
  const user = await db.user.findUniqueOrThrow({ where: { email } });
  return { id: user.id, email, cookie: res.cookie! };
}
const create = async (who: Person, body: any) =>
  (await call(items.POST, who, { method: "POST", body: { type: "note", title: "x", ...body } })).json;

beforeAll(async () => {
  alice = await person("alice");
  bob = await person("bob");
});
afterAll(async () => {
  await db.user.deleteMany({ where: { email: { endsWith: `${run}@example.test` } } });
  await db.$disconnect();
});

describe("sessions", () => {
  test("two sign-ups with one email at the same moment make one account", async () => {
    const body = { email: `twin-${run}@example.test`, password: "correct horse" };
    const both = await Promise.all([1, 2].map(() => call(register.POST, null, { method: "POST", body })));
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
  });

  test("a made-up cookie is rejected everywhere", async () => {
    for (const cookie of ["lifeos-session=anything", "lifeos-session=a.b", "", "lifeos-session="]) {
      expect((await call(items.GET, cookie)).status).toBe(401);
      expect((await call(backup.GET, cookie)).status).toBe(401);
      expect((await call(backup.POST, cookie, { method: "POST", body: { version: 1, items: [] } })).status).toBe(401);
      const req = new NextRequest("http://localhost/api/items", { headers: { cookie } });
      expect(proxy(req).status).toBe(401);
    }
  });

  test("a tampered session is rejected", async () => {
    const [payload, sig] = alice.cookie.replace("lifeos-session=", "").split(".");
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    const forged = Buffer.from(JSON.stringify({ ...data, userId: bob.id })).toString("base64url");
    expect((await call(items.GET, `lifeos-session=${forged}.${sig}`)).status).toBe(401);
  });

  test("changing the password ends other sessions", async () => {
    const carol = await person("carol");
    const change = (currentPassword: string) =>
      call(profile.PATCH, carol, { method: "PATCH", body: { currentPassword, newPassword: "brand new pass" } });
    expect((await change("wrong")).status).toBe(401);
    const res = await change("correct horse");
    expect(res.status).toBe(200);
    expect((await call(items.GET, carol)).status).toBe(401);
    expect((await call(items.GET, res.cookie!)).status).toBe(200);
  });
});

describe("two-factor", () => {
  test("a password alone does not get past it", async () => {
    const dave = await person("dave");
    await call(setup2fa.POST, dave, { method: "POST", body: {} });
    const { totpSecret } = await db.user.findUniqueOrThrow({ where: { id: dave.id } });
    const code = () => generateTOTPCode(totpSecret!);
    expect((await call(setup2fa.POST, dave, { method: "POST", body: { action: "confirm", token: code() } })).status).toBe(200);

    const half = await call(login.POST, null, { method: "POST", body: { email: dave.email, password: "correct horse" } });
    expect(half.json.requiresVerification).toBe(true);
    // None of these may work with the half-finished session.
    expect((await call(items.GET, half.cookie!)).status).toBe(401);
    expect((await call(disable2fa.POST, half.cookie!, { method: "POST", body: { password: "correct horse" } })).status).toBe(401);
    expect((await call(setup2fa.POST, half.cookie!, { method: "POST", body: {} })).status).toBe(401);
    expect((await call(qr.POST, half.cookie!, { method: "POST", body: {} })).status).toBe(401);

    const full = await call(verify.POST, half.cookie!, { method: "POST", body: { token: code() } });
    expect(full.status).toBe(200);
    expect((await call(items.GET, full.cookie!)).status).toBe(200);
  });

  test("codes cannot be guessed without limit", async () => {
    const erin = await person("erin");
    await db.user.update({ where: { id: erin.id }, data: { totpSecret: "A".repeat(32), totpVerified: true } });
    const user = await db.user.findUniqueOrThrow({ where: { id: erin.id } });
    const cookie = `lifeos-session=${createSession(user, false)}`;
    const statuses: number[] = [];
    for (let i = 0; i < 8; i++) statuses.push((await call(verify.POST, cookie, { method: "POST", body: { token: "000000" } })).status);
    expect(statuses.at(-1)).toBe(429);
  });

  test("a sign-in code works once", async () => {
    const { json } = await call(qr.POST, alice, { method: "POST", body: {} });
    const confirm = () => call(qr.POST, null, { method: "POST", body: { action: "confirm", token: json.token } });
    expect((await confirm()).status).toBe(200);
    expect((await confirm()).status).toBe(410);
    expect((await call(qr.GET, alice, { path: `/?token=${json.token}` })).json.confirmed).toBe(true);
  });
});

describe("one user can never reach another's data", () => {
  let secret: any, bobs: any, bobProject: any;
  beforeAll(async () => {
    secret = await create(alice, { type: "journal", title: `Diary ${run}`, content: "private", tagNames: ["secret"], scheduledAt: new Date().toISOString() });
    bobs = await create(bob, { title: "Bob's note" });
    bobProject = (await call(projects.POST, bob, { method: "POST", body: { name: "Bob's project" } })).json;
  });

  test("reading", async () => {
    const params = { id: secret.id };
    expect((await call(item.GET, bob, { params })).status).toBe(404);
    expect((await call(links.GET, bob, { params })).status).toBe(404);
    expect((await call(habitLogs.GET, bob, { params })).status).toBe(404);
    for (const [handler, path] of [
      [items.GET, "/?status=active"], [items.GET, `/?q=${run}`], [search.GET, `/?q=${run}`], [search.GET, "/?q=secret"],
      [backup.GET, "/"], [stats.GET, "/"], [graph.GET, "/"], [graph.GET, `/?center=${secret.id}`], [calendar.GET, "/"],
      [exportRoute.GET, "/?type=items"], [exportRoute.GET, "/?type=calendar"], [exportRoute.GET, "/?type=markdown"],
    ] as const) {
      const res = await call(handler, bob, { path });
      expect(res.status).toBe(200);
      expect(res.text).not.toContain("Diary");
      expect(res.text).not.toContain(secret.id);
    }
  });

  test("changing", async () => {
    const params = { id: secret.id };
    expect((await call(item.PATCH, bob, { method: "PATCH", params, body: { title: "hacked" } })).status).toBe(404);
    expect((await call(item.DELETE, bob, { method: "DELETE", params })).status).toBe(404);
    expect((await call(habitLogs.POST, bob, { method: "POST", params, body: {} })).status).toBe(404);
    expect((await call(links.POST, bob, { method: "POST", params: { id: bobs.id }, body: { toId: secret.id } })).status).toBe(404);
    expect((await call(item.PATCH, alice, { method: "PATCH", params, body: { projectId: bobProject.id } })).status).toBe(404);
    expect((await call(project.PATCH, alice, { method: "PATCH", params: { id: bobProject.id }, body: { name: "x" } })).status).toBe(404);
    expect((await call(project.DELETE, alice, { method: "DELETE", params: { id: bobProject.id } })).status).toBe(404);
    expect((await db.item.findUniqueOrThrow({ where: { id: secret.id } })).title).toBe(`Diary ${run}`);
  });

  test("ownership cannot be set from a request", async () => {
    const made = await create(bob, { title: "mine", userId: alice.id, id: "chosen-id" });
    const row = await db.item.findUniqueOrThrow({ where: { id: made.id } });
    expect(row.userId).toBe(bob.id);
    expect(row.id).not.toBe("chosen-id");
  });

  test("the same tag name stays separate", async () => {
    await create(bob, { title: "b", tagNames: ["secret"] });
    expect(await db.tag.count({ where: { name: "secret", userId: { in: [alice.id, bob.id] } } })).toBe(2);
  });
});

describe("backup", () => {
  test("restores into the same account only, and survives a bad file", async () => {
    const frank = await person("frank");
    await seedSampleData(frank.id);
    const before = (await call(backup.GET, frank)).json;
    const aliceCount = await db.item.count({ where: { userId: alice.id } });
    const restore = (body: any) => call(backup.POST, frank, { method: "POST", body });

    expect((await restore({ version: 1 })).status).toBe(400);
    expect((await restore({ ...before, items: [...before.items, { id: "x", type: "nonsense", title: "x" }] })).status).toBe(400);
    expect((await call(backup.GET, frank)).json.items.length).toBe(before.items.length);

    expect((await restore(before)).status).toBe(200);
    const after = (await call(backup.GET, frank)).json;
    for (const key of ["items", "projects", "links", "tags", "reviews", "habitLogs"]) {
      expect([key, after[key].length]).toEqual([key, before[key].length]);
    }
    const tagged = (b: any) => b.items.filter((i: any) => i.tags.length).map((i: any) => i.title).sort();
    expect(tagged(after)).toEqual(tagged(before));
    expect(await db.item.count({ where: { userId: alice.id } })).toBe(aliceCount);
  });
});

describe("items", () => {
  test("bad input is a 400, not a crash", async () => {
    const post = (body: any) => call(items.POST, alice, { method: "POST", body });
    expect((await post({ type: "note" })).status).toBe(400);
    expect((await post({ type: "spaceship", title: "x" })).status).toBe(400);
    expect((await post({ type: "task", title: "x", dueDate: "soon" })).status).toBe(400);
    expect((await call(items.GET, alice, { path: "/?orderBy=passwordHash&limit=abc" })).status).toBe(200);
  });

  test("search ignores case", async () => {
    await create(alice, { title: "Quarterly Review" });
    expect((await call(search.GET, alice, { path: "/?q=quarterly review" })).json.items.length).toBe(1);
  });

  test("a date can be cleared and tags survive an unrelated edit", async () => {
    const it = await create(alice, { type: "task", title: "t", dueDate: new Date().toISOString(), tagNames: ["Home", "home "] });
    expect(it.tags.map((t: any) => t.tag.name)).toEqual(["home"]);
    const res = await call(item.PATCH, alice, { method: "PATCH", params: { id: it.id }, body: { dueDate: null } });
    expect(res.json.dueDate).toBeNull();
    expect(res.json.tags.length).toBe(1);
  });

  test("a repeating task schedules the next one, and undo removes it", async () => {
    const it = await create(alice, { type: "task", title: `Bins ${run}`, dueDate: "2026-01-01T09:00:00Z", metadata: { recurring: "weekly" }, tagNames: ["home"] });
    const patch = (status: string) => call(item.PATCH, alice, { method: "PATCH", params: { id: it.id }, body: { status } });
    const count = () => db.item.count({ where: { userId: alice.id, title: `Bins ${run}`, status: "active" } });
    const done = await patch("done");
    expect(new Date(done.json.next.dueDate) > new Date()).toBe(true);
    await patch("done"); // repeating the request must not create another
    expect(await count()).toBe(1);
    expect(await db.tagOnItem.count({ where: { itemId: done.json.next.id } })).toBe(1);
    await patch("active");
    expect(await count()).toBe(1);
  });

  test("snoozed items come back when it's time", async () => {
    const past = await create(alice, { status: "snoozed", metadata: { snoozedUntil: "2026-01-01T00:00:00Z" } });
    const future = await create(alice, { status: "snoozed", metadata: { snoozedUntil: "2099-01-01T00:00:00Z" } });
    await call(scheduler.POST, alice, { method: "POST" });
    const status = async (id: string) => (await db.item.findUniqueOrThrow({ where: { id } })).status;
    expect(await status(past.id)).toBe("inbox");
    expect(await status(future.id)).toBe("snoozed");
  });
});

describe("habits", () => {
  test("logging twice with done:true keeps the log; the day is the user's", async () => {
    const h = await create(alice, { type: "habit", title: "Stretch" });
    const headers = { "x-tz-offset": "-270" };
    const log = (body: any) => call(habitLogs.POST, alice, { method: "POST", params: { id: h.id }, body, headers });
    const { day } = (await log({ done: true })).json;
    await log({ done: true });
    const mine = (await call(habits.GET, alice, { headers })).json;
    const row = mine.habits.find((x: any) => x.id === h.id);
    expect(mine.today).toBe(day);
    expect(row.days).toEqual([day]);
    expect(row.streak).toBe(1);
    expect((await log({})).json.logged).toBe(false);
    expect((await log({ date: "2099-01-01" })).status).toBe(400);
  });
});

test("every aggregate route answers for an account with data", async () => {
  const grace = await person("grace");
  await seedSampleData(grace.id);
  for (const handler of [stats.GET, insights.GET, habits.GET, graph.GET, calendar.GET, reviews.GET, projects.GET]) {
    expect((await call(handler, grace)).status).toBe(200);
  }
  const ics = (await call(exportRoute.GET, grace, { path: "/?type=calendar" })).text;
  expect(ics).toStartWith("BEGIN:VCALENDAR\r\n");
  expect(ics.split("\r\n").every((l) => Buffer.byteLength(l) <= 75)).toBe(true);
});

test("ownerless rows are not handed out when it is unclear whose they are", async () => {
  const orphan = await db.item.create({ data: { type: "note", title: `Orphan ${run}` } });
  expect(await claimOrphans(bob.id)).toBe(0);
  expect((await call(item.GET, bob, { params: { id: orphan.id } })).status).toBe(404);
  await db.item.delete({ where: { id: orphan.id } });
});

describe("insights", () => {
  test("sample data lines up habits and moods by day", async () => {
    const gina = await person("gina");
    await seedSampleData(gina.id);
    const headers = { "x-tz-offset": String(new Date().getTimezoneOffset()) };
    const { json } = await call(insights.GET, gina, { headers });
    const run = json.patterns.find((p: any) => p.title === "Run or walk");
    expect(run.with).toBeGreaterThan(run.without);
  });

  test("a mood in a journal entry counts, and the daily review wins", async () => {
    const hugo = await person("hugo");
    const at = new Date(); at.setUTCHours(0, 0, 1, 0);
    await create(hugo, { type: "journal", title: "Good day", scheduledAt: at.toISOString(), metadata: { mood: 5 } });
    expect((await call(insights.GET, hugo)).json.moodTrend).toMatchObject([{ mood: 5 }]);
    await call(reviews.POST, hugo, { method: "POST", body: { type: "daily", date: at.toISOString(), mood: 2, energy: 3 } });
    expect((await call(insights.GET, hugo)).json.moodTrend).toMatchObject([{ mood: 2, energy: 3 }]);
  });
});
