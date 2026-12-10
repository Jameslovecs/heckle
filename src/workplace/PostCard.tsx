import { useState } from "react";
import {
  MessageCircle,
  Bookmark,
  Share2,
  MoreHorizontal,
  Check,
  Flag,
  EyeOff,
  Pencil,
  Trash2,
  RotateCcw,
} from "lucide-react";
import { companyById, channelById, REACTIONS } from "./catalog";
import { timeAgo } from "./client";
import { CompanyMark, reactionIcons } from "./ui";
import type { Post, Reaction } from "./types";
export interface PostActions {
  open: (id: string) => void;
  react: (post: Post, kind: Reaction) => Promise<void>;
  vote: (post: Post, choice: number) => Promise<void>;
  save: (id: string) => void;
  share: (post: Post) => void;
  report: (id: string, kind: "post" | "comment") => void;
  hide: (id: string) => void;
  edit: (post: Post) => void;
  manage: (post: Post, action: "remove" | "restore") => void;
  company: (id: string) => void;
  channel: (id: string) => void;
  saved: string[];
}
export function PostCard({
  post: p,
  actions: a,
  detail = false,
}: {
  post: Post;
  actions: PostActions;
  detail?: boolean;
}) {
  const [menu, setMenu] = useState(false),
    [pending, setPending] = useState(false);
  const c = companyById(p.company),
    channel = channelById(p.channel);
  async function run(fn: () => Promise<void>) {
    if (pending) return;
    setPending(true);
    try {
      await fn();
    } finally {
      setPending(false);
    }
  }
  return (
    <article
      className={
        "post-card" +
        (detail ? " detail-card" : "") +
        (p.status !== "published" ? " unpublished" : "")
      }
    >
      <div className="post-meta">
        <button className="company-link" onClick={() => a.company(p.company)}>
          <CompanyMark id={p.company} small />
          {c.name}
        </button>
        <span className="meta-dot">·</span>
        <button className="channel-link" onClick={() => a.channel(p.channel)}>
          {channel.name}
        </button>
        <div className="post-menu">
          <button
            className="icon-button"
            aria-label="Post options"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <MoreHorizontal size={20} />
          </button>
          {menu && (
            <>
              <button
                className="menu-dismiss"
                aria-label="Close post options"
                onClick={() => setMenu(false)}
              />
              <div className="menu-panel">
                {p.mine ? (
                  <>
                    <button
                      onClick={() => {
                        setMenu(false);
                        a.edit(p);
                      }}
                    >
                      <Pencil size={16} /> Edit post
                    </button>
                    <button
                      onClick={() => {
                        setMenu(false);
                        a.manage(
                          p,
                          p.status === "published" ? "remove" : "restore",
                        );
                      }}
                    >
                      {p.status === "published" ? (
                        <Trash2 size={16} />
                      ) : (
                        <RotateCcw size={16} />
                      )}{" "}
                      {p.status === "published"
                        ? "Remove from public"
                        : "Restore post"}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => {
                        setMenu(false);
                        a.hide(p.id);
                      }}
                    >
                      <EyeOff size={16} /> Hide from my feed
                    </button>
                    <button
                      onClick={() => {
                        setMenu(false);
                        a.report(p.id, "post");
                      }}
                    >
                      <Flag size={16} /> Report post
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      <div className="author-line">
        <span>
          {p.author}
          {p.mine ? " (you)" : ""}
        </span>
        <span>·</span>
        {p.source === "editorial" ? (
          <span
            className="editorial-label"
            title="An original, fictional example written by Heckle. Not an employee account."
          >
            Fictional icebreaker
          </span>
        ) : (
          <span>
            {timeAgo(p.createdAt)}
            {p.updatedAt > p.createdAt ? " · edited" : ""}
          </span>
        )}
        {p.mood === "win" && <span className="win-label">Small win</span>}
      </div>
      {detail ? (
        <h1 className="post-title">{p.title}</h1>
      ) : (
        <h2 className="post-title">
          <button onClick={() => a.open(p.id)}>{p.title}</button>
        </h2>
      )}
      <div className={"post-body" + (detail ? "" : " clipped")}>{p.body}</div>
      {p.status !== "published" && (
        <div className="status-note">
          {p.status === "removed"
            ? "You removed this post. Only you can see it here."
            : "This post is being reviewed. Only you and moderators can see it."}
        </div>
      )}
      {p.poll && (
        <div className="poll" aria-label="Community poll">
          {p.poll.options.map((option, i) => {
            const chosen = p.poll!.myVote === i,
              hasVote = p.poll!.myVote !== null,
              percent = p.poll!.total
                ? Math.round((p.poll!.counts[i] / p.poll!.total) * 100)
                : 0;
            return (
              <button
                key={i}
                className={"poll-option" + (chosen ? " chosen" : "")}
                aria-pressed={chosen}
                disabled={pending || p.status !== "published"}
                onClick={() => run(() => a.vote(p, i))}
              >
                {hasVote && (
                  <span
                    className="poll-fill"
                    style={{ width: percent + "%" }}
                  />
                )}
                <span>
                  {option}
                  {chosen && <Check size={15} />}
                </span>
                {hasVote && <b>{percent}%</b>}
              </button>
            );
          })}
          <small>
            {p.poll.total} {p.poll.total === 1 ? "vote" : "votes"} ·{" "}
            {p.poll.myVote === null
              ? "Pick your answer"
              : "Tap your choice to undo"}
          </small>
        </div>
      )}
      <div className="post-actions">
        <div className="reactions">
          {REACTIONS.map((r) => {
            const Icon = reactionIcons[r.id];
            return (
              <button
                key={r.id}
                title={r.label}
                aria-label={`${r.label}, ${p.reactions[r.id]}`}
                aria-pressed={p.myReaction === r.id}
                className={
                  "reaction " + r.id + (p.myReaction === r.id ? " active" : "")
                }
                disabled={pending || p.status !== "published"}
                onClick={() => run(() => a.react(p, r.id))}
              >
                <Icon size={17} />
                <span className="reaction-word">{r.short}</span>
                <span>{p.reactions[r.id]}</span>
              </button>
            );
          })}
        </div>
        <button
          className="action-button comment-action"
          aria-label={`${p.commentCount} comments`}
          onClick={() => a.open(p.id)}
        >
          <MessageCircle size={17} />
          <span>{p.commentCount}</span>
        </button>
        <div className="action-spacer" />
        <button
          className={
            "action-button save-action" +
            (a.saved.includes(p.id) ? " active" : "")
          }
          aria-label={a.saved.includes(p.id) ? "Unsave post" : "Save post"}
          aria-pressed={a.saved.includes(p.id)}
          onClick={() => a.save(p.id)}
        >
          <Bookmark
            size={17}
            fill={a.saved.includes(p.id) ? "currentColor" : "none"}
          />
        </button>
        <button
          className="action-button"
          aria-label="Share post"
          disabled={p.status !== "published"}
          onClick={() => a.share(p)}
        >
          <Share2 size={17} />
        </button>
      </div>
    </article>
  );
}
