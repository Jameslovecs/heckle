import { authConfig, firebaseUid, type AuthEnv } from "./auth";
import { COMPANIES } from "../src/workplace/catalog";
import { SEED_POSTS } from "../src/workplace/editorial";
import type { Comment, Post, Reaction } from "../src/workplace/types";
import {
  ApiError,
  checkContent,
  field,
  isId,
  validateDraft,
} from "./validation";
export interface Statement {
  bind(...values: unknown[]): Statement;
  first<T = Record<string, unknown>>(column?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes?: number } }>;
}
export interface Database {
  prepare(sql: string): Statement;
  batch<T = Record<string, unknown>>(
    statements: Statement[],
  ): Promise<{ results: T[]; meta: { changes?: number } }[]>;
}
export interface Env extends AuthEnv {
  DB: Database;
  ADMIN_TOKEN: string;
  RATE_SECRET: string;
  LOCAL_DEV?: string;
}
interface Row {
  id: string;
  title: string;
  body: string;
  company: string;
  channel: string;
  mood: Post["mood"];
  source: Post["source"];
  author_hash: string | null;
  author: string;
  created_at: number;
  updated_at: number;
  status: Post["status"];
  moderation_hold: number;
  poll_options: string | null;
}
interface CommentRow {
  id: string;
  post_id: string;
  body: string;
  author_hash: string | null;
  author: string;
  source: Comment["source"];
  created_at: number;
  status: Comment["status"];
  moderation_hold: number;
}
const encoder = new TextEncoder();
const PRIMARY = "https://heckle-social.jamesbonds520.chatgpt.site";
const MIRROR = "https://jameslovecs.github.io";
export async function digest(text: string) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(text))),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
}
function nickname(hash: string, postId: string) {
  const adjectives = [
    "Quiet",
    "Unmuted",
    "Tiny",
    "Cosmic",
    "Sleepy",
    "Decaf",
    "Sunny",
    "Secret",
    "Wobbly",
    "Polite",
    "Brave",
    "Mild",
  ];
  const nouns = [
    "Badger",
    "Mango",
    "Otter",
    "Stapler",
    "Pigeon",
    "Cactus",
    "Noodle",
    "Waffle",
    "Koala",
    "Peach",
    "Goose",
    "Toaster",
  ];
  let n = 2166136261;
  for (const c of hash + postId) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  n >>>= 0;
  return `${adjectives[n % adjectives.length]}${nouns[Math.floor(n / 12) % nouns.length]}${(n >>> 16).toString(16).slice(0, 3)}`;
}
async function threadNickname(env: Env, hash: string, postId: string) {
  const original = await env.DB.prepare(
    "SELECT author FROM (SELECT author,0 AS priority,created_at FROM posts WHERE id=? AND author_hash=? UNION ALL SELECT author,1 AS priority,created_at FROM comments WHERE post_id=? AND author_hash=?) ORDER BY priority,created_at LIMIT 1",
  )
    .bind(postId, hash, postId, hash)
    .first<{ author: string }>();
  return original?.author ?? nickname(hash, postId);
}
function originAllowed(origin: string, request: Request, env: Env) {
  if ([PRIMARY, MIRROR, new URL(request.url).origin].includes(origin))
    return true;
  return (
    env.LOCAL_DEV === "1" &&
    /^http:\/\/(?:127\.0\.0\.1|localhost):\d+$/.test(origin)
  );
}
function headers(request: Request, env: Env) {
  const h = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    Vary: "Origin",
  });
  const origin = request.headers.get("Origin");
  if (origin && originAllowed(origin, request, env)) {
    h.set("Access-Control-Allow-Origin", origin);
    h.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    h.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
  }
  return h;
}
async function jsonBody(request: Request): Promise<Record<string, unknown>> {
  if (!request.headers.get("Content-Type")?.includes("application/json"))
    throw new ApiError(415, "Send JSON content.");
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError(400, "A request body is required.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 12000) {
      await reader.cancel();
      throw new ApiError(413, "This post is too large.");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, at);
    at += chunk.length;
  }
  try {
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!data || typeof data !== "object" || Array.isArray(data)) throw 0;
    return data;
  } catch {
    throw new ApiError(400, "The request could not be read.");
  }
}
async function actor(
  request: Request,
  env: Env,
  required = false,
): Promise<string | null> {
  const token =
    request.headers.get("Authorization")?.replace(/^Bearer /, "") ?? "";
  if (token.includes(".")) {
    const uid = await firebaseUid(request, env, token);
    const hash = await digest(`firebase:${env.FIREBASE_PROJECT_ID}:${uid}`);
    const existing = await env.DB.prepare(
      "SELECT actor_hash FROM accounts WHERE actor_hash=?",
    )
      .bind(hash)
      .first();
    if (!existing) {
      const now = Date.now();
      await env.DB.batch([
        env.DB.prepare(
          "INSERT OR IGNORE INTO actors(token_hash,created_at) VALUES(?,?)",
        ).bind(hash, now),
        env.DB.prepare(
          "INSERT OR IGNORE INTO accounts(actor_hash,created_at,updated_at) VALUES(?,?,?)",
        ).bind(hash, now, now),
      ]);
    }
    return hash;
  }
  if (!/^[a-f0-9]{64}$/.test(token)) {
    if (required)
      throw new ApiError(401, "Your anonymous session needs to be refreshed.");
    return null;
  }
  const hash = await digest(token),
    row = await env.DB.prepare(
      "SELECT token_hash FROM actors WHERE token_hash=? AND NOT EXISTS (SELECT 1 FROM guest_claims WHERE guest_hash=actors.token_hash)",
    )
      .bind(hash)
      .first();
  if (!row && required)
    throw new ApiError(401, "Your anonymous session needs to be refreshed.");
  return row ? hash : null;
}
async function limit(env: Env, key: string, max: number, seconds = 3600) {
  const now = Math.floor(Date.now() / 1000),
    bucket = Math.floor(now / seconds),
    expires = (bucket + 1) * seconds;
  const rows = await env.DB.batch<{ count: number }>([
    env.DB.prepare(
      "INSERT INTO rate_limits(key,count,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count",
    ).bind(`${key}:${bucket}`, expires),
    env.DB.prepare("DELETE FROM rate_limits WHERE expires_at < ?").bind(
      now - 3600,
    ),
  ]);
  if ((rows[0].results[0]?.count ?? 1) > max)
    throw new ApiError(
      429,
      "Take a short coffee break. You’ve reached the posting limit for now.",
    );
}
async function ipKey(request: Request, env: Env) {
  if (!env.RATE_SECRET)
    throw new ApiError(
      503,
      "Posting is being configured. Please try again shortly.",
    );
  return digest(
    env.RATE_SECRET +
      ":" +
      new Date().toISOString().slice(0, 10) +
      ":" +
      (request.headers.get("CF-Connecting-IP") ?? "local-preview"),
  );
}
async function requireAdmin(request: Request, env: Env) {
  const token =
    request.headers.get("Authorization")?.replace(/^Bearer /, "") ?? "";
  if (!env.ADMIN_TOKEN || token.length > 256)
    throw new ApiError(401, "Moderator access required.");
  const a = await digest(token),
    b = await digest(env.ADMIN_TOKEN);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  if (diff) throw new ApiError(401, "Moderator access required.");
}
async function rowById(env: Env, id: string, who: string | null = null) {
  if (!isId(id)) throw new ApiError(404, "This post is not available.");
  const row = await env.DB.prepare(
    "SELECT * FROM posts WHERE id=? AND (status='published' OR author_hash=?)",
  )
    .bind(id, who ?? "")
    .first<Row>();
  if (!row)
    throw new ApiError(404, "This post is unavailable or under review.");
  return row;
}
async function publicRow(env: Env, id: string) {
  const r = await rowById(env, id);
  if (r.status !== "published")
    throw new ApiError(404, "This post is not available.");
  return r;
}
async function hydrate(
  env: Env,
  rows: Row[],
  who: string | null,
): Promise<Post[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id),
    marks = ids.map(() => "?").join(",");
  const [reactions, votes, comments] = await Promise.all([
    env.DB.prepare(
      `SELECT post_id,kind,COUNT(*) AS count,MAX(CASE WHEN actor_hash=? THEN 1 ELSE 0 END) AS mine FROM reactions WHERE post_id IN (${marks}) GROUP BY post_id,kind`,
    )
      .bind(who ?? "", ...ids)
      .all<{ post_id: string; kind: Reaction; count: number; mine: number }>(),
    env.DB.prepare(
      `SELECT post_id,choice,COUNT(*) AS count,MAX(CASE WHEN actor_hash=? THEN 1 ELSE 0 END) AS mine FROM votes WHERE post_id IN (${marks}) GROUP BY post_id,choice`,
    )
      .bind(who ?? "", ...ids)
      .all<{ post_id: string; choice: number; count: number; mine: number }>(),
    env.DB.prepare(
      `SELECT post_id,COUNT(*) AS count FROM comments WHERE status='published' AND post_id IN (${marks}) GROUP BY post_id`,
    )
      .bind(...ids)
      .all<{ post_id: string; count: number }>(),
  ]);
  return rows.map((r) => {
    const rs = reactions.results.filter((x) => x.post_id === r.id),
      vs = votes.results.filter((x) => x.post_id === r.id),
      options: string[] | null = r.poll_options
        ? JSON.parse(r.poll_options)
        : null;
    return {
      id: r.id,
      title: r.title,
      body: r.body,
      company: r.company,
      channel: r.channel,
      mood: r.mood,
      source: r.source,
      author: r.author,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      status: r.status,
      mine: r.author_hash === who && who !== null,
      reactions: {
        laugh: rs.find((x) => x.kind === "laugh")?.count ?? 0,
        same: rs.find((x) => x.kind === "same")?.count ?? 0,
        cheer: rs.find((x) => x.kind === "cheer")?.count ?? 0,
      },
      myReaction: rs.find((x) => x.mine)?.kind ?? null,
      commentCount:
        comments.results.find((x) => x.post_id === r.id)?.count ?? 0,
      poll: options
        ? {
            options,
            counts: options.map(
              (_, i) => vs.find((x) => x.choice === i)?.count ?? 0,
            ),
            myVote: vs.find((x) => x.mine)?.choice ?? null,
            total: vs.reduce((n, v) => n + v.count, 0),
          }
        : null,
    };
  });
}
function mapComment(r: CommentRow, who: string | null): Comment {
  return {
    id: r.id,
    postId: r.post_id,
    body: r.body,
    author: r.author,
    createdAt: r.created_at,
    mine: who !== null && r.author_hash === who,
    status: r.status,
    source: r.source,
  };
}
const offsetOf = (s: string | null) =>
  Math.min(100000, Math.max(0, Number.parseInt(s ?? "0", 10) || 0));
