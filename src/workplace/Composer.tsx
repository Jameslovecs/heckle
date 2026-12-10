import { useEffect, useState } from "react";
import { BarChart3, Plus, X, ShieldCheck } from "lucide-react";
import { api, messageOf } from "./client";
import { COMPANIES, CHANNELS, MOODS } from "./catalog";
import type { Draft, Post } from "./types";
import { Dialog } from "./ui";
const DRAFT_KEY = "heckle:draft:v2";
export type Starter = Partial<Omit<Draft, "id">>;
function initial(
  post: Post | undefined,
  starter: Starter | undefined,
  defaultCompany: string,
): Draft {
  if (post)
    return {
      id: post.id,
      title: post.title,
      body: post.body,
      company: post.company,
      channel: post.channel,
      mood: post.mood,
      options: post.poll?.options ?? [],
    };
  if (!starter) {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null");
      if (
        saved &&
        typeof saved.title === "string" &&
        typeof saved.body === "string" &&
        COMPANIES.some((c) => c.id === saved.company) &&
        CHANNELS.some((c) => c.id === saved.channel) &&
        MOODS.some((m) => m.id === saved.mood) &&
        Array.isArray(saved.options) &&
        saved.options.every((x: unknown) => typeof x === "string")
      )
        return {
          ...saved,
          id: typeof saved.id === "string" ? saved.id : crypto.randomUUID(),
        };
    } catch {
      /* Fresh draft. */
    }
  }
  return {
    id: crypto.randomUUID(),
    title: "",
    body: "",
    company: defaultCompany,
    channel: "boss",
    mood: "roast",
    options: [],
    ...starter,
  };
}
export function Composer({
  post,
  starter,
  defaultCompany = "everywhere",
  onClose,
  onPublish,
}: {
  post?: Post;
  starter?: Starter;
  defaultCompany?: string;
  onClose: () => void;
  onPublish: (post: Post) => void;
}) {
  const [draft, setDraft] = useState(() =>
      initial(post, starter, defaultCompany),
    ),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(true);
  useEffect(() => {
    if (post) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }, [draft, post]);
  const change = (value: Partial<Draft>) =>
    setDraft((d) => ({ ...d, ...value }));
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await (post ? api.edit(draft) : api.create(draft));
      if (!post)
        try {
          localStorage.removeItem(DRAFT_KEY);
        } catch {
          /* done */
        }
      onPublish(result.post);
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={post ? "Edit your post" : "What happened at work?"}
      onClose={() => {
        if (!busy) onClose();
      }}
      wide
    >
      <form className="composer" onSubmit={submit}>
        <div className="anonymous-note">
          <span className="anon-dot">?</span>
          <div>
            <b>You, anonymously</b>
            <span>A fresh nickname for this thread. No work email.</span>
          </div>
        </div>
        <div className="form-grid">
          <label>
            Company topic
            <select
              value={draft.company}
              onChange={(e) => change({ company: e.target.value })}
            >
              {COMPANIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Channel
            <select
              value={draft.channel}
              onChange={(e) =>
                change({
                  channel: e.target.value,
                  ...(e.target.value === "wins" ? { mood: "win" } : {}),
                })
              }
            >
              {CHANNELS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="title-input">
          Give it a headline
          <input
            autoFocus
            required
            minLength={8}
            maxLength={140}
            value={draft.title}
            placeholder="My boss has discovered a new way to say ‘urgent’"
            onChange={(e) => change({ title: e.target.value })}
          />
          <span className="field-count">{draft.title.length}/140</span>
        </label>
        <label>
          The story
          <textarea
            required
            minLength={12}
            maxLength={2000}
            rows={6}
            value={draft.body}
            placeholder="Set the scene. Find the absurd part. Leave the real names out."
            onChange={(e) => change({ body: e.target.value })}
          />
        </label>
        <div className="mood-picker" aria-label="Post mood">
          {MOODS.map((m) => (
            <button
              type="button"
              key={m.id}
              className={draft.mood === m.id ? "selected" : ""}
              aria-pressed={draft.mood === m.id}
              onClick={() =>
                change({
                  mood: m.id,
                  ...(m.id === "win"
                    ? { channel: "wins" }
                    : draft.channel === "wins"
                      ? { channel: "boss" }
                      : {}),
                })
              }
            >
              {m.label}
            </button>
          ))}
        </div>
        {draft.options.length > 0 ? (
          <fieldset className="poll-editor">
            <legend>Ask the room</legend>
            {draft.options.map((option, i) => (
              <label key={i} className="poll-input">
                <span className="sr-only">Poll option {i + 1}</span>
                <input
                  required
                  maxLength={80}
                  value={option}
                  placeholder={`Option ${i + 1}`}
                  disabled={!!post}
                  onChange={(e) =>
                    change({
                      options: draft.options.map((v, j) =>
                        j === i ? e.target.value : v,
                      ),
                    })
                  }
                />
                {!post && draft.options.length > 2 && (
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Remove option ${i + 1}`}
                    onClick={() =>
                      change({
                        options: draft.options.filter((_, j) => j !== i),
                      })
                    }
                  >
                    <X size={16} />
                  </button>
                )}
              </label>
            ))}
            {!post && (
              <div className="inline-actions">
                {draft.options.length < 4 && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => change({ options: [...draft.options, ""] })}
                  >
                    <Plus size={15} /> Add option
                  </button>
                )}
                <button
                  type="button"
                  className="text-button muted"
                  onClick={() => change({ options: [] })}
                >
                  Remove poll
                </button>
              </div>
            )}
            {post && (
              <small>
                Poll choices stay fixed after posting so votes keep their
                meaning.
              </small>
            )}
          </fieldset>
        ) : (
          !post && (
            <button
              type="button"
              className="text-button"
              onClick={() => change({ options: ["", ""] })}
            >
              <BarChart3 size={17} /> Add a poll
            </button>
          )
        )}
        <div className="posting-note">
          <ShieldCheck size={18} />
          <p>
            This will be public. Roast the situation; skip real names, contact
            details, threats and private company information. Company labels are
            topics, not employee verification.
          </p>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="composer-footer">
          <span>
            {post
              ? "Your nickname stays the same."
              : saved
                ? "Draft saved on this device."
                : "Keep this window open to keep your draft."}
          </span>
          <button className="primary" disabled={busy}>
            {busy ? "Posting…" : post ? "Save changes" : "Post anonymously"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
