import { build } from "esbuild";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { createServer } from "vite";
import { readFile, readdir } from "node:fs/promises";
const bundled = await build({
  entryPoints: ["worker/api.ts"],
  bundle: true,
  write: false,
  format: "esm",
  platform: "browser",
  target: "es2022",
});
const script =
  bundled.outputFiles[0].text + "\nexport default {fetch:handleApi};";
const mf = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    script,
    port: 8787,
    host: "127.0.0.1",
    compatibilityDate: "2026-12-08",
    d1Databases: ["DB"],
    d1Persist: ".wrangler/state",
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
const seedResponse = await mf.dispatchFetch("http://localhost/api/admin/seed", {
  method: "POST",
  headers: {
    Authorization: "Bearer local-preview-moderator",
    "Content-Type": "application/json",
  },
  body: "{}",
});
if (!seedResponse.ok)
  throw new Error(
    "Local editorial setup failed: " + (await seedResponse.text()),
  );
const server = await createServer();
await server.listen();
server.printUrls();
console.log("Shared local database ready. API: http://127.0.0.1:8787");
let closing = false;
async function close() {
  if (closing) return;
  closing = true;
  await server.close();
  await mf.dispose();
  process.exit(0);
}
process.on("SIGINT", close);
process.on("SIGTERM", close);
