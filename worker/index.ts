import { handleApi, publicMetadata } from "./api";
import type { Env } from "./api";
import assets from "virtual:heckle-assets";
const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return handleApi(request, env);
    if (!["GET", "HEAD"].includes(request.method))
      return new Response("Method not allowed", { status: 405 });
    const path = url.pathname === "/" ? "/index.html" : url.pathname;
    const asset = assets[path];
    if (!asset) return new Response("Not found", { status: 404 });
    const headers = new Headers({
      "Content-Type": asset.type,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Cache-Control": path.startsWith("/assets/")
        ? "public,max-age=31536000,immutable"
        : "public,max-age=0,must-revalidate",
    });
    if (request.method === "HEAD") return new Response(null, { headers });
    if (path === "/index.html") {
      let html = new TextDecoder().decode(
        Uint8Array.from(atob(asset.base64), (c) => c.charCodeAt(0)),
      );
      const id = url.searchParams.get("post");
      if (id) {
        const meta = await publicMetadata(env, id);
        if (meta) {
          html = html
            .replace(
              /<title>.*?<\/title>/,
              () => `<title>${escape(meta.title)} · Heckle</title>`,
            )
            .replace(
              /(<meta property="og:title" content=")[^"]*("\/>)/,
              (_, a, b) => a + escape(meta.title) + " · Heckle" + b,
            )
            .replace(
              /(<meta (?:name="description"|property="og:description") content=")[^"]*("\/>)/g,
              (_, a, b) => a + escape(meta.description) + b,
            );
          headers.set("Cache-Control", "no-store");
        }
      }
      return new Response(html, { headers });
    }
    return new Response(
      Uint8Array.from(atob(asset.base64), (c) => c.charCodeAt(0)),
      { headers },
    );
  },
};
