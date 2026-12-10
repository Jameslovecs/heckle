import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { readFile, readdir } from "node:fs/promises";
import assert from "node:assert/strict";
const mf = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    scriptPath: "dist/server/index.js",
    compatibilityDate: "2026-12-08",
    d1Databases: ["DB"],
    bindings: {
      ADMIN_TOKEN: "build-smoke-only",
      RATE_SECRET: "build-smoke-rate-only",
    },
    cf: false,
  }),
);
try {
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
  const home = await mf.dispatchFetch(
    "https://heckle-social.jamesbonds520.chatgpt.site/",
  );
  assert.equal(home.status, 200);
  const html = await home.text();
  assert.ok(html.includes("Your unofficial break room"));
  assert.ok(html.includes("You’re in good company"));
  const js = html.match(/src="\.([^\"]+\.js)"/);
  assert.ok(js);
  assert.equal(
    (
      await mf.dispatchFetch(
        "https://heckle-social.jamesbonds520.chatgpt.site" + js[1],
      )
    ).status,
    200,
  );
  const session = await mf.dispatchFetch(
    "https://heckle-social.jamesbonds520.chatgpt.site/api/session",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    },
  );
  const { token } = await session.json();
  assert.ok(token);
  const id = crypto.randomUUID();
  const title = "My café ☕ meeting has a $& budget <script> tag";
  const posted = await mf.dispatchFetch(
    "https://heckle-social.jamesbonds520.chatgpt.site/api/posts",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({
        id,
        title,
        body: "This is a production bundle test. Unicode should stay intact in shared previews.",
        company: "everywhere",
        channel: "meetings",
        mood: "roast",
        options: [],
      }),
    },
  );
  assert.equal(posted.status, 201);
  const shared = await mf.dispatchFetch(
    "https://heckle-social.jamesbonds520.chatgpt.site/?post=" + id,
  );
  const output = await shared.text();
  assert.ok(
    output.includes(
      "<title>My café ☕ meeting has a $&amp; budget &lt;script&gt; tag · Heckle</title>",
    ),
  );
  assert.ok(
    output.includes(
      'content="My café ☕ meeting has a $&amp; budget &lt;script&gt; tag · Heckle"',
    ),
  );
  assert.equal(shared.headers.get("Cache-Control"), "no-store");
  assert.equal(
    (
      await mf.dispatchFetch(
        "https://heckle-social.jamesbonds520.chatgpt.site/missing.png",
      )
    ).status,
    404,
  );
  console.log(
    "Built Worker smoke passed: HTML, static asset, D1 posting, Unicode and escaped social metadata.",
  );
} finally {
  await mf.dispose();
}
