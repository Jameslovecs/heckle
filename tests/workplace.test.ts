import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { build } from "esbuild";
import { readFile, readdir } from "node:fs/promises";
import { validateDraft } from "../worker/validation";
import { SEED_POSTS } from "../src/workplace/editorial";
let mf: Miniflare;
const admin = "test-only-moderator-key",
  ip = "198.51.100.20";
async function call(
  path: string,
  method = "GET",
  body?: unknown,
  token = "",
  origin = "https://heckle-social.jamesbonds520.chatgpt.site",
  clientIp = ip,
) {
  const response = await mf.dispatchFetch(
    "https://heckle-social.jamesbonds520.chatgpt.site/api" + path,
    {
      method,
      headers: {
        Origin: origin,
        "CF-Connecting-IP": clientIp,
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
  );
  const data =
    response.status === 204 ? null : ((await response.json()) as any);
  return { status: response.status, headers: response.headers, data };
}
async function guest(clientIp = ip) {
  const r = await call("/session", "POST", {}, "", undefined, clientIp);
  expect(r.status).toBe(201);
  return r.data.token as string;
}
const draft = (extra: Record<string, unknown> = {}) => ({
  id: crypto.randomUUID(),
  title: "The meeting that became an email",
  body: "We cancelled the meeting and sent three bullet points. A historic win for calendars everywhere.",
  company: "everywhere",
  channel: "meetings",
  mood: "roast",
  options: [],
  ...extra,
});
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
      bindings: { ADMIN_TOKEN: admin, RATE_SECRET: "test-only-salt" },
      cf: false,
    }),
  );
  const db = await mf.getD1Database("DB");
  const sql = (
    await Promise.all(
      (await readdir("drizzle"))
        .filter((f) => f.endsWith(".sql"))
        .sort()
        .map((f) => readFile("drizzle/" + f, "utf8")),
    )
  ).join("\n--> statement-breakpoint\n");
  await db.batch(
    sql
      .split("--> statement-breakpoint")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => db.prepare(s)),
  );
}, 30000);
afterAll(async () => {
  await mf?.dispose();
});
describe("shared anonymous workplace community", () => {
  it("seeds labelled fictional content only through a protected, idempotent action", async () => {
    expect((await call("/admin/seed", "POST", {})).status).toBe(401);
    const first = await call("/admin/seed", "POST", {}, admin);
    expect(first.status).toBe(200);
    expect(first.data.inserted).toBe(SEED_POSTS.length);
    expect((await call("/admin/seed", "POST", {}, admin)).data.inserted).toBe(
      0,
    );
    const feed = await call("/feed");
    expect(feed.data.total).toBe(SEED_POSTS.length);
    expect(
      feed.data.posts.every(
        (p: any) =>
          p.source === "editorial" &&
          !p.mine &&
          Object.values(p.reactions).every((n) => n === 0),
      ),
    ).toBe(true);
  });
  it("shares posts across visitors while protecting author editing and removal", async () => {
    const owner = await guest(),
      other = await guest(),
      d = draft();
    const created = await call("/posts", "POST", d, owner);
    expect(created.status).toBe(201);
    expect(created.data.post.mine).toBe(true);
    const publicPost = await call("/posts/" + d.id);
    expect(publicPost.status).toBe(200);
    expect(publicPost.data.post.mine).toBe(false);
    expect(JSON.stringify(publicPost.data)).not.toMatch(
      /author_hash|token_hash/,
    );
    expect(
      (
        await call(
          "/posts/" + d.id + "/manage",
          "POST",
          { action: "edit", ...d, title: "Updated title from someone else" },
          other,
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await call(
          "/posts/" + d.id + "/manage",
          "POST",
          {
            action: "edit",
            ...d,
            title: "The cancelled meeting appreciation society",
          },
          owner,
        )
      ).data.post.title,
    ).toContain("appreciation");
    expect(
      (
        await call(
          "/posts/" + d.id + "/manage",
          "POST",
          { action: "remove" },
          owner,
        )
      ).data.post.status,
    ).toBe("removed");
    expect((await call("/posts/" + d.id)).status).toBe(404);
    expect(
      (await call("/feed?mine=1", "GET", undefined, owner)).data.posts.some(
        (p: any) => p.id === d.id && p.status === "removed",
      ),
    ).toBe(true);
    expect(
      (
        await call(
          "/posts/" + d.id + "/manage",
          "POST",
          { action: "restore" },
          owner,
        )
      ).data.post.status,
    ).toBe("published");
  });
  it("retries a post without creating duplicates", async () => {
    const token = await guest(),
      d = draft();
    await call("/posts", "POST", d, token);
    const retry = await call("/posts", "POST", d, token);
    expect(retry.status).toBe(200);
    expect(retry.data.post.id).toBe(d.id);
    expect(
      (await call("/feed?mine=1", "GET", undefined, token)).data.posts,
    ).toHaveLength(1);
  });
  it("uses one replaceable reaction per visitor and real cross-visitor counts", async () => {
    const a = await guest(),
      b = await guest(),
      id = "desk-ownership";
    expect(
      (await call("/posts/" + id + "/reaction", "POST", { kind: "laugh" }, a))
        .data.post.reactions.laugh,
    ).toBe(1);
    expect(
      (await call("/posts/" + id + "/reaction", "POST", { kind: "laugh" }, a))
        .data.post.reactions.laugh,
    ).toBe(1);
    await call("/posts/" + id + "/reaction", "POST", { kind: "same" }, a);
    let r = await call(
      "/posts/" + id + "/reaction",
      "POST",
      { kind: "same" },
      b,
    );
    expect(r.data.post.reactions).toEqual({ laugh: 0, same: 2, cheer: 0 });
    r = await call("/posts/" + id + "/reaction", "POST", { kind: null }, a);
    expect(r.data.post.reactions.same).toBe(1);
    expect(r.data.post.myReaction).toBe(null);
  });
  it("records, changes and removes poll votes without double counting", async () => {
    const token = await guest(),
      d = draft({ options: ["Cancel the meeting", "Send an email"] });
    await call("/posts", "POST", d, token);
    let r = await call(
      "/posts/" + d.id + "/vote",
      "POST",
      { choice: 0 },
      token,
    );
    expect(r.data.post.poll).toMatchObject({
      total: 1,
      counts: [1, 0],
      myVote: 0,
    });
    r = await call("/posts/" + d.id + "/vote", "POST", { choice: 1 }, token);
    expect(r.data.post.poll).toMatchObject({
      total: 1,
      counts: [0, 1],
      myVote: 1,
    });
    expect(
      (await call("/posts/" + d.id + "/vote", "POST", { choice: 4 }, token))
        .status,
    ).toBe(400);
    r = await call("/posts/" + d.id + "/vote", "POST", { choice: null }, token);
    expect(r.data.post.poll.total).toBe(0);
  });
  it("shares replies and keeps a stable nickname within a thread", async () => {
    const token = await guest(),
      d = draft();
    const p = await call("/posts", "POST", d, token);
    const reply = {
      id: crypto.randomUUID(),
      body: "Three bullet points. A promotion for the bullet points.",
    };
    const result = await call(
      "/posts/" + d.id + "/comments",
      "POST",
      reply,
      token,
    );
    expect(result.status).toBe(201);
    expect(result.data.comment.author).toBe(p.data.post.author);
    await call("/posts/" + d.id + "/comments", "POST", reply, token);
    expect((await call("/posts/" + d.id)).data.post.commentCount).toBe(1);
    expect(
      (
        await call(
          "/comments/" + reply.id + "/manage",
          "POST",
          { action: "remove" },
          token,
        )
      ).status,
    ).toBe(200);
    expect((await call("/posts/" + d.id)).data.comments).toHaveLength(0);
    await call(
      "/comments/" + reply.id + "/manage",
      "POST",
      { action: "restore" },
      token,
    );
    expect((await call("/posts/" + d.id)).data.post.commentCount).toBe(1);
  });
  it("filters company boards, bookmarks, search literals and paginated results", async () => {
    const google = await call("/feed?company=google");
    expect(google.data.posts.every((p: any) => p.company === "google")).toBe(
      true,
    );
    const boards = await call("/feed?companies=google,amazon");
    expect(
      boards.data.posts.every((p: any) =>
        ["google", "amazon"].includes(p.company),
      ),
    ).toBe(true);
    const empty = await call("/feed?ids=empty");
    expect(empty.data.posts).toEqual([]);
    const search = await call("/feed?q=" + encodeURIComponent("%' OR 1=1 --"));
    expect(search.status).toBe(200);
    expect(search.data.total).toBe(0);
    const a = await call("/feed"),
      b = await call("/feed?offset=" + a.data.nextOffset);
    expect(
      a.data.posts.some((p: any) =>
        b.data.posts.some((q: any) => q.id === p.id),
      ),
    ).toBe(false);
  });
  it("holds multiply reported posts and lets a moderator resolve the queue", async () => {
    const id = "desk-ownership";
    const reporters = await Promise.all([
      guest("198.51.100.31"),
      guest("198.51.100.32"),
      guest("198.51.100.33"),
    ]);
    for (const token of reporters)
      expect(
        (
          await call(
            "/reports",
            "POST",
            { id, kind: "post", reason: "Personal details in this story" },
            token,
          )
        ).status,
      ).toBe(200);
    expect((await call("/posts/" + id)).status).toBe(404);
    const queue = await call("/admin/reports", "GET", undefined, admin);
    expect(queue.data.reports.find((r: any) => r.target_id === id).count).toBe(
      3,
    );
    expect(
      (
        await call(
          "/admin/moderate",
          "POST",
          { id, kind: "post", action: "restore" },
          admin,
        )
      ).status,
    ).toBe(200);
    expect((await call("/posts/" + id)).status).toBe(200);
    expect(
      (await call("/admin/reports", "GET", undefined, admin)).data.reports,
    ).toHaveLength(0);
    await call(
      "/admin/moderate",
      "POST",
      { id, kind: "post", action: "hold" },
      admin,
    );
    expect(
      (await call("/admin/reports", "GET", undefined, admin)).data.reports.find(
        (r: any) => r.target_id === id,
      ),
    ).toMatchObject({ status: "held", count: 0 });
    await call(
      "/admin/moderate",
      "POST",
      { id, kind: "post", action: "restore" },
      admin,
    );
    expect((await call("/posts/" + id)).status).toBe(200);
  });
  it("rejects cross-origin writes and supports the public GitHub mirror", async () => {
    expect(
      (await call("/session", "POST", {}, "", "https://unrelated.example"))
        .status,
    ).toBe(403);
    const preflight = await call(
      "/feed",
      "OPTIONS",
      undefined,
      "",
      "https://jameslovecs.github.io",
    );
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("Access-Control-Allow-Origin")).toBe(
      "https://jameslovecs.github.io",
    );
    expect((await call("/posts", "POST", draft())).status).toBe(401);
  });
  it("bounds session creation to slow down anonymous abuse", async () => {
    let last;
    for (let i = 0; i < 13; i++)
      last = await call("/session", "POST", {}, "", undefined, "198.51.100.99");
    expect(last!.status).toBe(429);
  });
});
describe("community input boundaries", () => {
  it("validates the original editorial catalog against the same post rules", () => {
    for (const p of SEED_POSTS)
      expect(() =>
        validateDraft({ ...p, options: p.options ?? [] }),
      ).not.toThrow();
  });
  it("accepts ordinary profanity, Unicode, and literal markup as text", () => {
    const d = draft({
      body: "This damn calendar sent me <script>alert(1)</script> and a café invitation ☕.",
    });
    expect(validateDraft(d).body).toBe(d.body);
  });
  it.each([
    { body: "Contact me at boss@example.com about that report." },
    { body: "My manager lives at 1234 Example Street. What a story." },
    { body: "I will hurt my boss because the meeting was long." },
    { options: ["One", "one"] },
    { company: "not-a-board" },
    { body: "short" },
  ])("rejects unsuitable or malformed content: %j", (patch) => {
    expect(() => validateDraft(draft(patch))).toThrow();
  });
});
