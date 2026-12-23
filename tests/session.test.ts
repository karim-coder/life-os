import { afterEach, expect, test } from "bun:test";
import { secret } from "../src/lib/session";

const EXAMPLE = "lifeos-dev-secret-change-in-production";
const before = { ...process.env };
const set = (env: Record<string, string | undefined>) => {
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
};
afterEach(() => set({ NODE_ENV: before.NODE_ENV, SESSION_SECRET: before.SESSION_SECRET, DATABASE_URL: before.DATABASE_URL }));

const strong = "postgresql://app:Zk3vQ9xLw27pTn@db.example.com/life";

test("a secret of your own is used as it is", () => {
  set({ NODE_ENV: "production", SESSION_SECRET: "my-own-secret", DATABASE_URL: strong });
  expect(secret()).toBe("my-own-secret");
});

test("production never signs with the public example", () => {
  for (const value of [EXAMPLE, "", undefined]) {
    set({ NODE_ENV: "production", SESSION_SECRET: value, DATABASE_URL: strong });
    expect(secret()).toMatch(/^[0-9a-f]{64}$/);
  }
  const first = secret();
  set({ DATABASE_URL: strong.replace("Zk3", "Zk4") });
  expect(secret()).not.toBe(first);
});

test("production refuses to guess when the database password is weak", () => {
  for (const url of ["postgresql://lifeos:lifeos@db:5432/life", "postgresql://db/life", "nonsense", undefined]) {
    set({ NODE_ENV: "production", SESSION_SECRET: EXAMPLE, DATABASE_URL: url });
    expect(secret).toThrow("SESSION_SECRET");
  }
});
