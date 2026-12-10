import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { readFile, readdir } from "node:fs/promises";
const mf = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    scriptPath: "dist/server/index.js",
    port: 5179,
    host: "127.0.0.1",
    compatibilityDate: "2026-12-08",
    d1Databases: ["DB"],
    d1Persist: ".wrangler/preview-state",
    bindings: {
      ADMIN_TOKEN: "local-preview-moderator",
      RATE_SECRET: "local-preview-rate-key",
      LOCAL_DEV: "1",
      AUTH_EMULATOR: "1",
      FIREBASE_PROJECT_ID: "demo-heckle",
      FIREBASE_API_KEY: "demo-heckle-public-key",
      FIREBASE_AUTH_DOMAIN: "demo-heckle.firebaseapp.com",
      FIREBASE_APP_ID: "demo-heckle-local",
    },
    cf: false,
  }),
);
const db = await mf.getD1Database("DB");
await db
  .prepare("CREATE TABLE IF NOT EXISTS local_migrations(name TEXT PRIMARY KEY)")
  .run();
for (const filename of (await readdir("drizzle"))
  .filter((f) => f.endsWith(".sql"))
  .sort()) {
  if (
    await db
      .prepare("SELECT name FROM local_migrations WHERE name=?")
      .bind(filename)
      .first()
  )
    continue;
  const sql = await readFile("drizzle/" + filename, "utf8");
  await db.batch(
    sql
      .split("--> statement-breakpoint")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => db.prepare(s)),
  );
  await db
    .prepare("INSERT INTO local_migrations(name) VALUES(?)")
    .bind(filename)
    .run();
}
const seeded = await mf.dispatchFetch("http://localhost/api/admin/seed", {
  method: "POST",
  headers: {
    Authorization: "Bearer local-preview-moderator",
    "Content-Type": "application/json",
  },
  body: "{}",
});
if (!seeded.ok) throw new Error("Local setup failed.");
console.log("Production Worker preview: http://127.0.0.1:5179");
let closing = false;
async function close() {
  if (closing) return;
  closing = true;
  await mf.dispose();
  process.exit(0);
}
process.on("SIGINT", close);
process.on("SIGTERM", close);