async function seed(env: Env) {
  const now = Date.now();
  let count = 0;
  for (const [i, p] of SEED_POSTS.entries()) {
    const result = await env.DB.prepare(
      "INSERT OR IGNORE INTO posts(id,title,body,company,channel,mood,source,author,created_at,updated_at,poll_options) VALUES(?,?,?,?,?,?,'editorial','Heckle desk',?,?,?)",
    )
      .bind(
        p.id,
        p.title,
        p.body,
        p.company,
        p.channel,
        p.mood,
        now - i,
        now,
        p.options ? JSON.stringify(p.options) : null,
      )
      .run();
    count += result.meta.changes ?? 0;
    for (const [j, text] of (p.comments ?? []).entries())
      await env.DB.prepare(
        "INSERT OR IGNORE INTO comments(id,post_id,body,author,source,created_at) VALUES(?,?,?,'Heckle desk','editorial',?)",
      )
        .bind(`${p.id}-reply-${j}`, p.id, text, now + j)
        .run();
  }
  return { inserted: count };
}
export async function handleApi(request: Request, env: Env): Promise<Response> {
  const h = headers(request, env);
  const reply = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), { status, headers: h });
  try {
    if (!env.DB)
      throw new ApiError(
        503,
        "The community is starting up. Please try again shortly.",
      );
    const origin = request.headers.get("Origin");
    if (origin && !originAllowed(origin, request, env))
      throw new ApiError(403, "This origin is not allowed.");
    if (request.method === "OPTIONS")
      return new Response(null, { status: 204, headers: h });
    if (!["GET", "POST"].includes(request.method))
      throw new ApiError(405, "This method is not supported.");
    const url = new URL(request.url),
      path = url.pathname.replace(/\/$/, "");
    if (path === "/api/health")
      return reply({ ok: true, product: "Heckle workplace", version: 2 });
    if (path === "/api/session" && request.method === "POST") {
      await jsonBody(request);
      await limit(env, "session:" + (await ipKey(request, env)), 12);
      const token = Array.from(
        crypto.getRandomValues(new Uint8Array(32)),
        (x) => x.toString(16).padStart(2, "0"),
      ).join("");
      await env.DB.prepare(
        "INSERT INTO actors(token_hash,created_at) VALUES(?,?)",
      )
        .bind(await digest(token), Date.now())
        .run();
      return reply({ token }, 201);
    }
    if (path.startsWith("/api/admin")) {
      await requireAdmin(request, env);
      if (path === "/api/admin/seed" && request.method === "POST") {
        await jsonBody(request);
        return reply(await seed(env));
      }
      if (path === "/api/admin/reports" && request.method === "GET") {
        const rows = await env.DB.prepare(
          "SELECT target_kind,target_id,COUNT(*) AS count,GROUP_CONCAT(DISTINCT reason) AS reasons,MAX(created_at) AS created_at FROM reports WHERE status='open' GROUP BY target_kind,target_id ORDER BY created_at DESC LIMIT 100",
        ).all<{
          target_kind: string;
          target_id: string;
          count: number;
          reasons: string;
          created_at: number;
        }>();
        const items = await Promise.all(
          rows.results.map(async (r) => {
            const table = r.target_kind === "post" ? "posts" : "comments";
            const item = await env.DB.prepare(
              `SELECT body,status,${table === "posts" ? "title" : "post_id"} FROM ${table} WHERE id=?`,
            )
              .bind(r.target_id)
              .first();
            return { ...r, ...item };
          }),
        );
        const [heldPosts, heldComments] = await Promise.all([
          env.DB.prepare(
            "SELECT id AS target_id,'post' AS target_kind,title,body,status FROM posts WHERE status='held' ORDER BY updated_at DESC LIMIT 100",
          ).all(),
          env.DB.prepare(
            "SELECT id AS target_id,'comment' AS target_kind,post_id,body,status FROM comments WHERE status='held' ORDER BY created_at DESC LIMIT 100",
          ).all(),
        ]);
        const seen = new Set(
          items.map((r) => r.target_kind + ":" + r.target_id),
        );
        const held = [...heldPosts.results, ...heldComments.results]
          .filter(
            (r) => !seen.has(String(r.target_kind) + ":" + String(r.target_id)),
          )
          .map((r) => ({
            ...r,
            count: 0,
            reasons: "Held by moderation. Earlier reports resolved.",
          }));
        return reply({ reports: [...items, ...held] });
      }
      if (path === "/api/admin/moderate" && request.method === "POST") {
        const b = await jsonBody(request);
        if (
          !isId(b.id) ||
          !["post", "comment"].includes(String(b.kind)) ||
          !["hold", "restore"].includes(String(b.action))
        )
          throw new ApiError(400, "Choose a target and action.");
        const table = b.kind === "post" ? "posts" : "comments";
        await env.DB.batch([
          env.DB.prepare(
            `UPDATE ${table} SET status=?,moderation_hold=? WHERE id=?`,
          ).bind(
            b.action === "hold" ? "held" : "published",
            b.action === "hold" ? 1 : 0,
            b.id,
          ),
          env.DB.prepare(
            "UPDATE reports SET status='resolved' WHERE target_id=? AND target_kind=?",
          ).bind(b.id, b.kind),
        ]);
        return reply({ ok: true });
      }
      throw new ApiError(404, "Moderator action not found.");
    }
    if (path === "/api/auth/config" && request.method === "GET")
      return reply(authConfig(request, env));
    const who = await actor(request, env, request.method === "POST");
    if (path === "/api/account" || path.startsWith("/api/account/")) {
      const profile = who
        ? await env.DB.prepare(
            "SELECT company,created_at AS createdAt,updated_at AS updatedAt FROM accounts WHERE actor_hash=?",
          )
            .bind(who)
            .first<{
              company: string | null;
              createdAt: number;
              updatedAt: number;
            }>()
        : null;
      if (!profile) throw new ApiError(401, "Sign in to manage your account.");
      if (path === "/api/account" && request.method === "GET")
        return reply({ profile });
      if (path === "/api/account/company" && request.method === "POST") {
        const body = await jsonBody(request);
        if (!COMPANIES.some((c) => c.id === body.company))
          throw new ApiError(400, "Choose a company from the list.");
        await limit(env, "profile:" + who, 30);
        const now = Date.now();
        await env.DB.prepare(
          "UPDATE accounts SET company=?,updated_at=? WHERE actor_hash=?",
        )
          .bind(body.company, now, who)
          .run();
        return reply({
          profile: { ...profile, company: body.company, updatedAt: now },
        });
      }
      if (path === "/api/account/claim" && request.method === "POST") {
        const body = await jsonBody(request);
        if (
          typeof body.guestToken !== "string" ||
          !/^[a-f0-9]{64}$/.test(body.guestToken)
        )
          throw new ApiError(
            400,
            "This browser has no guest session to connect.",
          );
        await limit(env, "claim:" + who, 20);
        const guest = await digest(body.guestToken);
        if (
          !(await env.DB.prepare(
            "SELECT token_hash FROM actors WHERE token_hash=?",
          )
            .bind(guest)
            .first())
        )
          throw new ApiError(404, "This guest session is no longer available.");
        // Every transfer is conditional on winning the unique claim inside this atomic batch.
        const guard =
          "EXISTS (SELECT 1 FROM guest_claims WHERE guest_hash=? AND account_hash=?)";
        await env.DB.batch([
          env.DB.prepare(
            "INSERT OR IGNORE INTO guest_claims(guest_hash,account_hash,claimed_at) VALUES(?,?,?)",
          ).bind(guest, who, Date.now()),
          ...["posts", "comments"].map((table) =>
            env.DB.prepare(
              `UPDATE ${table} SET author_hash=? WHERE author_hash=? AND ${guard}`,
            ).bind(who, guest, guest, who),
          ),
          ...[
            {
              table: "reactions",
              columns: "post_id,actor_hash,kind",
              select: "post_id,?,kind",
            },
            {
              table: "votes",
              columns: "post_id,actor_hash,choice",
              select: "post_id,?,choice",
            },
            {
              table: "reports",
              columns:
                "target_kind,target_id,actor_hash,reason,created_at,status",
              select: "target_kind,target_id,?,reason,created_at,status",
            },
          ].flatMap(({ table, columns, select }) => [
            env.DB.prepare(
              `INSERT OR IGNORE INTO ${table}(${columns}) SELECT ${select} FROM ${table} WHERE actor_hash=? AND ${guard}`,
            ).bind(who, guest, guest, who),
            env.DB.prepare(
              `DELETE FROM ${table} WHERE actor_hash=? AND ${guard}`,
            ).bind(guest, guest, who),
          ]),
        ]);
        const claimed = await env.DB.prepare(
          "SELECT account_hash FROM guest_claims WHERE guest_hash=?",
        )
          .bind(guest)
          .first<{ account_hash: string }>();
        if (claimed?.account_hash !== who)
          throw new ApiError(
            409,
            "These guest posts are already connected to another account.",
          );
        return reply({ ok: true });
      }
      throw new ApiError(404, "Account action not found.");
    }
    if (path === "/api/feed" && request.method === "GET") {
      const conditions: string[] = [],
        args: unknown[] = [];
      const mine = url.searchParams.get("mine") === "1";
      if (mine) {
        if (!who) return reply({ posts: [], nextOffset: null, total: 0 });
        conditions.push("author_hash=?");
        args.push(who);
      } else conditions.push("status='published'");
      for (const key of ["company", "channel", "mood"]) {
        const value = url.searchParams.get(key);
        if (value && value !== "all") {
          conditions.push(`${key}=?`);
          args.push(value.slice(0, 60));
        }
      }
      const boards = url.searchParams.get("companies");
      if (boards) {
        const ids = boards
          .split(",")
          .filter((v) => /^[a-z-]{1,40}$/.test(v))
          .slice(0, 20);
        if (ids.length) {
          conditions.push(`company IN (${ids.map(() => "?").join(",")})`);
          args.push(...ids);
        }
      }
      const q = url.searchParams.get("q")?.trim().slice(0, 100);
      if (q) {
        conditions.push(
          "(title LIKE ? ESCAPE '\\' OR body LIKE ? ESCAPE '\\')",
        );
        const match = "%" + q.replace(/[\\%_]/g, "\\$&") + "%";
        args.push(match, match);
      }
      const saved = url.searchParams.get("ids");
      if (saved) {
        const ids = saved.split(",").filter(isId).slice(0, 80);
        if (!ids.length)
          return reply({ posts: [], nextOffset: null, total: 0 });
        conditions.push(`id IN (${ids.map(() => "?").join(",")})`);
        args.push(...ids);
      }
      const where = conditions.join(" AND "),
        sort = url.searchParams.get("sort"),
        offset = offsetOf(url.searchParams.get("offset"));
      const order =
        sort === "relatable"
          ? "(SELECT COUNT(*) FROM reactions WHERE post_id=posts.id AND kind='same') DESC,created_at DESC"
          : sort === "laughs"
            ? "(SELECT COUNT(*) FROM reactions WHERE post_id=posts.id AND kind='laugh') DESC,created_at DESC"
            : "created_at DESC";
      const [rows, total] = await Promise.all([
        env.DB.prepare(
          `SELECT * FROM posts WHERE ${where} ORDER BY ${order} LIMIT 21 OFFSET ?`,
        )
          .bind(...args, offset)
          .all<Row>(),
        env.DB.prepare(`SELECT COUNT(*) AS total FROM posts WHERE ${where}`)
          .bind(...args)
          .first<{ total: number }>(),
      ]);
      return reply({
        posts: await hydrate(env, rows.results.slice(0, 20), who),
        nextOffset: rows.results.length > 20 ? offset + 20 : null,
        total: total?.total ?? 0,
      });
    }
    if (path === "/api/posts" && request.method === "POST") {
      const d = validateDraft(await jsonBody(request));
      const existing = await env.DB.prepare(
        "SELECT author_hash FROM posts WHERE id=?",
      )
        .bind(d.id)
        .first<{ author_hash: string }>();
      if (existing) {
        if (existing.author_hash !== who)
          throw new ApiError(409, "That draft ID is already in use.");
        return reply({
          post: (await hydrate(env, [await rowById(env, d.id, who)], who))[0],
        });
      }
      await limit(env, "post:" + who, 6);
      await limit(env, "post-ip:" + (await ipKey(request, env)), 18);
      const now = Date.now();
      await env.DB.prepare(
        "INSERT INTO posts(id,title,body,company,channel,mood,source,author_hash,author,created_at,updated_at,poll_options) VALUES(?,?,?,?,?,?,'community',?,?,?,?,?)",
      )
        .bind(
          d.id,
          d.title,
          d.body,
          d.company,
          d.channel,
          d.mood,
          who,
          nickname(who!, d.id),
          now,
          now,
          d.options.length ? JSON.stringify(d.options) : null,
        )
        .run();
      return reply(
        { post: (await hydrate(env, [await rowById(env, d.id, who)], who))[0] },
        201,
      );
    }
    const match = path.match(
      /^\/api\/posts\/([a-zA-Z0-9-]+)(?:\/(comments|reaction|vote|manage))?$/,
    );
    if (match) {
      const [, id, action] = match;
      const row = await rowById(env, id, who);
      if (!action && request.method === "GET") {
        const offset = offsetOf(url.searchParams.get("commentsOffset"));
        const comments = await env.DB.prepare(
          "SELECT * FROM comments WHERE post_id=? AND (status='published' OR author_hash=?) ORDER BY created_at ASC LIMIT 41 OFFSET ?",
        )
          .bind(id, who ?? "", offset)
          .all<CommentRow>();
        return reply({
          post: (await hydrate(env, [row], who))[0],
          comments: comments.results
            .slice(0, 40)
            .map((r) => mapComment(r, who)),
          nextOffset: comments.results.length > 40 ? offset + 40 : null,
        });
      }
      if (request.method !== "POST")
        throw new ApiError(405, "This action needs a POST request.");
      const b = await jsonBody(request);
      if (action === "manage") {
        if (row.author_hash !== who)
          throw new ApiError(403, "Only this post’s author can change it.");
        if (b.action === "remove")
          await env.DB.prepare(
            "UPDATE posts SET status='removed',updated_at=? WHERE id=?",
          )
            .bind(Date.now(), id)
            .run();
        else if (b.action === "restore") {
          if (row.moderation_hold)
            throw new ApiError(
              409,
              "A moderator needs to review this post first.",
            );
          await env.DB.prepare(
            "UPDATE posts SET status='published',updated_at=? WHERE id=?",
          )
            .bind(Date.now(), id)
            .run();
        } else if (b.action === "edit") {
          const d = validateDraft({
            ...b,
            id,
            options: row.poll_options ? JSON.parse(row.poll_options) : [],
          });
          await env.DB.prepare(
            "UPDATE posts SET title=?,body=?,company=?,channel=?,mood=?,updated_at=? WHERE id=?",
          )
            .bind(d.title, d.body, d.company, d.channel, d.mood, Date.now(), id)
            .run();
        } else throw new ApiError(400, "Choose edit, remove, or restore.");
        return reply({
          post: (await hydrate(env, [await rowById(env, id, who)], who))[0],
        });
      }
      if (row.status !== "published")
        throw new ApiError(409, "This post is not open for new activity.");
      if (action === "comments") {
        if (!isId(b.id))
          throw new ApiError(400, "This reply needs a valid ID.");
        const body = field(b.body, "Reply", 2, 1200);
        checkContent(body);
        const existing = await env.DB.prepare(
          "SELECT * FROM comments WHERE id=?",
        )
          .bind(b.id)
          .first<CommentRow>();
        if (existing) {
          if (existing.author_hash !== who || existing.post_id !== id)
            throw new ApiError(409, "That reply ID is already in use.");
          return reply({ comment: mapComment(existing, who) });
        }
        await limit(env, "comment:" + who, 30);
        await limit(env, "comment-ip:" + (await ipKey(request, env)), 90);
        await env.DB.prepare(
          "INSERT INTO comments(id,post_id,body,author_hash,author,created_at) VALUES(?,?,?,?,?,?)",
        )
          .bind(
            b.id,
            id,
            body,
            who,
            await threadNickname(env, who!, id),
            Date.now(),
          )
          .run();
        return reply(
          {
            comment: mapComment(
              (await env.DB.prepare("SELECT * FROM comments WHERE id=?")
                .bind(b.id)
                .first<CommentRow>())!,
              who,
            ),
          },
          201,
        );
      }
      if (action === "reaction") {
        if (
          b.kind !== null &&
          !["laugh", "same", "cheer"].includes(String(b.kind))
        )
          throw new ApiError(400, "Choose a reaction.");
        await limit(env, "reaction:" + who, 120);
        if (b.kind === null)
          await env.DB.prepare(
            "DELETE FROM reactions WHERE post_id=? AND actor_hash=?",
          )
            .bind(id, who)
            .run();
        else
          await env.DB.prepare(
            "INSERT INTO reactions(post_id,actor_hash,kind) VALUES(?,?,?) ON CONFLICT(post_id,actor_hash) DO UPDATE SET kind=excluded.kind",
          )
            .bind(id, who, b.kind)
            .run();
        return reply({ post: (await hydrate(env, [row], who))[0] });
      }
      if (action === "vote") {
        const options: string[] | null = row.poll_options
          ? JSON.parse(row.poll_options)
          : null;
        if (
          !options ||
          (b.choice !== null &&
            (!Number.isInteger(b.choice) ||
              Number(b.choice) < 0 ||
              Number(b.choice) >= options.length))
        )
          throw new ApiError(400, "Choose one of this poll’s answers.");
        await limit(env, "vote:" + who, 60);
        if (b.choice === null)
          await env.DB.prepare(
            "DELETE FROM votes WHERE post_id=? AND actor_hash=?",
          )
            .bind(id, who)
            .run();
        else
          await env.DB.prepare(
            "INSERT INTO votes(post_id,actor_hash,choice) VALUES(?,?,?) ON CONFLICT(post_id,actor_hash) DO UPDATE SET choice=excluded.choice",
          )
            .bind(id, who, b.choice)
            .run();
        return reply({ post: (await hydrate(env, [row], who))[0] });
      }
    }
    const commentMatch = path.match(
      /^\/api\/comments\/([a-zA-Z0-9-]+)\/manage$/,
    );
    if (commentMatch && request.method === "POST") {
      const b = await jsonBody(request);
      const c = await env.DB.prepare("SELECT * FROM comments WHERE id=?")
        .bind(commentMatch[1])
        .first<CommentRow>();
      if (!c || c.author_hash !== who)
        throw new ApiError(403, "Only this reply’s author can change it.");
      if (!["remove", "restore"].includes(String(b.action)))
        throw new ApiError(400, "Choose remove or restore.");
      if (b.action === "restore" && c.moderation_hold)
        throw new ApiError(
          409,
          "A moderator needs to review this reply first.",
        );
      await env.DB.prepare("UPDATE comments SET status=? WHERE id=?")
        .bind(b.action === "remove" ? "removed" : "published", c.id)
        .run();
      return reply({ ok: true });
    }
    if (path === "/api/reports" && request.method === "POST") {
      const b = await jsonBody(request);
      if (!isId(b.id) || !["post", "comment"].includes(String(b.kind)))
        throw new ApiError(400, "Choose a post or reply to report.");
      const reason = field(b.reason, "Reason", 4, 200);
      if (b.kind === "post") await publicRow(env, b.id);
      else if (
        !(await env.DB.prepare(
          "SELECT id FROM comments WHERE id=? AND status='published'",
        )
          .bind(b.id)
          .first())
      )
        throw new ApiError(404, "This reply is not available.");
      await limit(env, "report:" + who, 12, 86400);
      await limit(env, "report-ip:" + (await ipKey(request, env)), 24, 86400);
      const table = b.kind === "post" ? "posts" : "comments";
      await env.DB.batch([
        env.DB.prepare(
          "INSERT OR IGNORE INTO reports(target_kind,target_id,actor_hash,reason,created_at) VALUES(?,?,?,?,?)",
        ).bind(b.kind, b.id, who, reason, Date.now()),
        env.DB.prepare(
          `UPDATE ${table} SET status='held',moderation_hold=1 WHERE id=? AND status='published' AND (SELECT COUNT(*) FROM reports WHERE target_id=? AND target_kind=? AND status='open')>=3`,
        ).bind(b.id, b.id, b.kind),
      ]);
      return reply({ ok: true });
    }
    throw new ApiError(404, "This page or action was not found.");
  } catch (error) {
    if (error instanceof ApiError)
      return reply({ error: error.message }, error.status);
    console.error(
      "Community request failed",
      error instanceof Error ? error.message : "Unknown error",
    );
    return reply(
      {
        error:
          "Something went wrong. Your draft is safe here; please try again.",
      },
      500,
    );
  }
}
export async function publicMetadata(env: Env, id: string) {
  try {
    const row = await rowById(env, id);
    return { title: row.title, description: row.body.slice(0, 180) };
  } catch {
    return null;
  }
}
