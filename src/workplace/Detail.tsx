import { useEffect, useState } from "react";
import { Flag, Trash2, RotateCcw, Send } from "lucide-react";
import { api, messageOf, timeAgo } from "./client";
import { Dialog, Loading } from "./ui";
import { PostCard, type PostActions } from "./PostCard";
import type { Post, Comment } from "./types";
export function Detail({
  id,
  actions,
  refresh,
  onUpdate,
  onClose,
  toast,
}: {
  id: string;
  actions: PostActions;
  refresh: number;
  onUpdate: (post: Post) => void;
  onClose: () => void;
  toast: (s: string) => void;
}) {
  const [post, setPost] = useState<Post | null>(null),
    [comments, setComments] = useState<Comment[]>([]),
    [next, setNext] = useState<number | null>(null),
    [error, setError] = useState(""),
    [body, setBody] = useState(""),
    [busy, setBusy] = useState(false),
    [replyId, setReplyId] = useState(() => crypto.randomUUID()),
    [loadingMore, setLoadingMore] = useState(false);
  useEffect(() => {
    let active = true;
    api
      .post(id)
      .then((data) => {
        if (active) {
          setPost(data.post);
          setComments(data.comments);
          setNext(data.nextOffset);
          setError("");
        }
      })
      .catch((e) => {
        if (active) setError(messageOf(e));
      });
    return () => {
      active = false;
    };
  }, [id, refresh]);
  async function reply(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await api.comment(id, body, replyId);
      setBody("");
      setReplyId(crypto.randomUUID());
      const data = await api.post(id);
      setPost(data.post);
      setComments(data.comments);
      setNext(data.nextOffset);
      onUpdate(data.post);
      toast("Reply posted. Your nickname stays the same in this thread.");
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  async function manage(c: Comment) {
    try {
      await api.manageComment(
        c.id,
        c.status === "published" ? "remove" : "restore",
      );
      const data = await api.post(id);
      setComments(data.comments);
      setNext(data.nextOffset);
      setPost(data.post);
      onUpdate(data.post);
    } catch (e) {
      toast(messageOf(e));
    }
  }
  async function more() {
    if (next === null) return;
    setLoadingMore(true);
    try {
      const data = await api.post(id, next);
      setComments((c) => [
        ...c,
        ...data.comments.filter((v) => !c.some((x) => x.id === v.id)),
      ]);
      setNext(data.nextOffset);
    } catch (e) {
      toast(messageOf(e));
    } finally {
      setLoadingMore(false);
    }
  }
  return (
    <Dialog title="The conversation" onClose={onClose} wide>
      {!post && !error ? <Loading /> : null}
      {error && (
        <p className="error detail-error" role="alert">
          {error}
        </p>
      )}
      {post && (
        <>
          <PostCard post={post} actions={actions} detail />
          <section className="comments">
            <h2>
              {post.commentCount}{" "}
              {post.commentCount === 1 ? "reply" : "replies"}
            </h2>
            {!comments.length && (
              <p className="muted">
                Pull up a chair. Be the first to add something.
              </p>
            )}
            {comments.map((c) => (
              <article
                className={
                  "comment" +
                  (c.status !== "published" ? " removed-comment" : "")
                }
                key={c.id}
              >
                <span className="comment-avatar">
                  {c.source === "editorial" ? "h" : c.author.slice(0, 1)}
                </span>
                <div>
                  <div className="comment-meta">
                    <b>
                      {c.author}
                      {c.mine ? " (you)" : ""}
                    </b>
                    <span>
                      {c.source === "editorial"
                        ? "Fictional icebreaker"
                        : timeAgo(c.createdAt)}
                    </span>
                  </div>
                  <p>{c.body}</p>
                  {c.status !== "published" && (
                    <small>
                      {c.status === "held"
                        ? "Under review."
                        : "Removed from public view."}
                    </small>
                  )}
                  <div className="comment-tools">
                    {c.mine ? (
                      <button onClick={() => manage(c)}>
                        {c.status === "published" ? (
                          <Trash2 size={13} />
                        ) : (
                          <RotateCcw size={13} />
                        )}{" "}
                        {c.status === "published" ? "Remove" : "Restore"}
                      </button>
                    ) : (
                      <button onClick={() => actions.report(c.id, "comment")}>
                        <Flag size={13} /> Report
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
            {next !== null && (
              <button
                className="secondary"
                disabled={loadingMore}
                onClick={more}
              >
                {loadingMore ? "Loading…" : "More replies"}
              </button>
            )}
            {post.status === "published" && (
              <form className="reply-form" onSubmit={reply}>
                <label htmlFor="reply-body">
                  Add a little perspective. Or a very good joke.
                </label>
                <textarea
                  id="reply-body"
                  value={body}
                  required
                  minLength={2}
                  maxLength={1200}
                  rows={3}
                  placeholder="No real names. Plenty of personality."
                  onChange={(e) => setBody(e.target.value)}
                />
                <div>
                  <small>Public reply · anonymous nickname</small>
                  <button className="primary" disabled={busy}>
                    <Send size={16} />
                    {busy ? "Posting…" : "Reply"}
                  </button>
                </div>
              </form>
            )}
          </section>
        </>
      )}
    </Dialog>
  );
}
