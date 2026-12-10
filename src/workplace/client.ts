import type { AccountProfile, AuthConfiguration } from "./account-types";
import type {
  Comment,
  Draft,
  Feed,
  LocalPreferences,
  Post,
  Reaction,
} from "./types";
export const PUBLIC_URL = "https://heckle-social.jamesbonds520.chatgpt.site";
const API = location.hostname.endsWith("github.io")
  ? PUBLIC_URL + "/api"
  : "/api";
const TOKEN_KEY = "heckle:guest:v2",
  PREFS_KEY = "heckle:workplace:v2";
let memoryToken = "";
try {
  memoryToken = localStorage.getItem(TOKEN_KEY) ?? "";
} catch {
  /* A session can still work in memory. */
}
let accountToken: (refresh?: boolean) => Promise<string | null> = async () =>
  null;
export function setAccountTokenProvider(provider: typeof accountToken) {
  accountToken = provider;
}
export function hasGuestSession() {
  return !!memoryToken;
}
function forgetGuest() {
  memoryToken = "";
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* Memory mode. */
  }
}
export async function connectGuestPosts() {
  if (!memoryToken) return;
  const guestToken = memoryToken;
  const token = await accountToken();
  if (!token) throw new Error("Sign in before connecting guest posts.");
  await raw("/account/claim", "POST", { guestToken }, token);
  if (memoryToken === guestToken) forgetGuest();
}
let pendingSession: Promise<string> | null = null;
export class RequestError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
async function raw<T>(
  path: string,
  method: string,
  body?: unknown,
  token?: string,
  signal?: AbortSignal,
): Promise<T> {
  token ??= (await accountToken()) ?? memoryToken;
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 25000);
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) abort();
  let response: Response;
  try {
    response = await fetch(API + path, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    if (timedOut)
      throw new Error(
        "That took too long. Your draft is still here; please try again.",
      );
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
  let data: Record<string, unknown>;
  try {
    data = await response.json();
  } catch {
    throw new RequestError(
      response.status,
      "The community is temporarily unavailable. Try again in a moment.",
    );
  }
  if (!response.ok)
    throw new RequestError(
      response.status,
      String(data.error ?? "Could not complete that action."),
    );
  return data as T;
}
window.addEventListener("storage", (e) => {
  if (e.key === TOKEN_KEY) memoryToken = e.newValue ?? "";
});
async function session(): Promise<string> {
  if (memoryToken) return memoryToken;
  const create = async () => {
    try {
      memoryToken = localStorage.getItem(TOKEN_KEY) ?? "";
    } catch {
      /* Memory mode. */
    }
    if (memoryToken) return memoryToken;
    const data = await raw<{ token: string }>("/session", "POST", {}, "");
    memoryToken = data.token;
    try {
      localStorage.setItem(TOKEN_KEY, memoryToken);
    } catch {
      /* Memory mode. */
    }
    return memoryToken;
  };
  if (!pendingSession)
    pendingSession = (
      navigator.locks
        ? (async () =>
            await navigator.locks.request("heckle-guest-session", create))()
        : create()
    ).finally(() => {
      pendingSession = null;
    });
  return pendingSession;
}
async function write<T>(path: string, body: unknown): Promise<T> {
  const signedIn = await accountToken();
  if (signedIn) {
    try {
      return await raw<T>(path, "POST", body, signedIn);
    } catch (e) {
      if (e instanceof RequestError && e.status === 401) {
        const refreshed = await accountToken(true);
        if (refreshed) return raw<T>(path, "POST", body, refreshed);
      }
      throw e;
    }
  }
  try {
    return await raw<T>(path, "POST", body, await session());
  } catch (e) {
    if (e instanceof RequestError && e.status === 401) {
      memoryToken = "";
      try {
        localStorage.removeItem(TOKEN_KEY);
      } catch {
        /* best effort */
      }
      return raw<T>(path, "POST", body, await session());
    }
    throw e;
  }
}
export const api = {
  authConfig: () =>
    raw<AuthConfiguration>("/auth/config", "GET", undefined, ""),
  account: () => raw<{ profile: AccountProfile }>("/account", "GET"),
  company: (company: string) =>
    write<{ profile: AccountProfile }>("/account/company", { company }),
  feed: (query: URLSearchParams, signal?: AbortSignal) =>
    raw<Feed>("/feed?" + query, "GET", undefined, undefined, signal),
  post: (id: string, offset = 0) =>
    raw<{ post: Post; comments: Comment[]; nextOffset: number | null }>(
      `/posts/${encodeURIComponent(id)}?commentsOffset=${offset}`,
      "GET",
    ),
  create: (draft: Draft) => write<{ post: Post }>("/posts", draft),
  edit: (draft: Draft) =>
    write<{ post: Post }>(`/posts/${draft.id}/manage`, {
      ...draft,
      action: "edit",
    }),
  manage: (id: string, action: "remove" | "restore") =>
    write<{ post: Post }>(`/posts/${id}/manage`, { action }),
  comment: (id: string, body: string, requestId: string) =>
    write<{ comment: Comment }>(`/posts/${id}/comments`, {
      id: requestId,
      body,
    }),
  manageComment: (id: string, action: "remove" | "restore") =>
    write<{ ok: boolean }>(`/comments/${id}/manage`, { action }),
  react: (id: string, kind: Reaction | null) =>
    write<{ post: Post }>(`/posts/${id}/reaction`, { kind }),
  vote: (id: string, choice: number | null) =>
    write<{ post: Post }>(`/posts/${id}/vote`, { choice }),
  report: (id: string, kind: "post" | "comment", reason: string) =>
    write<{ ok: boolean }>("/reports", { id, kind, reason }),
  adminGet: (token: string) =>
    raw<{ reports: ReportItem[] }>("/admin/reports", "GET", undefined, token),
  adminAct: (
    token: string,
    id: string,
    kind: "post" | "comment",
    action: "hold" | "restore",
  ) =>
    raw<{ ok: boolean }>(
      "/admin/moderate",
      "POST",
      { id, kind, action },
      token,
    ),
};
export interface ReportItem {
  target_kind: "post" | "comment";
  target_id: string;
  count: number;
  reasons: string;
  title?: string;
  body: string;
  status: string;
  post_id?: string;
}
export function loadPreferences(): LocalPreferences {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}");
    const array = (a: unknown) =>
      Array.isArray(a)
        ? a.filter((v): v is string => typeof v === "string").slice(0, 200)
        : [];
    return {
      followed: array(p.followed),
      saved: array(p.saved),
      hidden: array(p.hidden),
    };
  } catch {
    return { followed: [], saved: [], hidden: [] };
  }
}
export function savePreferences(value: LocalPreferences) {
  localStorage.setItem(PREFS_KEY, JSON.stringify(value));
}
export function postUrl(id: string) {
  return PUBLIC_URL + "/?post=" + encodeURIComponent(id);
}
export function messageOf(e: unknown) {
  return e instanceof Error
    ? e.message
    : "Something went wrong. Please try again.";
}
export function timeAgo(time: number) {
  const m = Math.max(0, Math.floor((Date.now() - time) / 60000));
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.floor(m / 60)}h ago`;
  return new Date(time).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}
