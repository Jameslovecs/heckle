import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { build } from "esbuild";
import { readFile, readdir } from "node:fs/promises";
import { authConfig, firebaseUid, verifyFirebaseJwt } from "../worker/auth";

const project = "heckle-test-project";
describe("production Firebase token verification", () => {
  let key: CryptoKey, resolver: ReturnType<typeof createLocalJWKSet>;
  beforeAll(async () => {
    const pair = await generateKeyPair("RS256");
    key = pair.privateKey;
    resolver = createLocalJWKSet({
      keys: [
        { ...(await exportJWK(pair.publicKey)), kid: "test-rsa", alg: "RS256" },
      ],
    });
  });
  async function token(patch: Record<string, unknown> = {}) {
    const now = Math.floor(Date.now() / 1000);
    return new SignJWT({
      sub: "account-123",
      aud: project,
      iss: `https://securetoken.google.com/${project}`,
      iat: now,
      exp: now + 3600,
      auth_time: now,
      firebase: { sign_in_provider: "google.com" },
      ...patch,
    })
      .setProtectedHeader({ alg: "RS256", kid: "test-rsa" })
      .sign(key);
  }
  it("accepts signed Google and password ID tokens", async () => {
    expect(await verifyFirebaseJwt(await token(), project, resolver)).toBe(
      "account-123",
    );
    expect(
      await verifyFirebaseJwt(
        await token({ firebase: { sign_in_provider: "password" } }),
        project,
        resolver,
      ),
    ).toBe("account-123");
  });
  it.each([
    { aud: "someone-elses-project" },
    { iss: "https://attacker.invalid" },
    { exp: 1 },
    { sub: "" },
    { sub: "x".repeat(129) },
    { auth_time: 9999999999 },
    { iat: 9999999999 },
    { firebase: { sign_in_provider: "anonymous" } },
    { firebase: null },
    { auth_time: undefined },
  ])("rejects invalid claims %j", async (patch) => {
    await expect(
      verifyFirebaseJwt(await token(patch), project, resolver),
    ).rejects.toThrow();
  });
  it("rejects a forged signature", async () => {
    const signed = await token();
    const parts = signed.split(".");
    parts[1] = Buffer.from(
      JSON.stringify({
        sub: "stolen-account",
        aud: project,
        iss: `https://securetoken.google.com/${project}`,
      }),
    ).toString("base64url");
    await expect(
      verifyFirebaseJwt(parts.join("."), project, resolver),
    ).rejects.toThrow();
  });
  it("never accepts emulator tokens on a public host, even with development flags", async () => {
    await expect(
      firebaseUid(
        new Request(
          "https://heckle-social.jamesbonds520.chatgpt.site/api/account",
        ),
        {
          LOCAL_DEV: "1",
          AUTH_EMULATOR: "1",
          FIREBASE_PROJECT_ID: "demo-heckle",
        },
        emulatorToken("forged"),
      ),
    ).rejects.toThrow();
    expect(
      authConfig(new Request("https://heckle.example/api/auth/config"), {
        LOCAL_DEV: "1",
        AUTH_EMULATOR: "1",
        FIREBASE_PROJECT_ID: "demo-heckle",
      }).emulator,
    ).toBe(false);
  });
});
function emulatorToken(uid: string, patch: Record<string, unknown> = {}) {
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    sub: uid,
    aud: "demo-heckle",
    iss: "https://securetoken.google.com/demo-heckle",
    iat: now,
    exp: now + 3600,
    auth_time: now,
    email: "private@example.invalid",
    name: "Private Name",
    firebase: { sign_in_provider: "password" },
    ...patch,
  };
  return (
    Buffer.from('{"alg":"none"}').toString("base64url") +
    "." +
    Buffer.from(JSON.stringify(claims)).toString("base64url") +
    "."
  );
}
let mf: Miniflare;
const alice = emulatorToken("alice"),
  bob = emulatorToken("bob");
