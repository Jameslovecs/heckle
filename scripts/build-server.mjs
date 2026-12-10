import { build } from "esbuild";
import { readdir, readFile, mkdir, cp, writeFile } from "node:fs/promises";
import { join, extname } from "node:path";
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain",
};
const assets = {};
async function walk(dir, prefix = "") {
  for (const f of await readdir(dir, { withFileTypes: true })) {
    const key = prefix + "/" + f.name;
    if (f.isDirectory()) await walk(join(dir, f.name), key);
    else
      assets[key] = {
        type: types[extname(f.name)] ?? "application/octet-stream",
        base64: (await readFile(join(dir, f.name))).toString("base64"),
      };
  }
}
await walk("dist/client");
await mkdir("dist/server", { recursive: true });
await mkdir("dist/.openai", { recursive: true });
await build({
  entryPoints: ["worker/index.ts"],
  outfile: "dist/server/index.js",
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  minify: true,
  plugins: [
    {
      name: "embedded-assets",
      setup(b) {
        b.onResolve({ filter: /^virtual:heckle-assets$/ }, () => ({
          path: "assets",
          namespace: "embedded",
        }));
        b.onLoad({ filter: /.*/, namespace: "embedded" }, () => ({
          contents: "export default " + JSON.stringify(assets),
          loader: "js",
        }));
      },
    },
  ],
});
await cp(".openai/hosting.json", "dist/.openai/hosting.json");
await cp("drizzle", "dist/.openai/drizzle", { recursive: true });
await writeFile(
  "dist/server/wrangler.json",
  JSON.stringify(
    {
      name: "heckle-workplace",
      main: "index.js",
      compatibility_date: "2026-12-08",
      d1_databases: [
        {
          binding: "DB",
          database_name: "heckle-local",
          database_id: "00000000-0000-4000-8000-000000000000",
        },
      ],
    },
    null,
    2,
  ),
);
console.log(
  "Built the community Worker and " +
    Object.keys(assets).length +
    " embedded static assets.",
);