const draft = () => ({
  id: crypto.randomUUID(),
  title: "The calendar finally gave us a break",
  body: "A meeting was cancelled and we all remembered what daylight looks like. A good day at work.",
  company: "google",
  channel: "meetings",
  mood: "win",
  options: ["Coffee first", "Close the laptop"],
});
async function call(path: string, method = "GET", body?: unknown, token = "") {
  const response = await mf.dispatchFetch("http://localhost/api" + path, {
    method,
    headers: {
      Origin: "http://localhost",
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, data: (await response.json()) as any };
}
beforeAll(async () => {
  const bundled = await build({
    entryPoints: ["worker/api.ts"],
    bundle: true,
    write: false,
    format: "esm",
    platform: "browser",
    target: "es2022",
  });
  mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script:
        bundled.outputFiles[0].text + "\nexport default {fetch:handleApi};",
      d1Databases: ["DB"],
      compatibilityDate: "2026-12-08",
      cf: false,
      bindings: {
        ADMIN_TOKEN: "account-tests-only",
        RATE_SECRET: "account-test-rate",
        LOCAL_DEV: "1",
        AUTH_EMULATOR: "1",
        FIREBASE_PROJECT_ID: "demo-heckle",
        FIREBASE_API_KEY: "demo-key",
        FIREBASE_AUTH_DOMAIN: "demo-heckle.firebaseapp.com",
        FIREBASE_APP_ID: "demo-id",
      },
    }),
  );
  const db = await mf.getD1Database("DB");
  for (const file of (await readdir("drizzle"))
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    const sql = await readFile("drizzle/" + file, "utf8");
    await db.batch(
      sql
        .split("--> statement-breakpoint")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => db.prepare(s)),
    );
  }
}, 30000);
afterAll(async () => {
  await mf?.dispose();
});
describe("private accounts and guest ownership", () => {
  it("requires a verified identity and returns only the caller’s private profile", async () => {
    expect((await call("/account")).status).toBe(401);
    expect(
      (
        await call(
          "/account",
          "GET",
          undefined,
          emulatorToken("expired", { exp: 1 }),
        )
      ).status,
    ).toBe(401);
    const guest = (await call("/session", "POST", {})).data.token;
    expect((await call("/account", "GET", undefined, guest)).status).toBe(401);
    expect(
      (await call("/account", "GET", undefined, alice)).data.profile.company,
    ).toBeNull();
    expect(
      (
        await call(
          "/account/company",
          "POST",
          { company: "google", uid: "bob" },
          alice,
        )
      ).status,
    ).toBe(200);
    expect(
      (await call("/account", "GET", undefined, alice)).data.profile.company,
    ).toBe("google");
    expect(
      (await call("/account", "GET", undefined, bob)).data.profile.company,
    ).toBeNull();
    expect(
      (
        await call(
          "/account/company",
          "POST",
          { company: "unlisted-company" },
          alice,
        )
      ).status,
    ).toBe(400);
    const profile = (await call("/account", "GET", undefined, alice)).data;
    expect(Object.keys(profile.profile).sort()).toEqual([
      "company",
      "createdAt",
      "updatedAt",
    ]);
    expect(JSON.stringify(profile)).not.toMatch(
      /private@example|Private Name|actor_hash|alice/,
    );
  });
  it("preserves cross-device ownership while denying other accounts edit access", async () => {
    const d = draft();
    const created = await call("/posts", "POST", d, alice);
    expect(created.status).toBe(201);
    const reauthenticated = emulatorToken("alice", {
      iat: Math.floor(Date.now() / 1000) - 10,
    });
    expect(
      (await call("/posts/" + d.id, "GET", undefined, reauthenticated)).data
        .post.mine,
    ).toBe(true);
    expect(
      (await call(`/posts/${d.id}/manage`, "POST", { action: "remove" }, bob))
        .status,
    ).toBe(403);
    const publicPost = (await call("/posts/" + d.id)).data.post;
    expect(publicPost.mine).toBe(false);
    expect(JSON.stringify(publicPost)).not.toMatch(
      /private@example|Private Name|actor_hash|alice/,
    );
  });
  it("atomically connects guest posts and replies, merges votes, and retires the old guest key", async () => {
    const guest = (await call("/session", "POST", {})).data.token;
    const d = draft();
    const before = (await call("/posts", "POST", d, guest)).data.post;
    const commentId = crypto.randomUUID();
    await call(
      `/posts/${d.id}/comments`,
      "POST",
      { id: commentId, body: "My calendar has finally discovered boundaries." },
      guest,
    );
    await call(`/posts/${d.id}/reaction`, "POST", { kind: "laugh" }, guest);
    await call(`/posts/${d.id}/vote`, "POST", { choice: 0 }, guest);
    await call(`/posts/${d.id}/reaction`, "POST", { kind: "cheer" }, alice);
    await call(`/posts/${d.id}/vote`, "POST", { choice: 1 }, alice);
    expect(
      (await call("/account/claim", "POST", { guestToken: guest }, alice))
        .status,
    ).toBe(200);
    expect(
      (await call("/account/claim", "POST", { guestToken: guest }, alice))
        .status,
    ).toBe(200);
    expect(
      (await call("/account/claim", "POST", { guestToken: guest }, bob)).status,
    ).toBe(409);
    const after = (await call("/posts/" + d.id, "GET", undefined, alice)).data;
    expect(after.post.mine).toBe(true);
    expect(after.post.author).toBe(before.author);
    expect(after.comments.find((c: any) => c.id === commentId).mine).toBe(true);
    expect(after.post.myReaction).toBe("cheer");
    expect(after.post.poll.total).toBe(1);
    expect(
      (await call(`/posts/${d.id}/manage`, "POST", { action: "remove" }, guest))
        .status,
    ).toBe(401);
    const reply = await call(
      `/posts/${d.id}/comments`,
      "POST",
      {
        id: crypto.randomUUID(),
        body: "Even after signing in, I kept my nickname.",
      },
      alice,
    );
    expect(reply.data.comment.author).toBe(before.author);
  });
  it("allows only one winner when two accounts claim the same guest simultaneously", async () => {
    const guest = (await call("/session", "POST", {})).data.token,
      d = draft();
    await call("/posts", "POST", d, guest);
    const result = await Promise.all(
      [alice, bob].map((t) =>
        call("/account/claim", "POST", { guestToken: guest }, t),
      ),
    );
    expect(result.map((r) => r.status).sort()).toEqual([200, 409]);
    const winner = result[0].status === 200 ? alice : bob;
    expect(
      (await call("/posts/" + d.id, "GET", undefined, winner)).data.post.mine,
    ).toBe(true);
  });
});
